from typing import Any, Dict, List

from core.adapters import (
    OpenAILLMAdapter,
    OpenAIEmbeddingAdapter,
    SentenceTransformerEmbeddingAdapter,
)
from core.exceptions import ModelNotSupported


# Supported LLM models
SUPPORTED_LLMS = [
    {"id": "gpt-4o", "name": "GPT-4o", "provider": "openai"},
    {"id": "gpt-4o-mini", "name": "GPT-4o Mini", "provider": "openai"},
    {"id": "gpt-3.5-turbo", "name": "GPT-3.5 Turbo", "provider": "openai"},
]

# Supported embedding models
SUPPORTED_EMBEDDINGS = [
    {"id": "text-embedding-3-small", "name": "OpenAI Embedding Small", "provider": "openai"},
    {"id": "text-embedding-3-large", "name": "OpenAI Embedding Large", "provider": "openai"},
]


class LLMFactory:
    """Factory for creating LLM instances."""

    _adapters = {
        "openai": OpenAILLMAdapter(),
    }

    @classmethod
    def create(cls, model_id: str, api_key: str = "", **kwargs) -> Any:
        """
        Create an LLM instance based on model ID.

        Args:
            model_id: The model identifier
            api_key: API key for authentication
            **kwargs: Additional model parameters

        Returns:
            LLM instance

        Raises:
            ModelNotSupported: If the model is not supported
        """
        # Find model info
        model_info = None
        for model in SUPPORTED_LLMS:
            if model["id"] == model_id:
                model_info = model
                break

        if model_info is None:
            raise ModelNotSupported(f"Model {model_id} is not supported")

        # Get adapter
        provider = model_info["provider"]
        adapter = cls._adapters.get(provider)

        if adapter is None:
            raise ModelNotSupported(f"Provider {provider} is not supported")

        # Create model instance
        return adapter.create(model_id, api_key=api_key, **kwargs)


class EmbeddingFactory:
    """Factory for creating embedding instances."""

    _adapters = {
        "openai": OpenAIEmbeddingAdapter(),
        "huggingface": SentenceTransformerEmbeddingAdapter(),
    }

    @classmethod
    def create(cls, model_id: str, api_key: str = "", **kwargs) -> Any:
        """
        Create an embedding instance based on model ID.

        Args:
            model_id: The model identifier
            api_key: API key for authentication
            **kwargs: Additional model parameters

        Returns:
            Embedding instance

        Raises:
            ModelNotSupported: If the model is not supported
        """
        # Find model info
        model_info = None
        for model in SUPPORTED_EMBEDDINGS:
            if model["id"] == model_id:
                model_info = model
                break

        if model_info is None:
            # Try HuggingFace as fallback for sentence transformers
            if "sentence" in model_id.lower() or "all-" in model_id:
                adapter = cls._adapters.get("huggingface")
                if adapter:
                    return adapter.create(model_id, **kwargs)
            raise ModelNotSupported(f"Embedding model {model_id} is not supported")

        # Get adapter
        provider = model_info["provider"]
        adapter = cls._adapters.get(provider)

        if adapter is None:
            raise ModelNotSupported(f"Provider {provider} is not supported")

        # Create embedding instance
        return adapter.create(model_id, api_key=api_key, **kwargs)