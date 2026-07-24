"""Enterprise-grade ToolManager for orchestrating tool execution."""

import time
from typing import Any, Dict, List, Optional

from loguru import logger

from backend.app.tools.base_tool import BaseTool
from backend.app.tools.exceptions import ToolNotFoundError, ToolRegistrationError
from backend.app.tools.tool_registry import ToolRegistry
from backend.app.tools.tool_result import ToolExecutionResult


class ToolManager:
    """Orchestrates the execution of registered tools.
    
    This class handles the instantiation and execution of tools, providing
    a consistent interface and robust error handling without implementing
    any business logic itself.
    """
    
    async def run_tool(
        self,
        tool_name: str,
        input_data: Any,
        metadata: Optional[Dict[str, Any]] = None,
    ) -> ToolExecutionResult:
        """Execute a tool by name with the provided input data.
        
        Retrieves the tool from the registry, instantiates it, and calls
        its run method. Measures execution time and ensures a standard
        ToolExecutionResult is always returned, even if errors occur.
        
        Args:
            tool_name: The name of the tool to execute.
            input_data: The input payload to pass to the tool.
            metadata: Optional dictionary of additional context to pass along.
            
        Returns:
            ToolExecutionResult: The standard result model containing output
                or error details.
        """
        start_time = time.perf_counter()
        logger.info(f"Tool execution started: '{tool_name}'")
        
        try:
            tool_class = ToolRegistry.get(tool_name)
            tool_instance: BaseTool = tool_class()
            
            tool_result = await tool_instance.run(input_data)
            
            execution_time = time.perf_counter() - start_time
            
            if tool_result.success:
                logger.info(f"Tool execution completed: '{tool_name}' in {execution_time:.4f}s")
                return ToolExecutionResult.success_result(
                    tool_name=tool_name,
                    execution_time=execution_time,
                    data=tool_result.data,
                    metadata=metadata,
                )
            else:
                error_msg = tool_result.error or "Tool execution failed internally without a specific error."
                logger.error(f"Execution failure: '{tool_name}' failed. {error_msg}")
                return ToolExecutionResult.failure_result(
                    tool_name=tool_name,
                    execution_time=execution_time,
                    error=error_msg,
                    metadata=metadata,
                )
                
        except ToolNotFoundError as e:
            execution_time = time.perf_counter() - start_time
            logger.error(f"Execution failure: Tool '{tool_name}' not found. {e}")
            return ToolExecutionResult.failure_result(
                tool_name=tool_name,
                execution_time=execution_time,
                error=str(e),
                metadata=metadata,
            )
        except ToolRegistrationError as e:
            execution_time = time.perf_counter() - start_time
            logger.error(f"Execution failure: Tool registration error for '{tool_name}'. {e}")
            return ToolExecutionResult.failure_result(
                tool_name=tool_name,
                execution_time=execution_time,
                error=str(e),
                metadata=metadata,
            )
        except Exception as e:
            execution_time = time.perf_counter() - start_time
            logger.error(f"Execution failure: Unexpected error during execution of '{tool_name}'. {e}", exc_info=True)
            return ToolExecutionResult.failure_result(
                tool_name=tool_name,
                execution_time=execution_time,
                error=f"Unexpected error: {str(e)}",
                metadata=metadata,
            )

    def list_available_tools(self) -> List[str]:
        """List all tools currently available in the registry.
        
        Returns:
            List[str]: A list of registered tool names.
        """
        return ToolRegistry.list_tools()

    def tool_exists(self, tool_name: str) -> bool:
        """Check if a specific tool is registered and available.
        
        Args:
            tool_name: The name of the tool to check.
            
        Returns:
            bool: True if the tool is registered, False otherwise.
        """
        return ToolRegistry.exists(tool_name)
