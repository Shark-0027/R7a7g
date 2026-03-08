import os
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from core.exceptions import global_exception_handler
from core.logger import logger
from database import init_db
from api.v1 import docs, chat, models, prompts


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan handler."""
    # Startup
    os.makedirs("data/vectors", exist_ok=True)
    os.makedirs("data/uploads", exist_ok=True)
    init_db()
    logger.info("Database initialized")

    yield

    # Shutdown
    logger.info("Application shutting down")


app = FastAPI(lifespan=lifespan)

# Register CORS
app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# Register global exception handler
app.add_exception_handler(Exception, global_exception_handler)

# Register routers
app.include_router(docs.router, prefix="/api/v1")
app.include_router(chat.router, prefix="/api/v1")
app.include_router(models.router, prefix="/api/v1")
app.include_router(prompts.router, prefix="/api/v1")


@app.get("/health")
async def health_check():
    return {"status": "ok"}