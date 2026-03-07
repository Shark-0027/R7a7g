from fastapi import HTTPException, Request
from fastapi.responses import JSONResponse

from config import settings
from core.logger import logger


# Error code definitions
class ErrorCode:
    # Client errors (4xxxx)
    KNOWLEDGE_BASE_NOT_FOUND = 40002
    FILE_UPLOAD_ERROR = 40003
    PROMPT_NOT_FOUND = 40004
    MODEL_NOT_SUPPORTED = 40005

    # Server errors (5xxxx)
    MODEL_INVOKE_ERROR = 50002
    VECTOR_STORE_ERROR = 50003


# Custom exceptions
class KnowledgeBaseNotFound(HTTPException):
    def __init__(self, detail: str = "Knowledge base not found"):
        super().__init__(status_code=404, detail=detail)
        self.code = ErrorCode.KNOWLEDGE_BASE_NOT_FOUND


class FileUploadError(HTTPException):
    def __init__(self, detail: str = "File upload failed"):
        super().__init__(status_code=400, detail=detail)
        self.code = ErrorCode.FILE_UPLOAD_ERROR


class PromptNotFound(HTTPException):
    def __init__(self, detail: str = "Prompt not found"):
        super().__init__(status_code=404, detail=detail)
        self.code = ErrorCode.PROMPT_NOT_FOUND


class ModelNotSupported(HTTPException):
    def __init__(self, detail: str = "Model not supported"):
        super().__init__(status_code=400, detail=detail)
        self.code = ErrorCode.MODEL_NOT_SUPPORTED


class ModelInvokeError(HTTPException):
    def __init__(self, detail: str = "Model invocation failed"):
        super().__init__(status_code=500, detail=detail)
        self.code = ErrorCode.MODEL_INVOKE_ERROR


class VectorStoreError(HTTPException):
    def __init__(self, detail: str = "Vector store operation failed"):
        super().__init__(status_code=500, detail=detail)
        self.code = ErrorCode.VECTOR_STORE_ERROR


# Global exception handler
async def global_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    logger.error(f"Global exception: {exc}")

    if isinstance(exc, HTTPException):
        code = getattr(exc, "code", ErrorCode.KNOWLEDGE_BASE_NOT_FOUND)
        return JSONResponse(
            status_code=exc.status_code,
            content={
                "code": code,
                "message": exc.detail,
                "data": None,
            },
        )

    # Handle unexpected exceptions
    return JSONResponse(
        status_code=500,
        content={
            "code": 50000,
            "message": "Internal server error",
            "data": None,
        },
    )