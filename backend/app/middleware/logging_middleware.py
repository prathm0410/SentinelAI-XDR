"""
Logging middleware for capturing request execution times and associating
requests with a unique trace ID.
"""

import time
import uuid
from typing import Awaitable, Callable

from fastapi import Request, Response
from loguru import logger
from starlette.middleware.base import BaseHTTPMiddleware

from backend.app.core.logging import request_id_ctx


class RequestLoggingMiddleware(BaseHTTPMiddleware):
    """
    Middleware that intercepts incoming HTTP requests, assigns a unique
    request ID, and logs the total processing time.
    """

    async def dispatch(
        self, request: Request, call_next: Callable[[Request], Awaitable[Response]]
    ) -> Response:
        """
        Processes the request, tracks execution time, and logs the outcome.

        Args:
            request (Request): The incoming HTTP request.
            call_next (Callable): The next middleware or route handler.

        Returns:
            Response: The HTTP response object.
        """
        # Assign a unique request ID and set it in context
        req_id = str(uuid.uuid4())
        token = request_id_ctx.set(req_id)
        
        start_time = time.time()
        
        try:
            logger.info(f"Incoming request: {request.method} {request.url.path}")
            response = await call_next(request)
            
            # Inject request ID into the response headers
            response.headers["X-Request-ID"] = req_id
            
            process_time = time.time() - start_time
            logger.info(
                f"Completed request: {request.method} {request.url.path} "
                f"| Status: {response.status_code} "
                f"| Time: {process_time:.4f}s"
            )
            return response
        finally:
            request_id_ctx.reset(token)
