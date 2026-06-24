"""
Main application factory and entry point for the SentinelAI XDR FastAPI backend.

This module initializes the FastAPI instance, registers middleware, exception
handlers, and includes all nested API routers.
"""

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from loguru import logger

from backend.app.api import root
from backend.app.api.v1.api import api_router
from backend.app.core.config import settings
from backend.app.core.exceptions import ApplicationException, global_exception_handler
from backend.app.core.logging import setup_logging
from backend.app.middleware.logging_middleware import RequestLoggingMiddleware
from backend.app.middleware.security_middleware import SecurityHeadersMiddleware


def create_app() -> FastAPI:
    """
    Constructs and configures the FastAPI application instance.

    Returns:
        FastAPI: The fully configured application ready to be served.
    """
    # 1. Initialize centralized structured logging
    setup_logging()

    # 2. Instantiate the FastAPI application with OpenAPI configurations
    app = FastAPI(
        title=settings.PROJECT_NAME,
        version=settings.VERSION,
        description="Backend API for the Autonomous Multi-Agent Security Operations Platform.",
        openapi_url=f"{settings.API_PREFIX}/openapi.json",
        docs_url="/docs",
        redoc_url="/redoc",
    )

    # 3. Register Middlewares (Order matters: outermost first)
    app.add_middleware(RequestLoggingMiddleware)
    app.add_middleware(SecurityHeadersMiddleware)
    
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],  # Restrict in production via ENV configuration
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    # 4. Register Exception Handlers
    app.add_exception_handler(Exception, global_exception_handler)
    app.add_exception_handler(ApplicationException, global_exception_handler)

    # 5. Register API Routers
    app.include_router(root.router)
    app.include_router(api_router, prefix=settings.API_PREFIX)

    # 6. Application Lifecycle Events
    @app.on_event("startup")
    async def startup_event() -> None:
        """Executed immediately before the server starts accepting requests."""
        logger.info(f"Starting {settings.PROJECT_NAME} backend [v{settings.VERSION}]...")

    @app.on_event("shutdown")
    async def shutdown_event() -> None:
        """Executed during graceful server termination."""
        logger.info(f"Shutting down {settings.PROJECT_NAME} backend safely...")

    return app


# Uvicorn looks for 'app' by default
app = create_app()
