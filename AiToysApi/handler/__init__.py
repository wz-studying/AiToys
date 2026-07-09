"""Handler module - API route handlers"""

from .auth_handler import router as auth_router
from .user_handler import router as user_router
from .device_handler import router as device_router

__all__ = ["auth_router", "user_router", "device_router"]
