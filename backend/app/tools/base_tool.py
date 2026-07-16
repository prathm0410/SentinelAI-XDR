import time
from abc import ABC, abstractmethod
from typing import Any, Dict, Optional, TypeVar
from loguru import logger
from pydantic import BaseModel, Field

# Define a generic type for Pydantic compatible output, if needed.
T = TypeVar("T")


class ToolResult(BaseModel):
    """
    Standardized result wrapper for all tools to ensure Pydantic compatibility.
    
    Attributes:
        success: Whether the tool executed and validated successfully.
        data: The output data from the tool's execution.
        error: An error message if the tool failed.
        metadata: Execution metrics and context (e.g., duration).
    """
    success: bool
    data: Optional[Any] = None
    error: Optional[str] = None
    metadata: Dict[str, Any] = Field(default_factory=dict)


class BaseTool(ABC):
    """
    Abstract base class for all SentinelAI tools.
    
    This class defines the enterprise standard lifecycle for tool execution:
    1. Initialize resources.
    2. Execute core logic.
    3. Validate output.
    4. Cleanup resources.
    
    Attributes:
        name (str): The unique name of the tool.
        description (str): A brief description of what the tool does.
        version (str): Semantic versioning for the tool.
    """

    @property
    @abstractmethod
    def name(self) -> str:
        """Returns the name of the tool."""
        pass

    @property
    @abstractmethod
    def description(self) -> str:
        """Returns the description of the tool."""
        pass

    @property
    @abstractmethod
    def version(self) -> str:
        """Returns the version of the tool."""
        pass

    async def initialize(self) -> None:
        """
        Prepares the tool for execution.
        
        Use this method to establish database connections, load configurations,
        or perform health checks before the core execution begins.
        """
        logger.debug(f"[{self.name} v{self.version}] Initializing...")

    @abstractmethod
    async def execute(self, input_data: Any) -> Any:
        """
        Contains the core logic of the tool.
        
        Args:
            input_data: The input arguments required by the tool.
            
        Returns:
            The raw output of the tool execution.
            
        Raises:
            Exception: If an error occurs during execution.
        """
        pass

    async def validate(self, result: Any) -> bool:
        """
        Validates the output of the execute method.
        
        Args:
            result: The raw output returned by the `execute` method.
            
        Returns:
            bool: True if the result is valid and structurally sound, False otherwise.
        """
        logger.debug(f"[{self.name}] Validating output...")
        return True

    async def cleanup(self) -> None:
        """
        Cleans up resources after execution.
        
        Use this method to close file handlers, network sockets, or database connections.
        This is guaranteed to run even if execute() raises an exception.
        """
        logger.debug(f"[{self.name}] Cleaning up resources...")

    async def run(self, input_data: Any) -> ToolResult:
        """
        The main entry point for the tool. Orchestrates the execution lifecycle.
        
        Lifecycle:
            1. initialize()
            2. execute(input_data)
            3. validate(result)
            4. cleanup()
            
        Args:
            input_data: The input arguments for the tool.
            
        Returns:
            ToolResult: A standardized Pydantic model containing success status,
                        data, error messages, and metadata (execution time).
        """
        start_time = time.perf_counter()
        metadata: Dict[str, Any] = {"version": self.version}
        
        logger.info(f"[{self.name}] Starting execution.")

        try:
            # 1. Initialize
            await self.initialize()
            
            # 2. Execute
            logger.debug(f"[{self.name}] Executing logic...")
            raw_result = await self.execute(input_data)
            
            # 3. Validate
            is_valid = await self.validate(raw_result)
            if not is_valid:
                error_msg = "Validation failed for tool output."
                logger.warning(f"[{self.name}] {error_msg}")
                metadata["duration_ms"] = round((time.perf_counter() - start_time) * 1000, 2)
                return ToolResult(success=False, data=raw_result, error=error_msg, metadata=metadata)
            
            # Success
            metadata["duration_ms"] = round((time.perf_counter() - start_time) * 1000, 2)
            logger.info(f"[{self.name}] Execution completed successfully in {metadata['duration_ms']}ms.")
            return ToolResult(success=True, data=raw_result, metadata=metadata)
            
        except Exception as e:
            error_msg = f"Exception during execution: {str(e)}"
            logger.error(f"[{self.name}] {error_msg}", exc_info=True)
            metadata["duration_ms"] = round((time.perf_counter() - start_time) * 1000, 2)
            return ToolResult(success=False, error=error_msg, metadata=metadata)
            
        finally:
            # 4. Cleanup (Always executes)
            try:
                await self.cleanup()
            except Exception as e:
                logger.error(f"[{self.name}] Error during cleanup: {str(e)}", exc_info=True)
