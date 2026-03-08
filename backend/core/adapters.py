from abc import ABC, abstractmethod
from typing import Any, List

from langchain.chat_models.base import BaseChatModel
from langchain.embeddings.base import Embeddings

from config import settings

# Try importing OpenAI components
try:
    from langchain_openai import ChatOpenAI, OpenAIEmbeddings
except ImportError:
    ChatOpenAI = None
    OpenAIEmbeddings = None

# Try importing HuggingFace components
try:
    from langchain_huggingface import HuggingFaceEmbeddings
except ImportError:
    try:
        from langchain_community.embeddings import HuggingFaceEmbeddings
    except ImportError:
        HuggingFaceEmbeddings = None


class BaseLLMAdapter(ABC):
    """Abstract base class for LLM adapters."""

    @abstractmethod
    def create(self, model_id: str, **kwargs) -> BaseChatModel:
        """Create an LLM instance."""
        pass


class BaseEmbeddingAdapter(ABC):
    """Abstract base class for embedding adapters."""

    @abstractmethod
    def create(self, model_id: str, **kwargs) -> Embeddings:
        """Create an embedding instance."""
        pass


class OpenAILLMAdapter(BaseLLMAdapter):
    """OpenAI LLM adapter."""

    def create(self, model_id: str, api_key: str = "", **kwargs) -> BaseChatModel:
        if ChatOpenAI is None:
            raise ImportError("langchain_openai is not installed")

        # Add base_url if configured (for OpenAI-compatible services like SiliconFlow)
        params = {
            "model": model_id,
            "api_key": api_key,
            "streaming": True,
            **kwargs,
        }
        if settings.OPENAI_BASE_URL:
            params["base_url"] = settings.OPENAI_BASE_URL

        return ChatOpenAI(**params)


class OpenAIEmbeddingAdapter(BaseEmbeddingAdapter):
    """OpenAI embedding adapter."""

    def create(self, model_id: str, api_key: str = "", **kwargs) -> Embeddings:
        if OpenAIEmbeddings is None:
            raise ImportError("langchain_openai is not installed")

        # Add base_url if configured (for OpenAI-compatible services like SiliconFlow)
        params = {
            "model": model_id,
            "api_key": api_key,
            **kwargs,
        }
        if settings.OPENAI_BASE_URL:
            params["base_url"] = settings.OPENAI_BASE_URL

        return OpenAIEmbeddings(**params)


class SentenceTransformerEmbeddingAdapter(BaseEmbeddingAdapter):
    """Sentence Transformer embedding adapter."""

    def create(self, model_id: str, **kwargs) -> Embeddings:
        if HuggingFaceEmbeddings is None:
            raise ImportError("HuggingFace embeddings is not installed")

        return HuggingFaceEmbeddings(
            model_name=model_id,
            **kwargs,
        )