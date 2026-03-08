from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    OPENAI_API_KEY: str = ""
    OPENAI_BASE_URL: str = ""
    GITHUB_TOKEN: str = ""
    CHROMA_PERSIST_DIR: str = "./data/vectors"
    LOG_LEVEL: str = "INFO"
    API_KEY: str = ""  # Comma-separated support for multiple keys

    model_config = SettingsConfigDict(
        env_file=["../.env", ".env"],
        env_file_encoding="utf-8"
    )


settings = Settings()