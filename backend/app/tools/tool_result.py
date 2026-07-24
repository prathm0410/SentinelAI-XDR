"""Model for standardizing tool execution results."""

from datetime import datetime, timezone
from typing import Any, Dict, Optional

from pydantic import BaseModel, ConfigDict, Field


class ToolExecutionResult(BaseModel):
    """Represents the outcome of a tool execution.

    This model provides a standardized way to return results from any tool,
    including both successful outputs and error states, along with execution
    metrics.

    Attributes:
        success: Whether the tool executed successfully.
        tool_name: The name of the tool that was executed.
        execution_time: Time taken to execute the tool in seconds.
        data: The actual data returned by the tool, if successful.
        metadata: Additional metadata about the execution or result.
        error: Error message if the tool failed, otherwise None.
        timestamp: The UTC time when the result was generated.
    """

    success: bool
    tool_name: str
    execution_time: float
    data: Optional[Dict[str, Any]] = None
    metadata: Dict[str, Any] = Field(default_factory=dict)
    error: Optional[str] = None
    timestamp: datetime = Field(default_factory=lambda: datetime.now(timezone.utc))

    model_config = ConfigDict(
        frozen=True,
        extra="forbid",
        validate_assignment=True
    )

    @classmethod
    def success_result(
        cls,
        tool_name: str,
        execution_time: float,
        data: Optional[Dict[str, Any]] = None,
        metadata: Optional[Dict[str, Any]] = None,
    ) -> "ToolExecutionResult":
        """Create a successful tool execution result.

        Args:
            tool_name: The name of the executed tool.
            execution_time: The duration of the execution in seconds.
            data: The output data from the tool.
            metadata: Any additional metadata for the result.

        Returns:
            A new instance of ToolExecutionResult indicating success.
        """
        return cls(
            success=True,
            tool_name=tool_name,
            execution_time=execution_time,
            data=data,
            metadata=metadata or {},
            error=None,
        )

    @classmethod
    def failure_result(
        cls,
        tool_name: str,
        execution_time: float,
        error: str,
        metadata: Optional[Dict[str, Any]] = None,
    ) -> "ToolExecutionResult":
        """Create a failed tool execution result.

        Args:
            tool_name: The name of the executed tool.
            execution_time: The duration of the execution in seconds.
            error: The error message detailing why the tool failed.
            metadata: Any additional metadata for the result.

        Returns:
            A new instance of ToolExecutionResult indicating failure.
        """
        return cls(
            success=False,
            tool_name=tool_name,
            execution_time=execution_time,
            data=None,
            metadata=metadata or {},
            error=error,
        )
