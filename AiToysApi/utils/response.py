"""Global unified response body and error code encapsulation"""

from dataclasses import dataclass, field
from enum import Enum
from typing import Any, Optional

from .logger import get_logger

logger = get_logger(__name__)


class ErrorCode(Enum):
    """Standard error codes for API responses."""
    
    SUCCESS = (0, "Success")
    
    PARAM_ERROR = (1001, "Parameter error")
    PARAM_MISSING = (1002, "Required parameter missing")
    PARAM_INVALID = (1003, "Invalid parameter format")
    
    AUTH_ERROR = (2001, "Authentication failed")
    AUTH_EXPIRED = (2002, "Authentication expired")
    AUTH_INVALID = (2003, "Invalid authentication token")
    PERMISSION_DENIED = (2004, "Permission denied")
    
    RESOURCE_NOT_FOUND = (3001, "Resource not found")
    RESOURCE_EXISTS = (3002, "Resource already exists")
    
    RATE_LIMIT_EXCEEDED = (4001, "Rate limit exceeded")
    ACCESS_DENIED = (4002, "Access denied")
    
    INTERNAL_ERROR = (5001, "Internal server error")
    SERVICE_UNAVAILABLE = (5002, "Service unavailable")
    SERVICE_TIMEOUT = (5003, "Service timeout")
    
    BUSINESS_ERROR = (9001, "Business logic error")
    
    def __init__(self, code: int, message: str):
        self.code = code
        self.message = message


@dataclass
class APIResponse:
    """Standard API response structure."""
    
    code: int = 0
    message: str = "Success"
    data: Any = None
    request_id: Optional[str] = None
    timestamp: str = field(default_factory=lambda: datetime.now().isoformat())
    
    def to_dict(self) -> dict[str, Any]:
        """Convert response to dictionary."""
        result = {
            "code": self.code,
            "message": self.message,
            "timestamp": self.timestamp,
        }
        
        if self.data is not None:
            result["data"] = self.data
        
        if self.request_id:
            result["request_id"] = self.request_id
        
        return result


def success_response(
    data: Any = None,
    message: str = "Success",
    request_id: Optional[str] = None,
) -> dict[str, Any]:
    """Create a successful API response.
    
    Args:
        data: Response data
        message: Success message
        request_id: Request tracking ID
    
    Returns:
        Standard API response dictionary
    """
    response = APIResponse(
        code=ErrorCode.SUCCESS.code,
        message=message,
        data=data,
        request_id=request_id,
    )
    return response.to_dict()


def error_response(
    error_code: ErrorCode,
    message: Optional[str] = None,
    data: Any = None,
    request_id: Optional[str] = None,
) -> dict[str, Any]:
    """Create an error API response.
    
    Args:
        error_code: Error code enum
        message: Custom error message (overrides default)
        data: Additional error data
        request_id: Request tracking ID
    
    Returns:
        Standard API error response dictionary
    """
    response = APIResponse(
        code=error_code.code,
        message=message or error_code.message,
        data=data,
        request_id=request_id,
    )
    
    if error_code.code >= 5000:
        logger.error(f"Server error: {error_code.message}", extra={"error_code": error_code.code})
    
    return response.to_dict()


from datetime import datetime
