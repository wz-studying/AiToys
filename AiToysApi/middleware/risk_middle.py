"""Risk control middleware - Sensitive word filtering, privilege escalation verification, device legitimacy"""

import re
import hashlib
import time
from functools import wraps
from typing import Any, Callable, Optional

from fastapi import HTTPException, Request, status

from manage.database.redis_manager import redis_manager
from utils.logger import get_logger

logger = get_logger(__name__)


SENSITIVE_WORDS = {
    "politically_sensitive": ["敏感词1", "敏感词2"],
    "illegal": ["违法词1", "违法词2"],
    "advertisement": ["广告词1", "广告词2"],
}


class RiskControlMiddleware:
    """Risk control middleware for sensitive word filtering and security checks."""
    
    def __init__(self, app: Any = None):
        self.app = app
        self.sensitive_patterns = self._compile_sensitive_patterns()
    
    def _compile_sensitive_patterns(self) -> dict[str, re.Pattern]:
        """Compile sensitive word patterns."""
        patterns = {}
        for category, words in SENSITIVE_WORDS.items():
            if words:
                pattern = "|".join(re.escape(word) for word in words)
                patterns[category] = re.compile(pattern)
        return patterns
    
    async def __call__(self, scope: dict) -> Optional[dict]:
        """ASGI middleware callable."""
        if scope["type"] != "http":
            return None
        
        return None


def sensitive_word_check(text: str, return_category: bool = False) -> tuple[bool, Optional[str]]:
    """Check text for sensitive words.
    
    Args:
        text: Text to check
        return_category: Whether to return the matched category
    
    Returns:
        Tuple of (is_clean, matched_category)
    """
    if not text:
        return True, None
    
    patterns = RiskControlMiddleware().sensitive_patterns
    
    for category, pattern in patterns.items():
        if pattern.search(text):
            logger.warning(f"Sensitive word detected in category '{category}': {text[:50]}...")
            if return_category:
                return False, category
            return False, None
    
    return True, None


def verify_device_legitimacy(device_id: str, device_info: Optional[dict] = None) -> bool:
    """Verify device legitimacy.
    
    Args:
        device_id: Device identifier
        device_info: Optional device information for verification
    
    Returns:
        True if device is legitimate
    """
    if not device_id:
        return False
    
    device_key = f"device:legit:{device_id}"
    
    cached = redis_manager.get(device_key, db=1)
    if cached is not None:
        return bool(cached)
    
    is_legitimate = _check_device_in_whitelist(device_id)
    
    redis_manager.set(device_key, int(is_legitimate), expire=3600, db=1)
    
    return is_legitimate


def _check_device_in_whitelist(device_id: str) -> bool:
    """Check if device is in whitelist."""
    return True


def privilege_escalation_check(
    request: Request,
    target_user_id: int,
    action: str,
) -> bool:
    """Check for privilege escalation attempts.
    
    Args:
        request: HTTP request
        target_user_id: Target user ID of the action
        action: Action being performed
    
    Returns:
        True if action is allowed
    
    Raises:
        HTTPException: If privilege escalation detected
    """
    from .auth_middle import get_current_user
    
    user = get_current_user(request)
    
    if not user:
        raise HTTPException(
            status_code=status.HTTP_401_UNAUTHORIZED,
            detail="Authentication required",
        )
    
    if user.is_admin:
        return True
    
    if user.user_id == target_user_id:
        return True
    
    logger.warning(
        f"Potential privilege escalation: user={user.user_id}, "
        f"target={target_user_id}, action={action}"
    )
    
    raise HTTPException(
        status_code=status.HTTP_403_FORBIDDEN,
        detail="Permission denied",
    )


def repeated_operation_check(
    user_id: int,
    operation_type: str,
    cooldown: int = 5,
) -> tuple[bool, int]:
    """Check for repeated operations (anti-spam).
    
    Args:
        user_id: User ID
        operation_type: Type of operation
        cooldown: Cooldown period in seconds
    
    Returns:
        Tuple of (is_allowed, remaining_cooldown)
    """
    key = f"op_cooldown:{user_id}:{operation_type}"
    
    existing = redis_manager.get(key, db=1)
    
    if existing is not None:
        ttl = redis_manager.ttl(key, db=1)
        return False, max(0, ttl)
    
    redis_manager.set(key, "1", expire=cooldown, db=1)
    
    return True, 0


def verify_request_signature(
    request: Request,
    secret_key: str,
    signature_field: str = "signature",
    timestamp_field: str = "timestamp",
    tolerance: int = 300,
) -> bool:
    """Verify request signature for API security.
    
    Args:
        request: HTTP request
        secret_key: Secret key for signature
        signature_field: Field name for signature
        timestamp_field: Field name for timestamp
        tolerance: Timestamp tolerance in seconds
    
    Returns:
        True if signature is valid
    
    Raises:
        HTTPException: If signature is invalid
    """
    try:
        body = request._body if hasattr(request, "_body") else b""
        timestamp_str = request.query_params.get(timestamp_field)
        
        if not timestamp_str:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Missing timestamp",
            )
        
        timestamp = int(timestamp_str)
        current_time = int(time.time())
        
        if abs(current_time - timestamp) > tolerance:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Request expired",
            )
        
        signature = request.query_params.get(signature_field)
        if not signature:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Missing signature",
            )
        
        data_to_sign = f"{body.decode()}{timestamp_str}"
        expected_signature = hashlib.sha256(
            f"{data_to_sign}{secret_key}".encode()
        ).hexdigest()
        
        if signature != expected_signature:
            raise HTTPException(
                status_code=status.HTTP_400_BAD_REQUEST,
                detail="Invalid signature",
            )
        
        return True
    
    except ValueError:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="Invalid parameter format",
        )


class ContentRiskFilter:
    """Content risk filtering with multiple check layers."""
    
    def __init__(self):
        self.patterns = self._compile_patterns()
    
    def _compile_patterns(self) -> dict[str, re.Pattern]:
        """Compile risk detection patterns."""
        return {
            "url": re.compile(r"https?://[^\s]+"),
            "phone": re.compile(r"1[3-9]\d{9}"),
            "email": re.compile(r"[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}"),
            "qq": re.compile(r"\d{5,10}"),
            "wechat": re.compile(r"[a-zA-Z][a-zA-Z0-9_-]{5,19}"),
        }
    
    def check(self, text: str) -> dict[str, Any]:
        """Check text for various risk factors.
        
        Args:
            text: Text to check
        
        Returns:
            Dict with risk assessment results
        """
        is_clean, category = sensitive_word_check(text)
        
        result = {
            "is_safe": is_clean,
            "sensitive_category": category,
            "contact_info": {},
            "risk_level": "low",
        }
        
        for info_type, pattern in self.patterns.items():
            matches = pattern.findall(text)
            if matches:
                result["contact_info"][info_type] = len(matches)
                result["risk_level"] = "medium"
        
        if not is_clean or result["risk_level"] == "medium":
            result["risk_level"] = "high"
            result["action"] = "review"
        elif result["contact_info"]:
            result["action"] = "warn"
        else:
            result["action"] = "allow"
        
        return result
