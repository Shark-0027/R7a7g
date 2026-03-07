from typing import List
from sqlalchemy.orm import Session

from models.db_models import KnowledgeBase, Document, PromptTemplate
from models.schemas import KnowledgeBaseCreate, PromptTemplateCreate
from core.exceptions import KnowledgeBaseNotFound


class SQLiteRepository:
    """Repository for SQLite database operations."""

    def __init__(self, db: Session):
        self.db = db

    # KnowledgeBase operations
    def create_kb(self, kb_data: KnowledgeBaseCreate) -> KnowledgeBase:
        """Create a new knowledge base."""
        kb = KnowledgeBase(
            name=kb_data.name,
            embedding_model=kb_data.embedding_model,
            embedding_config=kb_data.embedding_config,
            default_top_k=kb_data.default_top_k,
        )
        self.db.add(kb)
        self.db.commit()
        self.db.refresh(kb)
        return kb

    def get_kb(self, kb_id: str) -> KnowledgeBase:
        """Get a knowledge base by ID. Raises KnowledgeBaseNotFound if not found."""
        kb = self.db.query(KnowledgeBase).filter(KnowledgeBase.id == kb_id).first()
        if not kb:
            raise KnowledgeBaseNotFound(f"Knowledge base {kb_id} not found")
        return kb

    def list_kbs(self) -> List[KnowledgeBase]:
        """List all knowledge bases."""
        return self.db.query(KnowledgeBase).all()

    def delete_kb(self, kb_id: str) -> None:
        """Delete a knowledge base by ID."""
        kb = self.get_kb(kb_id)
        self.db.delete(kb)
        self.db.commit()

    def update_kb(self, kb_id: str, **kwargs) -> KnowledgeBase:
        """Update a knowledge base."""
        kb = self.get_kb(kb_id)
        for key, value in kwargs.items():
            if hasattr(kb, key):
                setattr(kb, key, value)
        self.db.commit()
        self.db.refresh(kb)
        return kb

    # Document operations
    def create_document(self, kb_id: str, source: str, doc_type: str) -> Document:
        """Create a new document record."""
        doc = Document(
            kb_id=kb_id,
            source=source,
            type=doc_type,
            status="pending",
        )
        self.db.add(doc)
        self.db.commit()
        self.db.refresh(doc)
        return doc

    def update_document_status(
        self,
        doc_id: str,
        status: str,
        error_message: str | None = None,
    ) -> Document:
        """Update document status."""
        doc = self.db.query(Document).filter(Document.id == doc_id).first()
        if not doc:
            raise ValueError(f"Document {doc_id} not found")
        doc.status = status
        if error_message:
            doc.error_message = error_message
        self.db.commit()
        self.db.refresh(doc)
        return doc

    def get_document_status(self, doc_id: str) -> Document | None:
        """Get document status."""
        return self.db.query(Document).filter(Document.id == doc_id).first()

    # Prompt template operations
    def create_prompt(self, kb_id: str, prompt_data: PromptTemplateCreate) -> PromptTemplate:
        """Create a new prompt template."""
        prompt = PromptTemplate(
            kb_id=kb_id,
            name=prompt_data.name,
            template_content=prompt_data.template_content,
            is_default=prompt_data.is_default,
        )
        self.db.add(prompt)
        self.db.commit()
        self.db.refresh(prompt)
        return prompt

    def list_prompts(self, kb_id: str) -> List[PromptTemplate]:
        """List all prompts for a knowledge base."""
        return self.db.query(PromptTemplate).filter(PromptTemplate.kb_id == kb_id).all()