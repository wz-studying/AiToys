"""Dual-system authentication middleware - Device/Parent identity verification"""

import time
import uuid
from dataclasses import dataclass
from functools import wraps
from typing import Any, Callable, Optional

import jwt
from fastapi import HTTPException, Request, status
from fastapi.security import HTTPBearer

from manage.config.config_loader import config_loader
from utils.logger import get_logger
from utils.response import error_response, ErrorCode

logger = get_logger(__name__)

auth_scheme = HTTPBearer(auto_error=False)


@dataclass
class UserContext:
    """User authentication context."""
    user_id: int
    user_type: str  # 'device' or 'parent'
    device_id: Optional[str] = None
    parent_id: Optional[int] = None
    role: str = "user"
    permissions: list[str] = None
    
    def __post_init__(self):
        if self.permissions is None:
            self.permissions = []
    
    @property
    def is_admin(self) -> bool:
        return self.role == "admin"
    
    @property
    def is_device(self) -> bool:
        return self.user_type == "device"
    
    @property
    def is_parent(self) -> bool:
        return self.user_type == "parent"


class AuthMiddleware:
    """Dual-system authentication middleware supporting device and parent identity."""
    
    def __init__(self):
        self.secret_key = config_loader.get("security.secret_key", "default-secret")
        self.jwt_expiration = config_loader.get("security.jwt_expiration", 86400)
    
    @staticmethod
    def create_token(
        user_id: int,
        user_type: str,
        device_id: Optional[str] = None,
        parent_id: Optional[int] = None,
        role: str = "user",
        extra_claims: Optional[dict] = None,
    ) -> str:
        """Create JWT authentication token.
        
        Args:
            user_id: User ID
            user_type: User type ('device' or 'parent')
            device_id: Device identifier
            parent_id: Parent user ID
            role: User role
            extra_claims: Additional JWT claims
        
        Returns:
            JWT token string
        """
        from datetime import datetime, timedelta
        
        expiration = datetime.utcnow() + timedelta(seconds=config_loader.get("security.jwt_expiration", 86400))
        
        payload = {
            "user_id": user_id,
            "user_type": user_type,
            "device_id": device_id,
            "parent_id": parent_id,
            "role": role,
            "exp": expiration,
            "iat": datetime.utcnow(),
            "jti": str(uuid.uuid4()),
        }
        
        if extra_claims:
            payload.update(extra_claims)
        
        return jwt.encode(payload, config_loader.get("security.secret_key"), algorithm="HS256")
    
    @staticmethod
    def verify_token(token: str) -> Optional[dict[str, Any]]:
        """Verify and decode JWT token.
        
        Args:
            token: JWT token string
        
        Returns:
            Token payload or None if invalid
        """
        try:
            payload = jwt.decode(
                token,
                config_loader.get("security.secret_key"),
                algorithms=["HS256"],
            )
            return payload
        except jwt.ExpiredSignatureError:
            logger.warning("Token expired")
            return None
        except jwt.InvalidTokenError as e:
            logger.warning(f"Invalid token: {e}")
            return None
    
    @staticmethod
    def extract_user_context(token: str) -> Optional[UserContext]:
        """Extract user context from token.
        
        Args:
            token: JWT token string
        
        Returns:
            UserContext object or None
        """
        payload = AuthMiddleware.verify_token(token)
        if not payload:
            return None
        
        return UserContext(
            user_id=payload.get("user_id"),
            user_type=payload.get("user_type", "device"),
            device_id=payload.get("device_id"),
            parent_id=payload.get("parent_id"),
            role=payload.get("role", "user"),
            permissions=payload.get("permissions", []),
        )


_current_user: Optional[UserContext] = None


def get_current_user(request: Request) -> Optional[UserContext]:
    """Get current authenticated user from request state.
    
    Args:
        request: FastAPI request object
    
    Returns:
        UserContext or None
    """
    return getattr(request.state, "user", None)


class AuthMiddleware:
    """Authentication middleware for FastAPI/Starlette."""
    
    EXEMPT_PATHS = {
        "/health",
        "/api/v1/auth/login",
        "/api/v1/auth/register",
        "/docs",
        "/redoc",
        "/openapi.json",
    }
    
    def __init__(self, app: Any = None):
        self.app = app
    
    async def __call__(self, scope: dict) -> Optional[dict]:
        """ASGI middleware callable."""
        if scope["type"] != "http":
            return None
        
        path = scope.get("path", "")
        
        for exempt_path in self.EXEMPT_PATHS:
            if path.startswith(exempt_path):
                return None
        
        headers = dict(scope.get("headers", []))
        auth_header = headers.get(b"authorization", b"").decode()
        
        if not auth_header.startswith("Bearer "):
            return None
        
        token = auth_header[7:]
        user_context = AuthMiddleware.extract_user_context(token)
        
        if user_context:
            scope["state"] = scope.get("state", {})
            scope["state"]["user"] = user_context
        
        return None


def login_required(func: Callable) -> Callable:
    """Decorator to require authentication for endpoints."""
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
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Request object required",
            )
        
        user = get_current_user(request)
        if not user:
            raise HTTPException(
                status_code=status.HTTP_401_UNAUTHORIZED,
                detail="Authentication required",
            )
        
        return await func(*args, **kwargs)
    
    return wrapper


def admin_required(func: Callable) -> Callable:
    """Decorator to require admin role for endpoints."""
    @wraps(func)
    @login_required
    async def wrapper(*args, **kwargs):
        request = kwargs.get("request")
        if not request:
            for arg in args:
                if isinstance(arg, Request):
                    request = arg
                    break
        
        user = get_current_user(request)
        
        if not user or not user.is_admin:
            raise HTTPException(
                status_code=status.HTTP_403_FORBIDDEN,
                detail="Admin access required",
            )
        
        return await func(*args, **kwargs)
    
    return wrapper


def require_user_type(user_type: str) -> Callable:
    """Decorator factory to require specific user type.
    
    Args:
        user_type: Required user type ('device' or 'parent')
    """
    def decorator(func: Callable) -> Callable:
        @wraps(func)
        @login_required
        async def wrapper(*args, **kwargs):
            request = kwargs.get("request")
            if not request:
                for arg in args:
                    if isinstance(arg, Request):
                        request = arg
                        break
            
            user = get_current_user(request)
            
            if not user or user.user_type != user_type:
                raise HTTPException(
                    status_code=status.HTTP_403_FORBIDDEN,
                    detail=f"{user_type.capitalize()} access required",
                )
            
            return await func(*args, **kwargs)
        
        return wrapper
    return decorator
