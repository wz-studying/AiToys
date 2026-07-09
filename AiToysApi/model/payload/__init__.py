"""Payload module - Request/Response models"""

from pydantic import BaseModel, Field
from typing import Optional, Any


class BasePayload(BaseModel):
    """Base payload model with common configuration."""
    
    class Config:
        use_enum_values = True
        validate_assignment = True


class LoginRequest(BasePayload):
    """Login request payload."""
    
    username: Optional[str] = Field(None, description="Username or email")
    phone: Optional[str] = Field(None, description="Phone number")
    password: str = Field(..., min_length=6, max_length=128, description="Password")
    device_id: Optional[str] = Field(None, description="Device ID for device login")
    login_type: str = Field("password", description="Login type: password, sms, device")


class RegisterRequest(BasePayload):
    """User registration request payload."""
    
    username: Optional[str] = Field(None, min_length=3, max_length=50)
    phone: Optional[str] = Field(None, pattern=r"^1[3-9]\d{9}$")
    email: Optional[str] = Field(None, pattern=r"^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$")
    
    password: str = Field(..., min_length=6, max_length=128)
    
    nickname: Optional[str] = Field(None, max_length=100)
    user_type: str = Field("device", description="User type: device or parent")
    parent_id: Optional[int] = Field(None, description="Parent ID for device users")
    
    invitation_code: Optional[str] = Field(None, max_length=20)
    
    class Config:
        use_enum_values = True
    
    def validate(self) -> tuple[bool, Optional[str]]:
        """Validate request data."""
        if not self.username and not self.phone and not self.email:
            return False, "At least one of username, phone, or email is required"
        return True, None


class UserProfileResponse(BasePayload):
    """User profile response payload."""
    
    id: int
    username: Optional[str] = None
    email: Optional[str] = None
    phone: Optional[str] = None
    nickname: Optional[str] = None
    avatar_url: Optional[str] = None
    user_type: str
    role: str
    parent_id: Optional[int] = None
    created_at: Optional[str] = None


class TokenResponse(BasePayload):
    """Authentication token response payload."""
    
    access_token: str
    token_type: str = "bearer"
    expires_in: int
    refresh_token: Optional[str] = None
    user: Optional[UserProfileResponse] = None


class PaginationParams(BasePayload):
    """Common pagination parameters."""
    
    page: int = Field(1, ge=1, description="Page number")
    page_size: int = Field(20, ge=1, le=100, description="Items per page")


class ListResponse(BasePayload):
    """Generic list response payload."""
    
    items: list[Any] = Field(default_factory=list)
    total: int = 0
    page: int = 1
    page_size: int = 20
    total_pages: int = 0
    has_next: bool = False
    has_prev: bool = False


class DeviceRegisterRequest(BasePayload):
    """Device registration request payload."""
    
    device_id: str = Field(..., description="Unique device identifier")
    device_name: Optional[str] = Field(None, max_length=100)
    device_model: Optional[str] = Field(None, max_length=100)
    device_type: str = Field("toy")
    firmware_version: Optional[str] = Field(None, max_length=20)


class DeviceResponse(BasePayload):
    """Device response payload."""
    
    id: int
    device_id: str
    user_id: int
    device_name: Optional[str] = None
    device_model: Optional[str] = None
    device_type: str
    firmware_version: Optional[str] = None
    status: str
    last_heartbeat: Optional[str] = None
    created_at: Optional[str] = None
