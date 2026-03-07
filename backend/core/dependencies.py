from fastapi import Header, HTTPException

from config import settings


def verify_api_key(x_api_key: str = Header(default="")) -> None:
    """
    Verify the API key from the request header.

    If settings.API_KEY is empty, skip verification (development mode).
    Otherwise, verify if the key is in the comma-separated key list.
    """
    if not settings.API_KEY:
        # Development mode - skip verification
        return

    valid_keys = [key.strip() for key in settings.API_KEY.split(",")]

    if x_api_key not in valid_keys:
        raise HTTPException(
            status_code=401,
            detail="Invalid API key",
        )