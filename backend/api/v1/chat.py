from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse
from sqlalchemy.orm import Session
import json

from database import get_db
from models.schemas import ApiResponse
from services.rag_pipeline import RAGPipelineService
from core.dependencies import verify_api_key


router = APIRouter(prefix="/chat", tags=["Chat"])


@router.post("/ask")
async def ask_question(
    kb_id: str,
    question: str,
    top_k: int = 5,
    llm_id: str = "gpt-4o-mini",
    prompt_template: str | None = None,
    db: Session = Depends(get_db),
    _: None = Depends(verify_api_key),
):
    """
    Ask a question to a knowledge base with streaming response (SSE).
    """
    async def event_generator():
        service = RAGPipelineService()
        async for chunk in service.query_stream(
            kb_id=kb_id,
            question=question,
            top_k=top_k,
            llm_id=llm_id,
            prompt_template=prompt_template,
        ):
            if "token" in chunk:
                yield f"data: {json.dumps(chunk, ensure_ascii=False)}\n\n"
            elif "done" in chunk:
                yield f"data: {json.dumps(chunk, ensure_ascii=False)}\n\n"
            elif "error" in chunk:
                yield f"data: {json.dumps(chunk, ensure_ascii=False)}\n\n"

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "X-Accel-Buffering": "no",
        },
    )