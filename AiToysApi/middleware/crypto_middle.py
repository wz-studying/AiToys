"""Request encryption/decryption middleware for secure transmission"""

import base64
import json
from typing import Any, Callable, Optional

from fastapi import Request, Response
from starlette.middleware.base import BaseHTTPMiddleware

from utils.crypto import AESCrypto
from utils.logger import get_logger
from manage.config.config_loader import config_loader

logger = get_logger(__name__)


class CryptoMiddleware(BaseHTTPMiddleware):
    """Middleware for request/response encryption using AES."""
    
    ENCRYPTED_PATHS = {
        "/api/v1/secure/data",
        "/api/v1/payment/submit",
    }
    
    DECRYPT_PATHS = {
        "/api/v1/secure/data",
    }
    
    def __init__(self, app: Any, crypto: Optional[AESCrypto] = None):
        super().__init__(app)
        self.crypto = crypto or AESCrypto()
        self.is_enabled = config_loader.app_env != "dev"
    
    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        """Process request with encryption/decryption."""
        path = request.url.path
        
        if path in self.DECRYPT_PATHS and self.is_enabled:
            await self._decrypt_request(request)
        
        response = await call_next(request)
        
        if path in self.ENCRYPTED_PATHS and self.is_enabled:
            response = self._encrypt_response(response)
        
        return response
    
    async def _decrypt_request(self, request: Request) -> None:
        """Decrypt request body."""
        try:
            body = await request.body()
            
            if not body:
                return
            
            encrypted_data = json.loads(body)
            
            if "data" in encrypted_data:
                decrypted = self.crypto.decrypt(encrypted_data["data"])
                request._body = decrypted.encode()
        
        except Exception as e:
            logger.error(f"Request decryption failed: {e}")
            raise
    
    def _encrypt_response(self, response: Response) -> Response:
        """Encrypt response body."""
        try:
            if hasattr(response, "body"):
                original_body = response.body.decode()
                
                try:
                    data = json.loads(original_body)
                    if "data" in data:
                        encrypted = self.crypto.encrypt(json.dumps(data["data"]))
                        data["data"] = encrypted
                        response.body = json.dumps(data).encode()
                except json.JSONDecodeError:
                    encrypted = self.crypto.encrypt(original_body)
                    response.body = json.dumps({"data": encrypted}).encode()
        
        except Exception as e:
            logger.error(f"Response encryption failed: {e}")
        
        return response


def encrypt_data(data: Any, crypto: Optional[AESCrypto] = None) -> str:
    """Encrypt data using AES.
    
    Args:
        data: Data to encrypt (will be JSON serialized)
        crypto: Optional AESCrypto instance
    
    Returns:
        Base64-encoded encrypted string
    """
    crypto = crypto or AESCrypto()
    json_data = json.dumps(data, ensure_ascii=False)
    return crypto.encrypt(json_data)


def decrypt_data(encrypted: str, crypto: Optional[AESCrypto] = None) -> Any:
    """Decrypt AES-encrypted data.
    
    Args:
        encrypted: Base64-encoded encrypted string
        crypto: Optional AESCrypto instance
    
    Returns:
        Decrypted data (auto-parsed from JSON if applicable)
    """
    crypto = crypto or AESCrypto()
    decrypted = crypto.decrypt(encrypted)
    
    try:
        return json.loads(decrypted)
    except json.JSONDecodeError:
        return decrypted


def mask_sensitive_fields(data: dict, fields: list[str]) -> dict:
    """Mask sensitive fields in data for logging/response.
    
    Args:
        data: Data dictionary
        fields: List of field names to mask
    
    Returns:
        Data with specified fields masked
    """
    result = data.copy()
    for field in fields:
        if field in result:
            value = str(result[field])
            if len(value) > 4:
                result[field] = "*" * (len(value) - 4) + value[-4:]
            else:
                result[field] = "****"
    return result
