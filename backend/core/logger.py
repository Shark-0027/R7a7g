import sys
from loguru import logger

from config import settings

# Remove default handler
logger.remove()

# Add new handler with custom format
logger.add(
    sys.stdout,
    format="{time:YYYY-MM-DD HH:mm:ss} | {level} | {name}:{function}:{line} - {message}",
    level=settings.LOG_LEVEL,
    colorize=True,
)

# Add file handler for persistent logs
logger.add(
    "logs/app.log",
    format="{time:YYYY-MM-DD HH:mm:ss} | {level} | {name}:{function}:{line} - {message}",
    level=settings.LOG_LEVEL,
    rotation="500 MB",
    retention="10 days",
    compression="zip",
)

__all__ = ["logger"]