import os
import shutil
from datetime import datetime
from typing import List
from pathlib import Path

from fastapi import APIRouter, BackgroundTasks, Depends, File, Form, HTTPException, UploadFile
from fastapi.responses import JSONResponse
from sqlalchemy.orm import Session

from database import get_db
from models.schemas import (
    ApiResponse,
    KnowledgeBaseCreate,
    KnowledgeBaseResponse,
    DocumentStatusResponse,
)
from repositories.sqlite_repository import SQLiteRepository
from repositories.chroma_repository import ChromaRepository
from services.tasks import process_document
from core.dependencies import verify_api_key
from core.logger import logger
from config import settings


router = APIRouter(prefix="/kb", tags=["Knowledge Base"])

# File upload constraints
MAX_FILES = 20
MAX_FILE_SIZE = 50 * 1024 * 1024  # 50MB
ALLOWED_TYPES = {"pdf", "docx", "md", "txt"}


def save_upload_file(upload_file: UploadFile, destination: str) -> str:
    """Save an uploaded file to the destination."""
    os.makedirs(os.path.dirname(destination), exist_ok=True)
    with open(destination, "wb") as f:
        shutil.copyfileobj(upload_file.file, f)
    return destination


@router.post("", response_model=ApiResponse[KnowledgeBaseResponse])
async def create_knowledge_base(
    kb_data: KnowledgeBaseCreate,
    db: Session = Depends(get_db),
    _: None = Depends(verify_api_key),
):
    """Create a new knowledge base."""
    repo = SQLiteRepository(db)
    kb = repo.create_kb(kb_data)

    # Create Chroma collection
    chroma_repo = ChromaRepository(persist_directory=settings.CHROMA_PERSIST_DIR)
    chroma_repo.get_or_create_collection(kb.id)

    return ApiResponse(
        data=KnowledgeBaseResponse(
            id=kb.id,
            name=kb.name,
            embedding_model=kb.embedding_model,
            embedding_config=kb.embedding_config,
            default_top_k=kb.default_top_k,
            created_at=kb.created_at.isoformat(),
        )
    )


@router.get("", response_model=ApiResponse[List[KnowledgeBaseResponse]])
async def list_knowledge_bases(
    db: Session = Depends(get_db),
    _: None = Depends(verify_api_key),
):
    """List all knowledge bases."""
    repo = SQLiteRepository(db)
    kbs = repo.list_kbs()

    return ApiResponse(
        data=[
            KnowledgeBaseResponse(
                id=kb.id,
                name=kb.name,
                embedding_model=kb.embedding_model,
                embedding_config=kb.embedding_config,
                default_top_k=kb.default_top_k,
                created_at=kb.created_at.isoformat(),
            )
            for kb in kbs
        ]
    )


@router.get("/{kb_id}", response_model=ApiResponse[KnowledgeBaseResponse])
async def get_knowledge_base(
    kb_id: str,
    db: Session = Depends(get_db),
    _: None = Depends(verify_api_key),
):
    """Get a knowledge base by ID."""
    repo = SQLiteRepository(db)
    kb = repo.get_kb(kb_id)

    return ApiResponse(
        data=KnowledgeBaseResponse(
            id=kb.id,
            name=kb.name,
            embedding_model=kb.embedding_model,
            embedding_config=kb.embedding_config,
            default_top_k=kb.default_top_k,
            created_at=kb.created_at.isoformat(),
        )
    )


@router.delete("/{kb_id}", response_model=ApiResponse[dict])
async def delete_knowledge_base(
    kb_id: str,
    db: Session = Depends(get_db),
    _: None = Depends(verify_api_key),
):
    """Delete a knowledge base."""
    # Delete Chroma collection first
    chroma_repo = ChromaRepository(persist_directory=settings.CHROMA_PERSIST_DIR)
    chroma_repo.delete_collection(kb_id)

    # Delete from SQLite
    repo = SQLiteRepository(db)
    repo.delete_kb(kb_id)

    # Delete uploaded files
    upload_dir = f"data/uploads/{kb_id}"
    if os.path.exists(upload_dir):
        shutil.rmtree(upload_dir)

    return ApiResponse(data={"deleted": kb_id})


@router.put("/{kb_id}", response_model=ApiResponse[KnowledgeBaseResponse])
async def update_knowledge_base(
    kb_id: str,
    kb_data: KnowledgeBaseCreate,
    db: Session = Depends(get_db),
    _: None = Depends(verify_api_key),
):
    """Update a knowledge base."""
    repo = SQLiteRepository(db)
    kb = repo.update_kb(
        kb_id,
        name=kb_data.name,
        embedding_model=kb_data.embedding_model,
        embedding_config=kb_data.embedding_config,
        default_top_k=kb_data.default_top_k,
    )

    return ApiResponse(
        data=KnowledgeBaseResponse(
            id=kb.id,
            name=kb.name,
            embedding_model=kb.embedding_model,
            embedding_config=kb.embedding_config,
            default_top_k=kb.default_top_k,
            created_at=kb.created_at.isoformat(),
        )
    )


@router.post("/upload", response_model=ApiResponse[List[str]])
async def upload_documents(
    background_tasks: BackgroundTasks,
    kb_id: str = Form(...),
    files: list[UploadFile] = File(...),
    db: Session = Depends(get_db),
    _: None = Depends(verify_api_key),
):
    """Upload documents to a knowledge base."""
    # Validate file count
    if len(files) > MAX_FILES:
        raise HTTPException(
            status_code=400,
            detail=f"Maximum {MAX_FILES} files allowed",
        )

    # Validate KB exists
    repo = SQLiteRepository(db)
    repo.get_kb(kb_id)

    # Create upload directory
    upload_dir = f"data/uploads/{kb_id}"
    os.makedirs(upload_dir, exist_ok=True)

    doc_ids = []
    for file in files:
        # Validate file type
        ext = Path(file.filename).suffix.lstrip(".").lower()
        if ext not in ALLOWED_TYPES:
            raise HTTPException(
                status_code=400,
                detail=f"File type .{ext} not allowed. Allowed: {ALLOWED_TYPES}",
            )

        # Validate file size
        contents = await file.read()
        size = len(contents)
        await file.seek(0)  # Reset pointer for subsequent reads
        if size > MAX_FILE_SIZE:
            raise HTTPException(
                status_code=400,
                detail=f"File {file.filename} exceeds {MAX_FILE_SIZE // (1024*1024)}MB limit",
            )

        # Save file
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        filename = f"{timestamp}_{file.filename}"
        file_path = os.path.join(upload_dir, filename)

        # Write file content directly
        os.makedirs(os.path.dirname(file_path), exist_ok=True)
        with open(file_path, "wb") as f:
            f.write(contents)

        # Determine doc type
        doc_type = ext if ext != "md" else "markdown"

        # Create document record
        doc = repo.create_document(kb_id, file_path, doc_type)
        doc_ids.append(doc.id)

        # Queue background task
        logger.info(f"Queueing background task for document {doc.id}, kb_id={kb_id}, file_path={file_path}")
        background_tasks.add_task(
            process_document,
            doc.id,
            kb_id,
            file_path,
            doc_type,
            db,
        )

    return ApiResponse(data=doc_ids, code=202, message="Documents queued for processing")


@router.post("/fetch-web", response_model=ApiResponse[List[str]])
async def fetch_web_content(
    kb_id: str,
    url: str,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
    _: None = Depends(verify_api_key),
):
    """Fetch content from a web URL."""
    # Validate KB exists
    repo = SQLiteRepository(db)
    repo.get_kb(kb_id)

    # Create document record
    doc = repo.create_document(kb_id, url, "web")
    doc_ids = [doc.id]

    # Queue background task
    background_tasks.add_task(
        process_document,
        doc.id,
        kb_id,
        url,
        "web",
        db,
    )

    return ApiResponse(data=doc_ids, code=202, message="Web content queued for processing")


@router.post("/fetch-github", response_model=ApiResponse[List[str]])
async def fetch_github_repo(
    kb_id: str,
    repo_url: str,
    branch: str = "main",
    background_tasks: BackgroundTasks = None,
    db: Session = Depends(get_db),
    _: None = Depends(verify_api_key),
):
    """Fetch content from a GitHub repository."""
    # Validate KB exists
    repo = SQLiteRepository(db)
    repo.get_kb(kb_id)

    # Create document record
    doc = repo.create_document(kb_id, repo_url, "github")
    doc_ids = [doc.id]

    # Queue background task
    background_tasks.add_task(
        process_document,
        doc.id,
        kb_id,
        repo_url,
        "github",
        db,
    )

    return ApiResponse(data=doc_ids, code=202, message="GitHub repo queued for processing")


@router.get("/{kb_id}/documents/{doc_id}/status", response_model=ApiResponse[DocumentStatusResponse])
async def get_document_status(
    kb_id: str,
    doc_id: str,
    db: Session = Depends(get_db),
    _: None = Depends(verify_api_key),
):
    """Get document processing status."""
    repo = SQLiteRepository(db)

    # Validate KB exists
    repo.get_kb(kb_id)

    # Get document
    doc = repo.get_document_status(doc_id)
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")

    if doc.kb_id != kb_id:
        raise HTTPException(status_code=400, detail="Document does not belong to this knowledge base")

    return ApiResponse(
        data=DocumentStatusResponse(
            id=doc.id,
            status=doc.status,
            error_message=doc.error_message,
            created_at=doc.created_at.isoformat(),
            updated_at=doc.updated_at.isoformat(),
        )
    )