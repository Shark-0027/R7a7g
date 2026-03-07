from pydantic_settings import BaseSettings


class Settings(BaseSettings):
    OPENAI_API_KEY: str = ""
    GITHUB_TOKEN: str = ""
    CHROMA_PERSIST_DIR: str = "./data/vectors"
    LOG_LEVEL: str = "INFO"
    API_KEY: str = ""  # Comma-separated support for multiple keys

    class Config:
        env_file = ".env"


settings = Settings()