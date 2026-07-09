"""Device service - Device management operations"""

import json
from typing import Optional, List, Tuple

from manage.database.pg_manager import pg_manager
from model.entity.device_entity import Device
from repository.device_repository import DeviceRepository
from utils.logger import get_logger

logger = get_logger(__name__)


class DeviceService:
    """Service for device operations."""
    
    def register(
        self,
        device_id: str,
        user_id: int,
        device_name: Optional[str] = None,
        device_model: Optional[str] = None,
        device_type: str = "toy",
        firmware_version: Optional[str] = None,
    ) -> Tuple[bool, str, Optional[Device]]:
        """Register a new device.
        
        Args:
            device_id: Unique device identifier
            user_id: Owner user ID
            device_name: Device display name
            device_model: Device model name
            device_type: Device type
            firmware_version: Current firmware version
        
        Returns:
            Tuple of (success, message, device)
        """
        with pg_manager.session() as session:
            repo = DeviceRepository(session)
            
            if repo.exists_by_device_id(device_id):
                return False, "Device already registered", None
            
            device = Device(
                device_id=device_id,
                user_id=user_id,
                device_name=device_name,
                device_model=device_model,
                device_type=device_type,
                firmware_version=firmware_version,
                status="offline",
            )
            
            try:
                device = repo.create(device)
                logger.info(f"Device registered: {device_id} for user {user_id}")
                return True, "Device registered", device
            
            except Exception as e:
                logger.error(f"Device registration failed: {e}")
                return False, "Registration failed", None
    
    def get_device(self, device_id: str) -> Tuple[bool, str, Optional[dict]]:
        """Get device information.
        
        Args:
            device_id: Unique device identifier
        
        Returns:
            Tuple of (success, message, device_data)
        """
        with pg_manager.session() as session:
            repo = DeviceRepository(session)
            
            device = repo.get_by_device_id(device_id)
            if not device:
                return False, "Device not found", None
            
            return True, "Success", device.to_dict()
    
    def get_user_devices(self, user_id: int) -> Tuple[bool, List[dict]]:
        """Get all devices for a user.
        
        Args:
            user_id: User ID
        
        Returns:
            Tuple of (success, devices_list)
        """
        with pg_manager.session() as session:
            repo = DeviceRepository(session)
            
            devices = repo.get_by_user(user_id)
            
            return True, [device.to_dict() for device in devices]
    
    def update_device(
        self,
        device_id: str,
        device_name: Optional[str] = None,
        firmware_version: Optional[str] = None,
    ) -> Tuple[bool, str, Optional[dict]]:
        """Update device information.
        
        Args:
            device_id: Unique device identifier
            device_name: New device name
            firmware_version: New firmware version
        
        Returns:
            Tuple of (success, message, device_data)
        """
        with pg_manager.session() as session:
            repo = DeviceRepository(session)
            
            device = repo.get_by_device_id(device_id)
            if not device:
                return False, "Device not found", None
            
            if device_name is not None:
                device.device_name = device_name
            if firmware_version is not None:
                device.firmware_version = firmware_version
            
            device = repo.update(device)
            
            logger.info(f"Device updated: {device_id}")
            
            return True, "Device updated", device.to_dict()
    
    def delete_device(self, device_id: str) -> Tuple[bool, str]:
        """Delete a device.
        
        Args:
            device_id: Unique device identifier
        
        Returns:
            Tuple of (success, message)
        """
        with pg_manager.session() as session:
            repo = DeviceRepository(session)
            
            device = repo.get_by_device_id(device_id)
            if not device:
                return False, "Device not found"
            
            repo.delete(device, soft=True)
            
            logger.info(f"Device deleted: {device_id}")
            
            return True, "Device deleted"
    
    def heartbeat(
        self,
        device_id: str,
        ip_address: Optional[str] = None,
    ) -> Tuple[bool, str]:
        """Process device heartbeat.
        
        Args:
            device_id: Unique device identifier
            ip_address: Device IP address
        
        Returns:
            Tuple of (success, message)
        """
        with pg_manager.session() as session:
            repo = DeviceRepository(session)
            
            if repo.update_heartbeat(device_id, ip_address):
                return True, "Heartbeat recorded"
            
            return False, "Device not found"
    
    def update_status(self, device_id: str, status: str) -> Tuple[bool, str]:
        """Update device status.
        
        Args:
            device_id: Unique device identifier
            status: New status (offline, online, sleep)
        
        Returns:
            Tuple of (success, message)
        """
        valid_statuses = ["offline", "online", "sleep"]
        if status not in valid_statuses:
            return False, f"Invalid status. Must be one of: {valid_statuses}"
        
        with pg_manager.session() as session:
            repo = DeviceRepository(session)
            
            if repo.update_status(device_id, status):
                logger.info(f"Device status updated: {device_id} -> {status}")
                return True, "Status updated"
            
            return False, "Device not found"
    
    def list_devices(
        self,
        user_id: int,
        page: int = 1,
        page_size: int = 20,
        status: Optional[str] = None,
    ) -> Tuple[List[dict], int]:
        """List devices for a user with pagination.
        
        Args:
            user_id: User ID
            page: Page number
            page_size: Items per page
            status: Filter by status
        
        Returns:
            Tuple of (devices_list, total_count)
        """
        with pg_manager.session() as session:
            repo = DeviceRepository(session)
            
            devices, total = repo.list_by_user(user_id, page, page_size, status)
            
            return [device.to_dict() for device in devices], total
    
    def check_offline_devices(self, older_than_minutes: int = 5) -> int:
        """Check and mark offline devices.
        
        Args:
            older_than_minutes: Minutes since last heartbeat to consider offline
        
        Returns:
            Count of devices marked offline
        """
        with pg_manager.session() as session:
            repo = DeviceRepository(session)
            
            devices = repo.get_online_devices(older_than_minutes)
            
            count = 0
            for device in devices:
                device.status = "offline"
                repo.update(device)
                count += 1
            
            if count > 0:
                logger.info(f"Marked {count} devices as offline")
            
            return count
    
    def update_settings(self, device_id: str, settings: dict) -> Tuple[bool, str]:
        """Update device settings.
        
        Args:
            device_id: Unique device identifier
            settings: Settings dictionary
        
        Returns:
            Tuple of (success, message)
        """
        with pg_manager.session() as session:
            repo = DeviceRepository(session)
            
            device = repo.get_by_device_id(device_id)
            if not device:
                return False, "Device not found"
            
            device.settings = json.dumps(settings)
            repo.update(device)
            
            logger.info(f"Device settings updated: {device_id}")
            
            return True, "Settings updated"
    
    def get_settings(self, device_id: str) -> Tuple[bool, str, Optional[dict]]:
        """Get device settings.
        
        Args:
            device_id: Unique device identifier
        
        Returns:
            Tuple of (success, message, settings)
        """
        with pg_manager.session() as session:
            repo = DeviceRepository(session)
            
            device = repo.get_by_device_id(device_id)
            if not device:
                return False, "Device not found", None
            
            if device.settings:
                try:
                    settings = json.loads(device.settings)
                except json.JSONDecodeError:
                    settings = {}
            else:
                settings = {}
            
            return True, "Success", settings
