"""
Middleware registration module.
Exposes the specific middleware classes used in the FastAPI application.
"""

from backend.app.middleware.logging_middleware import RequestLoggingMiddleware
from backend.app.middleware.security_middleware import SecurityHeadersMiddleware

__all__ = ["RequestLoggingMiddleware", "SecurityHeadersMiddleware"]
