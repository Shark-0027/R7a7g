from typing import TypeVar, Generic
from pydantic import BaseModel, ConfigDict

T = TypeVar("T")


class ApiResponse(BaseModel, Generic[T]):
    """Generic API response wrapper."""
    model_config = ConfigDict(from_attributes=True)

    code: int = 200
    message: str = "success"
    data: T | None = None


class KnowledgeBaseCreate(BaseModel):
    """Schema for creating a knowledge base."""
    model_config = ConfigDict(from_attributes=True)

    name: str
    embedding_model: str = "text-embedding-3-small"
    embedding_config: str | None = None
    default_top_k: int = 5


class KnowledgeBaseResponse(BaseModel):
    """Schema for knowledge base response."""
    model_config = ConfigDict(from_attributes=True)

    id: str
    name: str
    embedding_model: str
    embedding_config: str | None = None
    default_top_k: int
    created_at: str


class DocumentStatusResponse(BaseModel):
    """Schema for document status response."""
    model_config = ConfigDict(from_attributes=True)

    id: str
    status: str
    error_message: str | None = None
    created_at: str
    updated_at: str


class PromptTemplateCreate(BaseModel):
    """Schema for creating a prompt template."""
    model_config = ConfigDict(from_attributes=True)

    name: str
    template_content: str
    is_default: bool = False


class PromptTemplateResponse(BaseModel):
    """Schema for prompt template response."""
    model_config = ConfigDict(from_attributes=True)

    id: str
    kb_id: str
    name: str
    template_content: str
    is_default: bool
    created_at: str