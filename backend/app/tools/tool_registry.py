"""Registry for managing tool classes."""

import threading
from typing import Dict, List, Type

from loguru import logger

from backend.app.tools.base_tool import BaseTool
from backend.app.tools.exceptions import (
    ToolAlreadyRegisteredError,
    ToolNotFoundError,
    ToolRegistrationError,
)


class ToolRegistry:
    """A thread-safe singleton registry for managing tool classes."""

    _tools: Dict[str, Type[BaseTool]] = {}
    _lock = threading.Lock()

    @classmethod
    def register(cls, tool_class: Type[BaseTool]) -> None:
        """Register a new tool class.

        Args:
            tool_class: The tool class to register. Must be a subclass of BaseTool.

        Raises:
            ToolRegistrationError: If the provided class is not a valid BaseTool subclass
                or if it lacks a valid 'name' attribute.
            ToolAlreadyRegisteredError: If a tool with the same name is already registered.
        """
        if not isinstance(tool_class, type) or not issubclass(tool_class, BaseTool):
            logger.error(f"Failed to register tool: {tool_class} is not a subclass of BaseTool.")
            raise ToolRegistrationError(f"Tool {tool_class} must be a subclass of BaseTool.")

        tool_name = getattr(tool_class, "name", None)
        if not tool_name or not isinstance(tool_name, str):
            logger.error(f"Failed to register tool {getattr(tool_class, '__name__', str(tool_class))}: Missing or invalid 'name' attribute.")
            raise ToolRegistrationError(f"Tool class {getattr(tool_class, '__name__', str(tool_class))} must have a valid string 'name' attribute.")

        with cls._lock:
            if tool_name in cls._tools:
                logger.warning(f"Duplicate registration attempt: Tool '{tool_name}' is already registered.")
                raise ToolAlreadyRegisteredError(f"Tool with name '{tool_name}' is already registered.")

            cls._tools[tool_name] = tool_class
            logger.info(f"Successfully registered tool: '{tool_name}'")

    @classmethod
    def unregister(cls, tool_name: str) -> None:
        """Remove a tool from the registry.

        Args:
            tool_name: The name of the tool to unregister.

        Raises:
            ToolNotFoundError: If the tool does not exist in the registry.
        """
        with cls._lock:
            if tool_name not in cls._tools:
                logger.warning(f"Missing tool lookup for unregister: '{tool_name}' not found.")
                raise ToolNotFoundError(f"Cannot unregister tool. Tool '{tool_name}' not found.")

            del cls._tools[tool_name]
            logger.info(f"Successfully removed tool: '{tool_name}'")

    @classmethod
    def get(cls, tool_name: str) -> Type[BaseTool]:
        """Retrieve a registered tool class by name.

        Args:
            tool_name: The name of the tool to retrieve.

        Returns:
            The registered tool class.

        Raises:
            ToolNotFoundError: If the tool does not exist in the registry.
        """
        with cls._lock:
            if tool_name not in cls._tools:
                logger.warning(f"Missing tool lookup for get: '{tool_name}' not found in registry.")
                raise ToolNotFoundError(f"Tool '{tool_name}' not found.")

            return cls._tools[tool_name]

    @classmethod
    def exists(cls, tool_name: str) -> bool:
        """Check if a tool is registered.

        Args:
            tool_name: The name of the tool to check.

        Returns:
            True if the tool is registered, False otherwise.
        """
        with cls._lock:
            return tool_name in cls._tools

    @classmethod
    def list_tools(cls) -> List[str]:
        """Get a sorted list of all registered tool names.

        Returns:
            A sorted list containing the names of all registered tools.
        """
        with cls._lock:
            return sorted(cls._tools.keys())
