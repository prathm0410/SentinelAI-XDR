"""Exceptions for the tool management system."""

class ToolError(Exception):
    """Base exception for all tool-related errors."""


class ToolRegistrationError(ToolError):
    """Raised when there is an error registering a tool."""


class ToolAlreadyRegisteredError(ToolRegistrationError):
    """Raised when attempting to register a tool that is already registered."""


class ToolNotFoundError(ToolError):
    """Raised when a requested tool cannot be found in the registry."""
