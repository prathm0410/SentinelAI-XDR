"""
Registry for tracking and managing available specialized agents.
"""

from typing import Dict, List, Type

from backend.app.agents.base import BaseAgent
from backend.app.agents.exceptions import InitializationException


class AgentRegistry:
    """
    Singleton registry tracking all implementations of BaseAgent.
    Allows for dynamic discovery and instantiation of agents at runtime.
    """

    _registry: Dict[str, Type[BaseAgent]] = {}

    @classmethod
    def register(cls, agent_class: Type[BaseAgent]) -> None:
        """
        Registers an agent class into the system.

        Args:
            agent_class (Type[BaseAgent]): The agent class to register.

        Raises:
            InitializationException: If an agent with the same name already exists.
        """
        # Read the 'name' attribute from the class securely
        name = getattr(agent_class, "name", agent_class.__name__)
        
        if name in cls._registry:
            raise InitializationException(f"Agent '{name}' is already registered.")
            
        cls._registry[name] = agent_class

    @classmethod
    def unregister(cls, name: str) -> None:
        """
        Removes an agent class from the registry.

        Args:
            name (str): The string identifier of the agent.
        """
        if name in cls._registry:
            del cls._registry[name]

    @classmethod
    def get(cls, name: str) -> Type[BaseAgent]:
        """
        Retrieves an agent class by its name.

        Args:
            name (str): The string identifier of the agent.

        Returns:
            Type[BaseAgent]: The requested agent class.

        Raises:
            InitializationException: If the agent is not found.
        """
        if name not in cls._registry:
            raise InitializationException(f"Agent '{name}' not found in registry.")
            
        return cls._registry[name]

    @classmethod
    def list_agents(cls) -> List[str]:
        """
        Returns a list of all currently registered agent names.

        Returns:
            List[str]: Available agents.
        """
        return list(cls._registry.keys())
