"""Device API routes"""

from typing import Optional

from fastapi import APIRouter, Depends, HTTPException, Request, status
from pydantic import BaseModel, Field

from middleware.auth_middle import get_current_user, UserContext, login_required
from middleware.limit_middle import rate_limit
from middleware.log_middle import request_logging
from service.device_service import DeviceService
from utils.response import success_response, error_response, ErrorCode
from utils.page_util import paginated_response
from utils.logger import get_logger

logger = get_logger(__name__)

router = APIRouter(prefix="/api/v1/devices", tags=["Devices"])


class DeviceRegisterRequest(BaseModel):
    """Device registration request model."""
    device_id: str = Field(..., max_length=64, description="Unique device identifier")
    device_name: Optional[str] = Field(None, max_length=100)
    device_model: Optional[str] = Field(None, max_length=100)
    device_type: str = Field("toy")
    firmware_version: Optional[str] = Field(None, max_length=20)


class DeviceUpdateRequest(BaseModel):
    """Device update request model."""
    device_name: Optional[str] = Field(None, max_length=100)
    firmware_version: Optional[str] = Field(None, max_length=20)


class DeviceHeartbeatRequest(BaseModel):
    """Device heartbeat request model."""
    device_id: str = Field(..., max_length=64)


class DeviceSettingsRequest(BaseModel):
    """Device settings request model."""
    settings: dict


@router.post("/register", summary="Register Device")
@login_required
@request_logging
async def register_device(request: DeviceRegisterRequest, http_request: Request):
    """Register a new device.
    
    Associates a device with the current user's account.
    Each device ID can only be registered once.
    """
    user = get_current_user(http_request)
    
    device_service = DeviceService()
    success, message, device = device_service.register(
        device_id=request.device_id,
        user_id=user.user_id,
        device_name=request.device_name,
        device_model=request.device_model,
        device_type=request.device_type,
        firmware_version=request.firmware_version,
    )
    
    if not success:
        return error_response(ErrorCode.BUSINESS_ERROR, message=message)
    
    return success_response(
        data=device.to_dict(),
        message="Device registered successfully",
    )


@router.get("/my", summary="Get My Devices")
@login_required
@request_logging
async def get_my_devices(
    page: int = Field(1, ge=1),
    page_size: int = Field(20, ge=1, le=100),
    status_filter: Optional[str] = Field(None, alias="status"),
    request: Request = None,
):
    """Get all devices for the current user.
    
    Returns paginated list of devices with optional status filter.
    """
    user = get_current_user(request)
    
    device_service = DeviceService()
    devices, total = device_service.list_devices(
        user_id=user.user_id,
        page=page,
        page_size=page_size,
        status=status_filter,
    )
    
    return paginated_response(devices, total, page, page_size)


@router.get("/{device_id}", summary="Get Device Details")
@login_required
@request_logging
async def get_device(device_id: str, request: Request):
    """Get device information by device ID.
    
    Returns detailed device information including status and settings.
    """
    user = get_current_user(request)
    
    device_service = DeviceService()
    success, message, device = device_service.get_device(device_id)
    
    if not success:
        return error_response(ErrorCode.RESOURCE_NOT_FOUND, message=message)
    
    if device["user_id"] != user.user_id and user.role != "admin":
        return error_response(ErrorCode.PERMISSION_DENIED)
    
    return success_response(data=device)


@router.put("/{device_id}", summary="Update Device")
@login_required
@request_logging
async def update_device(
    device_id: str,
    update_data: DeviceUpdateRequest,
    request: Request,
):
    """Update device information.
    
    Allows updating device name and firmware version.
    """
    user = get_current_user(request)
    
    device_service = DeviceService()
    
    success, message, device = device_service.update_device(
        device_id=device_id,
        device_name=update_data.device_name,
        firmware_version=update_data.firmware_version,
    )
    
    if not success:
        return error_response(ErrorCode.RESOURCE_NOT_FOUND, message=message)
    
    return success_response(data=device, message="Device updated")


@router.delete("/{device_id}", summary="Delete Device")
@login_required
@request_logging
async def delete_device(device_id: str, request: Request):
    """Delete a device.
    
    Performs a soft delete of the device.
    """
    user = get_current_user(request)
    
    device_service = DeviceService()
    
    success, message = device_service.delete_device(device_id)
    
    if not success:
        return error_response(ErrorCode.RESOURCE_NOT_FOUND, message=message)
    
    return success_response(message=message)


@router.post("/heartbeat", summary="Device Heartbeat")
@rate_limit(requests=60, window=60)
@request_logging
async def device_heartbeat(
    heartbeat: DeviceHeartbeatRequest,
    request: Request,
):
    """Process device heartbeat.
    
    Devices should send heartbeat periodically to indicate they're online.
    Updates the device's last activity timestamp and status.
    """
    device_service = DeviceService()
    
    ip_address = request.client.host if request.client else None
    
    success, message = device_service.heartbeat(
        device_id=heartbeat.device_id,
        ip_address=ip_address,
    )
    
    if not success:
        return error_response(ErrorCode.RESOURCE_NOT_FOUND, message=message)
    
    return success_response(message=message)


@router.post("/{device_id}/status", summary="Update Device Status")
@login_required
@request_logging
async def update_device_status(
    device_id: str,
    status: str = Field(..., regex="^(offline|online|sleep)$"),
    request: Request = None,
):
    """Update device status.
    
    Valid statuses: offline, online, sleep
    """
    device_service = DeviceService()
    
    success, message = device_service.update_status(device_id, status)
    
    if not success:
        return error_response(ErrorCode.BUSINESS_ERROR, message=message)
    
    return success_response(message=message)


@router.get("/{device_id}/settings", summary="Get Device Settings")
@login_required
@request_logging
async def get_device_settings(device_id: str, request: Request):
    """Get device settings.
    
    Returns the JSON settings stored for the device.
    """
    device_service = DeviceService()
    
    success, message, settings = device_service.get_settings(device_id)
    
    if not success:
        return error_response(ErrorCode.RESOURCE_NOT_FOUND, message=message)
    
    return success_response(data=settings)


@router.put("/{device_id}/settings", summary="Update Device Settings")
@login_required
@request_logging
async def update_device_settings(
    device_id: str,
    settings_data: DeviceSettingsRequest,
    request: Request,
):
    """Update device settings.
    
    Stores JSON settings for the device.
    """
    device_service = DeviceService()
    
    success, message = device_service.update_settings(
        device_id,
        settings_data.settings,
    )
    
    if not success:
        return error_response(ErrorCode.RESOURCE_NOT_FOUND, message=message)
    
    return success_response(message=message)
