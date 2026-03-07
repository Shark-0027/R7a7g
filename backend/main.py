import os
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from core.exceptions import global_exception_handler
from core.logger import logger
from database import init_db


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


@app.get("/health")
async def health_check():
    return {"status": "ok"}