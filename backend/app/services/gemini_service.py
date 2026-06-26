"""
Reusable service for interacting securely and reliably with the Google Gemini API.
"""

import asyncio
import time
from typing import Type, TypeVar

import google.generativeai as genai
from loguru import logger
from pydantic import BaseModel, ValidationError

from backend.app.core.config import settings

T = TypeVar("T", bound=BaseModel)


class GeminiService:
    """
    Centralized service for orchestrating LLM interactions.
    Handles configuration, backoff retries, timeouts, and strict JSON validation.
    """

    @classmethod
    def initialize(cls) -> None:
        """Configures the generative AI client using global settings."""
        if not settings.GEMINI_API_KEY:
            logger.warning("GEMINI_API_KEY is missing. GeminiService cannot operate.")
            return

        genai.configure(api_key=settings.GEMINI_API_KEY)
        logger.info(f"GeminiService initialized with target model: {settings.AI_MODEL}")

    @classmethod
    async def analyze(cls, prompt: str, schema: Type[T], temperature: float = 0.2) -> T:
        """
        Sends a prompt to Gemini and rigorously validates the output against a Pydantic schema.

        Args:
            prompt (str): The strictly formatted prompt string.
            schema (Type[T]): The Pydantic model class to validate the JSON against.
            temperature (float): The generation creativity (0.0 to 1.0).

        Returns:
            T: A fully validated instance of the requested Pydantic schema.

        Raises:
            Exception: If all retries are exhausted or a terminal error occurs.
        """
        model = genai.GenerativeModel(settings.AI_MODEL)
        max_retries = 3
        base_delay = 2.0

        for attempt in range(1, max_retries + 1):
            start_time = time.time()
            try:
                # 1. Execute with hard 30s timeout
                generation_task = model.generate_content_async(
                    prompt,
                    generation_config=genai.types.GenerationConfig(temperature=temperature)
                )
                response = await asyncio.wait_for(generation_task, timeout=30.0)

                # 2. Clean markdown
                raw_text = response.text.strip()
                if raw_text.startswith("```json"):
                    raw_text = raw_text[7:-3].strip()
                elif raw_text.startswith("```"):
                    raw_text = raw_text[3:-3].strip()

                # 3. Validate JSON via Pydantic
                validated_data = schema.model_validate_json(raw_text)

                exec_time = time.time() - start_time
                logger.info(
                    f"Gemini Success | Model: {settings.AI_MODEL} | Time: {exec_time:.2f}s | "
                    f"Prompt Length: {len(prompt)} | Retry: {attempt}/{max_retries}"
                )
                return validated_data

            except asyncio.TimeoutError:
                logger.warning(f"Gemini API timeout on attempt {attempt}/{max_retries}")
                if attempt == max_retries:
                    raise Exception("Gemini API timed out after 3 attempts.")

            except ValidationError as ve:
                logger.error(f"Gemini Schema Validation Failed on attempt {attempt}/{max_retries}: {ve}")
                if attempt == max_retries:
                    raise Exception(f"Gemini failed to return valid JSON schema: {ve}")

            except Exception as e:
                logger.error(f"Gemini API Error on attempt {attempt}/{max_retries}: {e}")
                if attempt == max_retries:
                    raise Exception(f"Gemini API critical failure: {e}")

            # Exponential backoff: 2s, 4s, 8s
            await asyncio.sleep(base_delay ** attempt)
