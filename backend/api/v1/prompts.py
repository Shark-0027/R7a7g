from typing import List
from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from database import get_db
from models.schemas import (
    ApiResponse,
    PromptTemplateCreate,
    PromptTemplateResponse,
)
from repositories.sqlite_repository import SQLiteRepository
from core.dependencies import verify_api_key


router = APIRouter(prefix="/prompts", tags=["Prompts"])


@router.post("/save", response_model=ApiResponse[PromptTemplateResponse])
async def save_prompt(
    kb_id: str,
    prompt_data: PromptTemplateCreate,
    db: Session = Depends(get_db),
    _: None = Depends(verify_api_key),
):
    """Save a prompt template."""
    repo = SQLiteRepository(db)

    # Validate KB exists
    repo.get_kb(kb_id)

    # Create prompt
    prompt = repo.create_prompt(kb_id, prompt_data)

    return ApiResponse(
        data=PromptTemplateResponse(
            id=prompt.id,
            kb_id=prompt.kb_id,
            name=prompt.name,
            template_content=prompt.template_content,
            is_default=prompt.is_default,
            created_at=prompt.created_at.isoformat(),
        )
    )


@router.get("/list", response_model=ApiResponse[List[PromptTemplateResponse]])
async def list_prompts(
    kb_id: str = Query(..., description="Knowledge base ID"),
    db: Session = Depends(get_db),
    _: None = Depends(verify_api_key),
):
    """List prompt templates for a knowledge base."""
    repo = SQLiteRepository(db)

    # Validate KB exists
    repo.get_kb(kb_id)

    # List prompts
    prompts = repo.list_prompts(kb_id)

    return ApiResponse(
        data=[
            PromptTemplateResponse(
                id=p.id,
                kb_id=p.kb_id,
                name=p.name,
                template_content=p.template_content,
                is_default=p.is_default,
                created_at=p.created_at.isoformat(),
            )
            for p in prompts
        ]
    )