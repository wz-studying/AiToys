"""LLM (Large Language Model) privacy stripping and common calling utilities"""

import json
from typing import Any, Optional
from abc import ABC, abstractmethod

import httpx

from .logger import get_logger
from .crypto import mask_phone, mask_email, mask_id_card, mask_name

logger = get_logger(__name__)


class LLMClient(ABC):
    """Abstract base class for LLM API clients."""
    
    @abstractmethod
    async def chat(
        self,
        messages: list[dict[str, str]],
        model: Optional[str] = None,
        temperature: float = 0.7,
        max_tokens: Optional[int] = None,
        **kwargs,
    ) -> str:
        """Send chat completion request.
        
        Args:
            messages: List of message dicts with 'role' and 'content'
            model: Model name
            temperature: Sampling temperature
            max_tokens: Maximum tokens to generate
            **kwargs: Additional model-specific parameters
        
        Returns:
            Generated text response
        """
        pass
    
    @abstractmethod
    async def embeddings(self, texts: list[str], model: Optional[str] = None) -> list[list[float]]:
        """Get text embeddings.
        
        Args:
            texts: List of texts to embed
            model: Model name
        
        Returns:
            List of embedding vectors
        """
        pass


class PrivacySanitizer:
    """Privacy data sanitizer for LLM prompts."""
    
    PHONE_PATTERN = r"1[3-9]\d{9}"
    EMAIL_PATTERN = r"[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}"
    ID_CARD_PATTERN = r"\d{17}[\dXx]"
    
    def __init__(self):
        self._compiled_patterns: dict[str, Any] = {}
        self._compile_patterns()
    
    def _compile_patterns(self) -> None:
        """Pre-compile regex patterns for efficiency."""
        import re
        self._compiled_patterns["phone"] = re.compile(self.PHONE_PATTERN)
        self._compiled_patterns["email"] = re.compile(self.EMAIL_PATTERN)
        self._compiled_patterns["id_card"] = re.compile(self.ID_CARD_PATTERN)
    
    def sanitize_text(self, text: str) -> tuple[str, list[dict[str, Any]]]:
        """Remove privacy information from text.
        
        Args:
            text: Input text
        
        Returns:
            Tuple of (sanitized_text, list_of_removed_items)
        """
        import re
        
        removed_items: list[dict[str, Any]] = []
        
        sanitized = text
        
        def replace_phone(match: re.Match) -> str:
            original = match.group(0)
            removed_items.append({"type": "phone", "value": original})
            return "[PHONE]"
        
        def replace_email(match: re.Match) -> str:
            original = match.group(0)
            removed_items.append({"type": "email", "value": original})
            return "[EMAIL]"
        
        def replace_id(match: re.Match) -> str:
            original = match.group(0)
            removed_items.append({"type": "id_card", "value": mask_id_card(original)})
            return "[ID_CARD]"
        
        sanitized = self._compiled_patterns["phone"].sub(replace_phone, sanitized)
        sanitized = self._compiled_patterns["email"].sub(replace_email, sanitized)
        sanitized = self._compiled_patterns["id_card"].sub(replace_id, sanitized)
        
        return sanitized, removed_items
    
    def restore_text(self, text: str, removed_items: list[dict[str, Any]]) -> str:
        """Restore privacy information to sanitized text.
        
        Args:
            text: Sanitized text
            removed_items: List of removed items from sanitization
        
        Returns:
            Text with privacy information restored
        """
        result = text
        
        for item in reversed(removed_items):
            placeholder = f"[{item['type'].upper()}]"
            if placeholder in result:
                result = result.replace(placeholder, item["value"], 1)
        
        return result


class OpenAICompatibleClient(LLMClient):
    """OpenAI-compatible LLM API client."""
    
    def __init__(
        self,
        base_url: str,
        api_key: str,
        default_model: str = "gpt-3.5-turbo",
        timeout: float = 60.0,
    ):
        """Initialize OpenAI-compatible client.
        
        Args:
            base_url: API base URL
            api_key: API key
            default_model: Default model name
            timeout: Request timeout in seconds
        """
        self.base_url = base_url.rstrip("/")
        self.api_key = api_key
        self.default_model = default_model
        self.timeout = timeout
        self._client: Optional[httpx.AsyncClient] = None
    
    async def _get_client(self) -> httpx.AsyncClient:
        """Get or create async HTTP client."""
        if self._client is None:
            self._client = httpx.AsyncClient(
                base_url=self.base_url,
                headers={
                    "Authorization": f"Bearer {self.api_key}",
                    "Content-Type": "application/json",
                },
                timeout=self.timeout,
            )
        return self._client
    
    async def chat(
        self,
        messages: list[dict[str, str]],
        model: Optional[str] = None,
        temperature: float = 0.7,
        max_tokens: Optional[int] = None,
        **kwargs,
    ) -> str:
        """Send chat completion request."""
        client = await self._get_client()
        
        payload: dict[str, Any] = {
            "model": model or self.default_model,
            "messages": messages,
            "temperature": temperature,
        }
        
        if max_tokens:
            payload["max_tokens"] = max_tokens
        
        payload.update(kwargs)
        
        try:
            response = await client.post("/v1/chat/completions", json=payload)
            response.raise_for_status()
            
            result = response.json()
            return result["choices"][0]["message"]["content"]
        
        except httpx.HTTPStatusError as e:
            logger.error(f"LLM API error: {e.response.status_code} - {e.response.text}")
            raise
        except (KeyError, IndexError) as e:
            logger.error(f"Invalid LLM response format: {e}")
            raise
    
    async def embeddings(self, texts: list[str], model: Optional[str] = None) -> list[list[float]]:
        """Get text embeddings."""
        client = await self._get_client()
        
        payload = {
            "model": model or "text-embedding-ada-002",
            "input": texts,
        }
        
        response = await client.post("/v1/embeddings", json=payload)
        response.raise_for_status()
        
        result = response.json()
        return [item["embedding"] for item in result["data"]]
    
    async def close(self) -> None:
        """Close the HTTP client."""
        if self._client:
            await self._client.aclose()
            self._client = None


def privacy_sanitize(data: Any) -> Any:
    """Recursively sanitize privacy data in nested structures.
    
    Args:
        data: Data to sanitize (dict, list, or string)
    
    Returns:
        Sanitized data with privacy information masked
    """
    sanitizer = PrivacySanitizer()
    
    if isinstance(data, str):
        sanitized, _ = sanitizer.sanitize_text(data)
        return sanitized
    
    if isinstance(data, dict):
        result = {}
        for key, value in data.items():
            lower_key = key.lower()
            
            if any(k in lower_key for k in ["phone", "tel", "mobile"]):
                result[key] = mask_phone(str(value)) if value else value
            elif any(k in lower_key for k in ["email", "mail"]):
                result[key] = mask_email(str(value)) if value else value
            elif any(k in lower_key for k in ["id_card", "idcard", "identity"]):
                result[key] = mask_id_card(str(value)) if value else value
            elif any(k in lower_key for k in ["name", "username", "nickname"]):
                result[key] = mask_name(str(value)) if value else value
            elif any(k in lower_key for k in ["password", "secret", "token"]):
                result[key] = "***" if value else value
            else:
                result[key] = privacy_sanitize(value)
        
        return result
    
    if isinstance(data, list):
        return [privacy_sanitize(item) for item in data]
    
    return data
