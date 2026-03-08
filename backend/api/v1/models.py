from fastapi import APIRouter, Depends

from models.schemas import ApiResponse
from core.factory import SUPPORTED_LLMS, SUPPORTED_EMBEDDINGS
from core.dependencies import verify_api_key


router = APIRouter(prefix="/models", tags=["Models"])


@router.get("/list", response_model=ApiResponse[dict])
async def list_models(
    _: None = Depends(verify_api_key),
):
    """List available models."""
    return ApiResponse(
        data={
            "llms": SUPPORTED_LLMS,
            "embeddings": SUPPORTED_EMBEDDINGS,
        }
    )