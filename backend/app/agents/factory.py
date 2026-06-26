"""
Factory responsible for safely instantiating agents via Dependency Injection.
"""

from typing import Any, Dict

from backend.app.agents.base import BaseAgent
from backend.app.agents.exceptions import InitializationException
from backend.app.agents.registry import AgentRegistry


class AgentFactory:
    """
    Factory pattern for instantiating registered agents with proper dependencies.
    """

    @staticmethod
    def create(agent_name: str, dependencies: Dict[str, Any] = None) -> BaseAgent:
        """
        Instantiates a registered agent and injects required runtime dependencies.

        Args:
            agent_name (str): The unique name of the agent to create.
            dependencies (Dict[str, Any], optional): Services or configurations to inject.

        Returns:
            BaseAgent: The fully instantiated and ready agent.

        Raises:
            InitializationException: If the agent fails to initialize or is missing.
        """
        dependencies = dependencies or {}
        
        agent_class = AgentRegistry.get(agent_name)
        
        try:
            # Instantiate the agent. In a complex DI setup, dependencies would
            # be passed to the constructor. Here we handle the simplest case.
            agent_instance = agent_class()
            
            # Optionally attach injected services to the instance metadata or attributes
            for key, val in dependencies.items():
                setattr(agent_instance, key, val)
                
            return agent_instance
            
        except Exception as e:
            raise InitializationException(f"Failed to instantiate agent '{agent_name}': {str(e)}")
