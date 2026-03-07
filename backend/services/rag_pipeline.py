from typing import AsyncGenerator, Dict, Any, List

from database import SessionLocal
from core.factory import LLMFactory, EmbeddingFactory
from core.logger import logger
from repositories.sqlite_repository import SQLiteRepository
from repositories.chroma_repository import ChromaRepository
from config import settings


class RAGPipelineService:
    """RAG pipeline service for querying knowledge bases."""

    def __init__(self):
        self.chroma_repo = ChromaRepository(persist_directory=settings.CHROMA_PERSIST_DIR)

    async def query_stream(
        self,
        kb_id: str,
        question: str,
        top_k: int = 5,
        llm_id: str = "gpt-4o-mini",
        prompt_template: str | None = None,
    ) -> AsyncGenerator[Dict[str, Any], None]:
        """
        Query the RAG pipeline and stream responses.

        Args:
            kb_id: Knowledge base ID
            question: User question
            top_k: Number of similar documents to retrieve
            llm_id: LLM model ID
            prompt_template: Optional prompt template

        Yields:
            Dict with either "token" or "done" + "sources"
        """
        db = SessionLocal()
        try:
            sqlite_repo = SQLiteRepository(db)

            # Get knowledge base
            kb = sqlite_repo.get_kb(kb_id)
            top_k = top_k or kb.default_top_k

            # Get embedding model
            try:
                embedding_fn = EmbeddingFactory.create(
                    kb.embedding_model,
                    settings.OPENAI_API_KEY,
                )
            except Exception as e:
                logger.warning(f"Failed to create embedding, using default: {e}")
                embedding_fn = EmbeddingFactory.create(
                    "text-embedding-3-small",
                    settings.OPENAI_API_KEY,
                )

            # Retrieve relevant documents
            results = self.chroma_repo.query(
                kb_id=kb_id,
                query_texts=[question],
                n_results=top_k,
                embedding_fn=embedding_fn,
            )

            # Extract context
            documents = results.get("documents", [[]])[0]
            metadatas = results.get("metadatas", [[]])[0]
            distances = results.get("distances", [[]])[0]

            # Build context from retrieved documents
            context = "\n\n".join(
                f"[Source {i+1}]: {doc}"
                for i, doc in enumerate(documents)
            )

            # Build prompt
            if prompt_template:
                prompt = prompt_template.format(
                    context=context,
                    question=question,
                )
            else:
                prompt = f"""Based on the following context, please answer the question.

Context:
{context}

Question: {question}

Answer:"""

            # Get LLM
            llm = LLMFactory.create(llm_id, settings.OPENAI_API_KEY)

            # Stream response
            full_response = ""
            async for chunk in llm.astream(prompt):
                if chunk.content:
                    full_response += chunk.content
                    yield {"token": chunk.content}

            # Build sources
            sources = []
            for i, (doc, metadata, distance) in enumerate(
                zip(documents, metadatas, distances)
            ):
                sources.append({
                    "index": i + 1,
                    "content": doc[:200] + "..." if len(doc) > 200 else doc,
                    "metadata": metadata,
                    "similarity": 1 - distance,
                })

            # Signal completion
            yield {"done": True, "sources": sources}

        except Exception as e:
            logger.error(f"RAG pipeline error: {e}")
            yield {"error": str(e), "done": True}
        finally:
            db.close()