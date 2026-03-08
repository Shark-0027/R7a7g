import os
from sqlalchemy import create_engine
from sqlalchemy.orm import sessionmaker, declarative_base

from core.logger import logger

# Database file path
DATABASE_URL = "sqlite:///./data/metadata.db"

# Create engine
engine = create_engine(
    DATABASE_URL,
    connect_args={"check_same_thread": False},
    echo=False,
)

# Create session factory
SessionLocal = sessionmaker(autocommit=False, autoflush=False, bind=engine)

# Base class for models
Base = declarative_base()


def get_db():
    """
    Dependency injection for database session.
    Yields a database session and ensures it is closed after use.
    """
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def init_db():
    """
    Create all database tables and run migrations.
    """
    from models.db_models import (
        KnowledgeBase,
        Document,
        PromptTemplate,
        ChatSession,
        Message,
    )
    Base.metadata.create_all(bind=engine)

    # Run migrations
    _run_migrations()


def _run_migrations():
    """
    Run data migrations to fix existing issues.
    """
    db = SessionLocal()
    try:
        from models.db_models import KnowledgeBase

        # Migration 1: Fix invalid embedding models
        # Old knowledge bases may have "text-embedding-3-small" which is not supported
        invalid_models = ["text-embedding-3-small", "text-embedding-ada-002"]
        valid_model = "BAAI/bge-m3"

        for model in invalid_models:
            count = db.query(KnowledgeBase).filter(
                KnowledgeBase.embedding_model == model
            ).update({"embedding_model": valid_model})

            if count > 0:
                logger.info(f"Migration: Updated {count} knowledge bases from '{model}' to '{valid_model}'")

        db.commit()
    except Exception as e:
        logger.warning(f"Migration warning: {e}")
        db.rollback()
    finally:
        db.close()