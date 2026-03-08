import asyncio
import os
from pathlib import Path
from typing import Any

from sqlalchemy.orm import Session

from core.logger import logger
from core.exceptions import FileUploadError, VectorStoreError
from services.loaders import DocumentLoader
from services.chunking import TextChunker
from repositories.sqlite_repository import SQLiteRepository
from repositories.chroma_repository import ChromaRepository
from core.factory import EmbeddingFactory
from config import settings


async def process_document(
    doc_id: str,
    kb_id: str,
    file_path: str,
    doc_type: str,
    db: Session,
) -> None:
    """
    Process a document: load, chunk, embed, and store in vector store.

    Args:
        doc_id: Document ID
        kb_id: Knowledge base ID
        file_path: Path to the document file
        doc_type: Document type (pdf, docx, markdown, web, github)
        db: Database session

    Raises:
        FileUploadError: If file loading fails
        VectorStoreError: If vector storage fails
    """
    logger.info(f"=== START process_document: doc_id={doc_id}, kb_id={kb_id}, file_path={file_path}, doc_type={doc_type} ===")

    sqlite_repo = SQLiteRepository(db)
    chroma_repo = ChromaRepository(persist_directory=settings.CHROMA_PERSIST_DIR)

    try:
        # Update status to processing
        sqlite_repo.update_document_status(doc_id, "processing")
        logger.info(f"Document {doc_id} status updated to: processing")

        # Load document based on type
        texts = []
        metadata = {"doc_id": doc_id, "kb_id": kb_id, "source": file_path}

        if doc_type == "pdf":
            content = DocumentLoader.load_pdf(file_path)
            texts.append(content)
        elif doc_type == "docx":
            content = DocumentLoader.load_docx(file_path)
            texts.append(content)
        elif doc_type == "markdown":
            content = DocumentLoader.load_markdown(file_path)
            texts.append(content)
        elif doc_type == "web":
            content = DocumentLoader.load_web(file_path)
            texts.append(content)
        elif doc_type == "github":
            files = await DocumentLoader.load_github_repo(
                file_path,
                branch="main",
                token=settings.GITHUB_TOKEN,
            )
            for f in files:
                file_metadata = {
                    **metadata,
                    "path": f["path"],
                }
                chunks = TextChunker.split(
                    f["content"],
                    file_metadata,
                    file_type=Path(f["path"]).suffix,
                )
                for chunk in chunks:
                    texts.append(chunk.page_content)
        else:
            # Default: try to read as text
            with open(file_path, "r", encoding="utf-8") as f:
                content = f.read()
            texts.append(content)

        # Get embedding model from knowledge base config
        kb = sqlite_repo.get_kb(kb_id)
        logger.info(f"Got KB config: embedding_model={kb.embedding_model}")
        embedding_model = EmbeddingFactory.create(kb.embedding_model, settings.OPENAI_API_KEY)

        # Chunk and embed
        logger.info(f"Chunking {len(texts)} text(s)...")
        all_chunks = []
        all_metadatas = []
        all_ids = []

        for i, text in enumerate(texts):
            file_metadata = {**metadata}
            chunks = TextChunker.split(text, file_metadata, file_type=Path(file_path).suffix)

            for chunk in chunks:
                all_chunks.append(chunk.page_content)
                all_metadatas.append(chunk.metadata)
                all_ids.append(f"{doc_id}_{len(all_ids)}")

        logger.info(f"Generated {len(all_chunks)} chunks, adding to vector store...")

        # Add to vector store
        try:
            chroma_repo.add_documents(
                kb_id=kb_id,
                texts=all_chunks,
                metadatas=all_metadatas,
                ids=all_ids,
                embedding_model=embedding_model,
            )
            logger.info(f"Documents added to vector store successfully")
        except Exception as e:
            logger.error(f"Failed to add documents to vector store: {e}")
            raise VectorStoreError(f"Failed to vectorize document: {str(e)}")

        # Update status to completed
        sqlite_repo.update_document_status(doc_id, "completed")
        logger.info(f"=== DONE process_document: doc_id={doc_id} completed successfully ===")

    except Exception as e:
        logger.error(f"=== ERROR process_document: doc_id={doc_id} failed: {e} ===")
        sqlite_repo.update_document_status(doc_id, "failed", str(e))
        raise FileUploadError(f"Failed to process document: {str(e)}")