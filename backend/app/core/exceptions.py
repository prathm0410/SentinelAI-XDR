"""
Custom application exceptions for SentinelAI XDR.

Defines the base exception class and specific domain exceptions,
along with the global exception handler for FastAPI.
"""

from datetime import datetime, timezone
from typing import Any, Dict

from fastapi import Request
from fastapi.responses import JSONResponse
from loguru import logger


class ApplicationException(Exception):
    """
    Base exception class for all application-level errors.

    Attributes:
        message (str): Human-readable error message.
        error_code (str): A unique string identifier for the error type.
        status_code (int): HTTP status code to return.
    """

    def __init__(self, message: str, error_code: str = "INTERNAL_ERROR", status_code: int = 500):
        super().__init__(message)
        self.message = message
        self.error_code = error_code
        self.status_code = status_code


class ValidationException(ApplicationException):
    """Exception raised for data validation errors."""

    def __init__(self, message: str):
        super().__init__(message, error_code="VALIDATION_ERROR", status_code=400)


class ConfigurationException(ApplicationException):
    """Exception raised for system configuration errors."""

    def __init__(self, message: str):
        super().__init__(message, error_code="CONFIGURATION_ERROR", status_code=500)


class ResourceNotFoundException(ApplicationException):
    """Exception raised when a requested resource is not found."""

    def __init__(self, message: str):
        super().__init__(message, error_code="RESOURCE_NOT_FOUND", status_code=404)


async def global_exception_handler(request: Request, exc: Exception) -> JSONResponse:
    """
    Global exception handler to catch all exceptions and format them 
    as standardized JSON responses.

    Args:
        request (Request): The incoming FastAPI request.
        exc (Exception): The exception that was raised.

    Returns:
        JSONResponse: A structured JSON error response.
    """
    # Default to 500 Internal Server Error
    status_code = 500
    error_code = "INTERNAL_SERVER_ERROR"
    message = "An unexpected error occurred."

    if isinstance(exc, ApplicationException):
        status_code = exc.status_code
        error_code = exc.error_code
        message = exc.message
    else:
        # Log unexpected exceptions with full traceback
        logger.exception("Unhandled exception caught by global handler.")

    response_content: Dict[str, Any] = {
        "success": False,
        "message": message,
        "error_code": error_code,
        "timestamp": datetime.now(timezone.utc).isoformat(),
        "path": str(request.url.path),
    }

    return JSONResponse(status_code=status_code, content=response_content)
