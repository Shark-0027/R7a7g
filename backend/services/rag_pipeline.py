from typing import AsyncGenerator, Dict, Any, List
import json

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
        prompt_id: str | None = None,
    ) -> AsyncGenerator[Dict[str, Any], None]:
        """
        Query the RAG pipeline and stream responses.

        Args:
            kb_id: Knowledge base ID
            question: User question
            top_k: Number of similar documents to retrieve
            llm_id: LLM model ID
            prompt_id: Optional prompt template ID

        Yields:
            Dict with either "token" or "done" + "sources"
        """
        db = SessionLocal()
        try:
            sqlite_repo = SQLiteRepository(db)

            # Get knowledge base
            kb = sqlite_repo.get_kb(kb_id)
            top_k = top_k or kb.default_top_k

            # Get embedding API key from knowledge base config
            embedding_api_key = settings.OPENAI_API_KEY
            if kb.embedding_config:
                try:
                    embedding_config = json.loads(kb.embedding_config)
                    embedding_api_key = embedding_config.get('api_key', settings.OPENAI_API_KEY)
                except json.JSONDecodeError:
                    pass

            # Get embedding model from knowledge base config
            embedding_model = EmbeddingFactory.create(
                kb.embedding_model,
                embedding_api_key,
            )

            # Retrieve relevant documents
            results = self.chroma_repo.query(
                kb_id=kb_id,
                query_texts=[question],
                n_results=top_k,
                embedding_model=embedding_model,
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

            # Get prompt template if prompt_id is provided
            prompt_template = None
            if prompt_id:
                prompt_obj = sqlite_repo.get_prompt(prompt_id)
                if prompt_obj:
                    prompt_template = prompt_obj.template_content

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

            # Get LLM API key from system config
            llm_api_key = settings.OPENAI_API_KEY

            # Get LLM
            llm = LLMFactory.create(llm_id, llm_api_key)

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