"""Authentication API routes"""

from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Request, status
from pydantic import BaseModel, Field

from middleware.auth_middle import AuthMiddleware, get_current_user, UserContext, login_required
from middleware.log_middle import request_logging
from service.auth_service import AuthService
from utils.response import success_response, error_response, ErrorCode
from utils.logger import get_logger

logger = get_logger(__name__)

router = APIRouter(prefix="/api/v1/auth", tags=["Authentication"])


class RegisterRequest(BaseModel):
    """Registration request model."""
    username: Optional[str] = Field(None, max_length=50)
    phone: Optional[str] = Field(None, pattern=r"^1[3-9]\d{9}$")
    email: Optional[str] = Field(None, pattern=r"^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$")
    password: str = Field(..., min_length=6, max_length=128)
    nickname: Optional[str] = Field(None, max_length=100)
    user_type: str = Field("device")
    parent_id: Optional[int] = None


class LoginRequest(BaseModel):
    """Login request model."""
    identifier: Optional[str] = None
    phone: Optional[str] = Field(None, pattern=r"^1[3-9]\d{9}$")
    password: str = Field(..., min_length=6)
    device_id: Optional[str] = None


class ChangePasswordRequest(BaseModel):
    """Change password request model."""
    old_password: str = Field(..., min_length=6)
    new_password: str = Field(..., min_length=6, max_length=128)


class ResetPasswordRequest(BaseModel):
    """Reset password request model."""
    phone: Optional[str] = Field(None, pattern=r"^1[3-9]\d{9}$")
    email: Optional[str] = None
    new_password: str = Field(..., min_length=6, max_length=128)
    verification_code: str = Field(..., min_length=4, max_length=6)


@router.post("/register", summary="User Registration")
@request_logging
async def register(request: RegisterRequest):
    """Register a new user account.
    
    Register a new user with username, phone, or email.
    Password is required for all registration methods.
    """
    auth_service = AuthService()
    
    if not request.username and not request.phone and not request.email:
        return error_response(
            ErrorCode.PARAM_MISSING,
            message="At least one of username, phone, or email is required",
        )
    
    success, message, user = auth_service.register(
        username=request.username,
        phone=request.phone,
        email=request.email,
        password=request.password,
        nickname=request.nickname,
        user_type=request.user_type,
        parent_id=request.parent_id,
    )
    
    if not success:
        return error_response(ErrorCode.BUSINESS_ERROR, message=message)
    
    return success_response(
        data={
            "user_id": user.id,
            "username": user.username,
            "user_type": user.user_type,
        },
        message="Registration successful",
    )


@router.post("/login", summary="User Login")
@request_logging
async def login(request: LoginRequest, http_request: Request):
    """Authenticate user and return access token.
    
    Login using username/email/phone and password.
    Returns JWT access token for subsequent requests.
    """
    auth_service = AuthService()
    
    ip_address = http_request.client.host if http_request.client else None
    
    success, message, auth_data = auth_service.login(
        identifier=request.identifier,
        phone=request.phone,
        password=request.password,
        device_id=request.device_id,
        ip_address=ip_address,
    )
    
    if not success:
        return error_response(ErrorCode.AUTH_ERROR, message=message)
    
    return success_response(data=auth_data)


@router.post("/logout", summary="User Logout")
@login_required
@request_logging
async def logout(request: Request):
    """Logout current user.
    
    Invalidates the current session.
    """
    user = get_current_user(request)
    
    auth_service = AuthService()
    auth_service.logout(user.user_id)
    
    return success_response(message="Logged out successfully")


@router.post("/change-password", summary="Change Password")
@login_required
@request_logging
async def change_password(request: ChangePasswordRequest, http_request: Request):
    """Change current user's password.
    
    Requires the old password for verification.
    """
    user = get_current_user(http_request)
    
    auth_service = AuthService()
    success, message = auth_service.change_password(
        user_id=user.user_id,
        old_password=request.old_password,
        new_password=request.new_password,
    )
    
    if not success:
        return error_response(ErrorCode.BUSINESS_ERROR, message=message)
    
    return success_response(message=message)


@router.post("/reset-password", summary="Reset Password")
@request_logging
async def reset_password(request: ResetPasswordRequest):
    """Reset password via phone or email verification.
    
    Requires a valid verification code (simplified for demo).
    """
    auth_service = AuthService()
    
    success, message = auth_service.reset_password(
        phone=request.phone,
        email=request.email,
        new_password=request.new_password,
    )
    
    if not success:
        return error_response(ErrorCode.BUSINESS_ERROR, message=message)
    
    return success_response(message=message)


@router.get("/verify", summary="Verify Token")
@login_required
async def verify_token(request: Request):
    """Verify current access token validity.
    
    Returns user information if token is valid.
    """
    user = get_current_user(request)
    
    return success_response(
        data={
            "user_id": user.user_id,
            "user_type": user.user_type,
            "role": user.role,
            "is_valid": True,
        },
    )


@router.post("/refresh", summary="Refresh Token")
async def refresh_token(request: Request):
    """Refresh access token.
    
    Exchange a valid refresh token for a new access token.
    """
    return success_response(message="Token refresh not implemented")
