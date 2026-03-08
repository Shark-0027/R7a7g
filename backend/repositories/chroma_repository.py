from typing import List, Dict, Any
import chromadb
from chromadb.config import Settings as ChromaSettings

from core.logger import logger


class ChromaRepository:
    """Repository for Chroma vector store operations."""

    def __init__(self, persist_directory: str = "./data/vectors"):
        self.persist_directory = persist_directory
        self.client = chromadb.PersistentClient(
            path=persist_directory,
            settings=ChromaSettings(anonymized_telemetry=False),
        )

    def _get_collection_name(self, kb_id: str) -> str:
        """Generate collection name for a knowledge base."""
        return f"kb_{kb_id}"

    def get_or_create_collection(self, kb_id: str) -> chromadb.Collection:
        """Get or create a collection for a knowledge base."""
        collection_name = self._get_collection_name(kb_id)
        collection = self.client.get_or_create_collection(
            name=collection_name,
            metadata={"kb_id": kb_id},
        )
        logger.info(f"Collection {collection_name} ready")
        return collection

    def add_documents(
        self,
        kb_id: str,
        texts: List[str],
        metadatas: List[Dict[str, Any]] | None = None,
        ids: List[str] | None = None,
        embedding_model=None,
    ) -> None:
        """Add documents to the collection."""
        collection = self.get_or_create_collection(kb_id)

        # Generate IDs if not provided
        if ids is None:
            ids = [f"doc_{i}" for i in range(len(texts))]

        # Use embeddings if provided, otherwise Chroma will use default
        embeddings = None
        if embedding_model:
            embeddings = embedding_model.embed_documents(texts)

        collection.add(
            documents=texts,
            metadatas=metadatas,
            ids=ids,
            embeddings=embeddings,
        )
        logger.info(f"Added {len(texts)} documents to collection kb_{kb_id}")

    def query(
        self,
        kb_id: str,
        query_texts: List[str],
        n_results: int = 5,
        embedding_model=None,
    ) -> Dict[str, Any]:
        """Query the collection."""
        collection = self.get_or_create_collection(kb_id)

        if embedding_model and query_texts:
            # Use embedding model to vectorize query, then use query_embeddings
            query_vector = embedding_model.embed_query(query_texts[0])
            results = collection.query(
                query_embeddings=[query_vector],
                n_results=n_results,
            )
        else:
            # Let Chroma handle it directly
            results = collection.query(
                query_texts=query_texts,
                n_results=n_results,
            )
        return results

    def delete_collection(self, kb_id: str) -> None:
        """Delete a collection for a knowledge base."""
        collection_name = self._get_collection_name(kb_id)
        try:
            self.client.delete_collection(name=collection_name)
            logger.info(f"Deleted collection {collection_name}")
        except Exception as e:
            logger.warning(f"Collection {collection_name} not found or already deleted: {e}")