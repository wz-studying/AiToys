"""Tiered rate limiting middleware - Anti-brush and cost control"""

import time
from functools import wraps
from typing import Any, Callable, Optional

from fastapi import HTTPException, Request, status

from manage.config.config_loader import config_loader
from manage.database.redis_manager import redis_manager
from utils.logger import get_logger
from utils.response import ErrorCode

logger = get_logger(__name__)


class RateLimitMiddleware:
    """Tiered rate limiting middleware with different limits per user level."""
    
    def __init__(self, app: Any = None):
        self.app = app
        self.rate_config = config_loader.rate_limit_config
        self.default_limit = self.rate_config.get("default", 100)
        self.authenticated_limit = self.rate_config.get("authenticated", 1000)
        self.admin_limit = self.rate_config.get("admin", 10000)
    
    def _get_rate_limit(self, user) -> tuple[int, int]:
        """Get rate limit based on user type.
        
        Args:
            user: UserContext object
        
        Returns:
            Tuple of (requests_per_minute, window_seconds)
        """
        if user and hasattr(user, "is_admin") and user.is_admin:
            return self.admin_limit, 60
        elif user and hasattr(user, "user_id"):
            return self.authenticated_limit, 60
        else:
            return self.default_limit, 60
    
    def _check_rate_limit(
        self,
        key: str,
        limit: int,
        window: int = 60,
    ) -> tuple[bool, int]:
        """Check if request is within rate limit.
        
        Args:
            key: Rate limit key (usually user_id or IP)
            limit: Maximum requests allowed
            window: Time window in seconds
        
        Returns:
            Tuple of (allowed, remaining_requests)
        """
        redis_key = f"rate_limit:{key}"
        
        current = redis_manager.get_client().get(redis_key)
        
        if current is None:
            redis_manager.get_client().setex(redis_key, window, 1)
            return True, limit - 1
        
        current_count = int(current)
        
        if current_count >= limit:
            ttl = redis_manager.get_client().ttl(redis_key)
            return False, 0
        
        redis_manager.get_client().incr(redis_key)
        
        return True, limit - current_count - 1
    
    async def __call__(self, scope: dict) -> Optional[dict]:
        """ASGI middleware callable."""
        if scope["type"] != "http":
            return None
        
        path = scope.get("path", "")
        
        if path.startswith(("/health", "/docs", "/redoc", "/openapi")):
            return None
        
        headers = dict(scope.get("headers", []))
        client_ip = headers.get(b"x-forwarded-for", headers.get(b"host", b"unknown")).decode().split(",")[0].strip()
        
        from .auth_middle import get_current_user
        user = scope.get("state", {}).get("user")
        
        rate_limit, window = self._get_rate_limit(user)
        
        if user and hasattr(user, "user_id"):
            limit_key = f"user:{user.user_id}"
        else:
            limit_key = f"ip:{client_ip}"
        
        allowed, remaining = self._check_rate_limit(limit_key, rate_limit, window)
        
        if not allowed:
            logger.warning(f"Rate limit exceeded for {limit_key}")
            raise HTTPException(
                status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                detail="Rate limit exceeded",
                headers={"Retry-After": str(window)},
            )
        
        return None


def rate_limit(
    requests: int = 100,
    window: int = 60,
    key_func: Optional[Callable[[Request], str]] = None,
) -> Callable:
    """Decorator for endpoint-specific rate limiting.
    
    Args:
        requests: Maximum requests allowed
        window: Time window in seconds
        key_func: Function to extract rate limit key from request
    
    Usage:
        @router.post("/api/endpoint")
        @rate_limit(requests=10, window=60)
        async def endpoint():
            ...
    """
    def decorator(func: Callable) -> Callable:
        @wraps(func)
        async def wrapper(*args, **kwargs):
            request = kwargs.get("request")
            if not request:
                for arg in args:
                    if isinstance(arg, Request):
                        request = arg
                        break
            
            if not request:
                raise HTTPException(
                    status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
                    detail="Request object required",
                )
            
            if key_func:
                limit_key = key_func(request)
            else:
                from .auth_middle import get_current_user
                user = get_current_user(request)
                
                if user and hasattr(user, "user_id"):
                    limit_key = f"endpoint:{user.user_id}:{request.url.path}"
                else:
                    client_ip = request.client.host if request.client else "unknown"
                    limit_key = f"endpoint:ip:{client_ip}:{request.url.path}"
            
            redis_key = f"endpoint_rate:{limit_key}"
            redis_client = redis_manager.get_client()
            
            current = redis_client.get(redis_key)
            
            if current is None:
                redis_client.setex(redis_key, window, 1)
            else:
                current_count = int(current)
                if current_count >= requests:
                    raise HTTPException(
                        status_code=status.HTTP_429_TOO_MANY_REQUESTS,
                        detail=f"Rate limit exceeded. Try again in {redis_client.ttl(redis_key)} seconds.",
                    )
                redis_client.incr(redis_key)
            
            return await func(*args, **kwargs)
        
        return wrapper
    return decorator


class SlidingWindowRateLimiter:
    """Sliding window rate limiter for more precise rate limiting."""
    
    def __init__(self, limit: int, window: int):
        """Initialize sliding window limiter.
        
        Args:
            limit: Maximum requests allowed
            window: Time window in seconds
        """
        self.limit = limit
        self.window = window
    
    def is_allowed(self, key: str) -> bool:
        """Check if request is allowed under sliding window.
        
        Args:
            key: Rate limit key
        
        Returns:
            True if allowed, False if limit exceeded
        """
        import time
        
        redis_client = redis_manager.get_client()
        redis_key = f"sliding:{key}"
        now = time.time()
        window_start = now - self.window
        
        pipe = redis_client.pipeline()
        pipe.zremrangebyscore(redis_key, 0, window_start)
        pipe.zcard(redis_key)
        pipe.zadd(redis_key, {str(now): now})
        pipe.expire(redis_key, self.window)
        results = pipe.execute()
        
        current_count = results[1]
        
        if current_count >= self.limit:
            redis_client.zrem(redis_key, str(now))
            return False
        
        return True
