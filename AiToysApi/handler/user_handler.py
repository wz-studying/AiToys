"""User API routes"""

from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Request, status
from pydantic import BaseModel, Field

from middleware.auth_middle import get_current_user, UserContext, login_required
from middleware.log_middle import request_logging
from service.user_service import UserService
from utils.response import success_response, error_response, ErrorCode
from utils.page_util import paginated_response
from utils.logger import get_logger

logger = get_logger(__name__)

router = APIRouter(prefix="/api/v1/users", tags=["Users"])


class UpdateProfileRequest(BaseModel):
    """Update profile request model."""
    nickname: Optional[str] = Field(None, max_length=100)
    avatar_url: Optional[str] = Field(None, max_length=500)


@router.get("/me", summary="Get Current User Profile")
@login_required
@request_logging
async def get_my_profile(request: Request):
    """Get current authenticated user's profile.
    
    Returns the profile information of the currently logged-in user.
    """
    user = get_current_user(request)
    
    user_service = UserService()
    success, message, profile = user_service.get_profile(user.user_id)
    
    if not success:
        return error_response(ErrorCode.RESOURCE_NOT_FOUND, message=message)
    
    return success_response(data=profile)


@router.put("/me", summary="Update Current User Profile")
@login_required
@request_logging
async def update_my_profile(request: UpdateProfileRequest, http_request: Request):
    """Update current user's profile.
    
    Allows updating nickname and avatar URL.
    """
    user = get_current_user(http_request)
    
    user_service = UserService()
    success, message, profile = user_service.update_profile(
        user_id=user.user_id,
        nickname=request.nickname,
        avatar_url=request.avatar_url,
    )
    
    if not success:
        return error_response(ErrorCode.BUSINESS_ERROR, message=message)
    
    return success_response(data=profile, message="Profile updated")


@router.delete("/me", summary="Delete Current User Account")
@login_required
@request_logging
async def delete_my_account(password: str, request: Request):
    """Delete current user's account.
    
    Requires password confirmation.
    Performs a soft delete of the account.
    """
    user = get_current_user(request)
    
    user_service = UserService()
    success, message = user_service.delete_account(user.user_id, password)
    
    if not success:
        return error_response(ErrorCode.BUSINESS_ERROR, message=message)
    
    return success_response(message=message)


@router.post("/me/deactivate", summary="Deactivate Account")
@login_required
@request_logging
async def deactivate_account(request: Request):
    """Deactivate current user's account.
    
    Disables the account without deleting it.
    """
    user = get_current_user(request)
    
    user_service = UserService()
    success, message = user_service.deactivate(user.user_id)
    
    if not success:
        return error_response(ErrorCode.BUSINESS_ERROR, message=message)
    
    return success_response(message=message)


@router.post("/me/reactivate", summary="Reactivate Account")
@login_required
@request_logging
async def reactivate_account(request: Request):
    """Reactivate a deactivated user account.
    
    Re-enables a previously deactivated account.
    """
    user = get_current_user(request)
    
    user_service = UserService()
    success, message = user_service.reactivate(user.user_id)
    
    if not success:
        return error_response(ErrorCode.BUSINESS_ERROR, message=message)
    
    return success_response(message=message)


@router.get("/{user_id}", summary="Get User Profile")
@login_required
@request_logging
async def get_user_profile(user_id: int, request: Request):
    """Get a user's profile by ID.
    
    Admin or parent users can view their child device users' profiles.
    """
    user = get_current_user(request)
    
    if user.user_id != user_id and user.role != "admin":
        return error_response(ErrorCode.PERMISSION_DENIED)
    
    user_service = UserService()
    success, message, profile = user_service.get_profile(user_id)
    
    if not success:
        return error_response(ErrorCode.RESOURCE_NOT_FOUND, message=message)
    
    return success_response(data=profile)


@router.get("/me/devices", summary="Get My Devices")
@login_required
@request_logging
async def get_my_devices(
    page: int = Field(1, ge=1),
    page_size: int = Field(20, ge=1, le=100),
    request: Request = None,
):
    """Get devices associated with the current parent user.
    
    Returns paginated list of child device users.
    """
    user = get_current_user(request)
    
    if user.user_type != "parent":
        return error_response(
            ErrorCode.PERMISSION_DENIED,
            message="Only parent accounts can access this endpoint",
        )
    
    user_service = UserService()
    devices, total = user_service.list_devices(
        parent_id=user.user_id,
        page=page,
        page_size=page_size,
    )
    
    return paginated_response(devices, total, page, page_size)


@router.get("/me/devices/count", summary="Get Device Count")
@login_required
async def get_device_count(request: Request):
    """Get count of devices for current parent user."""
    user = get_current_user(request)
    
    if user.user_type != "parent":
        return error_response(
            ErrorCode.PERMISSION_DENIED,
            message="Only parent accounts can access this endpoint",
        )
    
    user_service = UserService()
    count = user_service.get_child_count(user.user_id)
    
    return success_response(data={"count": count})
