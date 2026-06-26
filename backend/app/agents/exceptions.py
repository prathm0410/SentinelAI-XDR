"""
Custom exceptions tailored for the multi-agent framework lifecycle.
"""

from backend.app.core.exceptions import ApplicationException


class AgentException(ApplicationException):
    """
    Base exception class for all agent-related failures.
    """

    def __init__(self, message: str, error_code: str = "AGENT_ERROR"):
        super().__init__(message, error_code=error_code, status_code=500)


class InitializationException(AgentException):
    """
    Raised when an agent fails to bootstrap, acquire resources, or validate config.
    """

    def __init__(self, message: str):
        super().__init__(message, error_code="AGENT_INIT_FAILED")


class ExecutionException(AgentException):
    """
    Raised when an agent encounters a critical failure during its run phase.
    """

    def __init__(self, message: str):
        super().__init__(message, error_code="AGENT_EXECUTION_FAILED")


class ValidationException(AgentException):
    """
    Raised when an agent fails to validate its input context or output result.
    """

    def __init__(self, message: str):
        super().__init__(message, error_code="AGENT_VALIDATION_FAILED")
