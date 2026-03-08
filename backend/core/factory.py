from typing import Any, Dict, List

from core.adapters import (
    OpenAILLMAdapter,
    OpenAIEmbeddingAdapter,
    SentenceTransformerEmbeddingAdapter,
)
from core.exceptions import ModelNotSupported


# Supported LLM models (SiliconFlow)
SUPPORTED_LLMS = [
    {"id": "Qwen/Qwen2.5-7B-Instruct", "name": "Qwen2.5 7B", "provider": "siliconflow"},
    {"id": "deepseek-ai/DeepSeek-V3", "name": "DeepSeek V3", "provider": "siliconflow"},
]

# Supported embedding models (SiliconFlow)
SUPPORTED_EMBEDDINGS = [
    {"id": "BAAI/bge-m3", "name": "BGE M3", "provider": "siliconflow"},
    {"id": "BAAI/bge-large-zh-v1.5", "name": "BGE Large ZH", "provider": "siliconflow"},
]


class LLMFactory:
    """Factory for creating LLM instances."""

    _adapters = {
        "openai": OpenAILLMAdapter(),
        "siliconflow": OpenAILLMAdapter(),  # SiliconFlow is OpenAI-compatible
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
        "siliconflow": OpenAIEmbeddingAdapter(),  # SiliconFlow is OpenAI-compatible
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