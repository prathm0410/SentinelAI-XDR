"""
Configuration settings for the SentinelAI XDR backend application.

This module uses pydantic-settings to load environment variables and
provide a strongly typed configuration object.
"""

from typing import Optional
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """
    Application settings loaded from environment variables or .env file.
    """

    PROJECT_NAME: str = "SentinelAI XDR"
    VERSION: str = "0.1.0"
    DEBUG_MODE: bool = False
    HOST: str = "0.0.0.0"
    PORT: int = 8000
    API_PREFIX: str = "/api/v1"
    LOG_LEVEL: str = "INFO"
    # Google ADK / LLM Configurations
    GEMINI_API_KEY: Optional[str] = None
    AI_MODEL: str = "gemini-2.5-flash"
    GOOGLE_CLOUD_PROJECT: Optional[str] = None
    
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=True,
        extra="ignore",
    )


settings = Settings()
