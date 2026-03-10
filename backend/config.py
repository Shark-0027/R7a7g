from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    # LLM Configuration
    LLM_PROVIDER: str = "siliconflow"  # openai, deepseek, siliconflow, minimax, qwen, moonshot
    LLM_API_KEY: str = ""
    LLM_BASE_URL: str = "https://api.siliconflow.cn/v1"
    LLM_MODEL: str = "Qwen/Qwen2.5-7B-Instruct"

    # Legacy LLM Configuration (for backward compatibility)
    OPENAI_API_KEY: str = ""
    OPENAI_BASE_URL: str = "https://api.siliconflow.cn/v1"
    OLLAMA_BASE_URL: str = "http://localhost:11434"

    # Embedding Configuration
    EMBEDDING_PROVIDER: str = "siliconflow"  # siliconflow, openai, ollama, huggingface, deepseek, minimax, qwen, moonshot
    EMBEDDING_API_KEY: str = ""
    EMBEDDING_BASE_URL: str = "https://api.siliconflow.cn/v1"
    EMBEDDING_MODEL: str = "BAAI/bge-m3"

    # Database & Storage
    CHROMA_PERSIST_DIR: str = "./data/vectors"

    # Logging & API
    LOG_LEVEL: str = "INFO"
    API_KEY: str = ""  # Comma-separated support for multiple keys
    GITHUB_TOKEN: str = ""

    model_config = SettingsConfigDict(
        env_file=["../.env", ".env"],
        env_file_encoding="utf-8"
    )


settings = Settings()