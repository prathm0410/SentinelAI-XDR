"""
Centralized logging configuration using Loguru.

Ensures all application logs follow a structured format and are 
routed to both the console and rotating log files.
"""

import sys
import uuid
from contextvars import ContextVar

from loguru import logger

from backend.app.core.config import settings

# Context variable to track the request ID across asynchronous executions
request_id_ctx: ContextVar[str] = ContextVar("request_id", default="")


def setup_logging() -> None:
    """
    Initializes Loguru loggers.

    Removes the default logger and configures console and rotating 
    file handlers with a detailed, structured format.
    """
    logger.remove()

    log_format = (
        "<green>{time:YYYY-MM-DD HH:mm:ss.SSS}</green> | "
        "<level>{level: <8}</level> | "
        "<cyan>{module}</cyan>:<cyan>{function}</cyan>:<cyan>{line}</cyan> | "
        "<blue>[ReqID: {extra[req_id]}]</blue> - "
        "<level>{message}</level>"
    )

    def extract_req_id(record: dict) -> None:
        """Injects the request ID into the log record's extra context."""
        record["extra"]["req_id"] = request_id_ctx.get() or "system"

    # Console Logger
    logger.add(
        sys.stdout,
        colorize=True,
        format=log_format,
        level=settings.LOG_LEVEL,
        filter=extract_req_id,
    )

    # Rotating File Logger
    logger.add(
        "logs/sentinel.log",
        rotation="10 MB",
        retention="30 days",
        format=log_format,
        level=settings.LOG_LEVEL,
        filter=extract_req_id,
        serialize=False,  # Can be set to True for JSON structured logging
    )

    logger.info(f"Logging configured at level: {settings.LOG_LEVEL}")
