"""Device repository - Data access layer for device operations"""

from datetime import datetime
from typing import Optional, List

from sqlalchemy import and_
from sqlalchemy.orm import Session

from model.entity.device_entity import Device
from manage.database.pg_manager import pg_manager
from utils.logger import get_logger

logger = get_logger(__name__)


class DeviceRepository:
    """Repository for device data operations."""
    
    def __init__(self, session: Optional[Session] = None):
        self._session = session
    
    @property
    def session(self) -> Session:
        """Get database session."""
        if self._session is None:
            self._session = pg_manager.get_session()
        return self._session
    
    def get_by_id(self, device_id: int) -> Optional[Device]:
        """Get device by ID.
        
        Args:
            device_id: Device record ID
        
        Returns:
            Device instance or None
        """
        return self.session.query(Device).filter(
            and_(
                Device.id == device_id,
                Device.deleted_at.is_(None)
            )
        ).first()
    
    def get_by_device_id(self, device_id: str) -> Optional[Device]:
        """Get device by unique device ID.
        
        Args:
            device_id: Unique device identifier
        
        Returns:
            Device instance or None
        """
        return self.session.query(Device).filter(
            and_(
                Device.device_id == device_id,
                Device.deleted_at.is_(None)
            )
        ).first()
    
    def get_by_user(self, user_id: int) -> List[Device]:
        """Get all devices for a user.
        
        Args:
            user_id: User ID
        
        Returns:
            List of devices
        """
        return self.session.query(Device).filter(
            and_(
                Device.user_id == user_id,
                Device.deleted_at.is_(None)
            )
        ).all()
    
    def create(self, device: Device) -> Device:
        """Create a new device.
        
        Args:
            device: Device instance to create
        
        Returns:
            Created device with ID
        """
        self.session.add(device)
        self.session.flush()
        return device
    
    def update(self, device: Device) -> Device:
        """Update device.
        
        Args:
            device: Device instance to update
        
        Returns:
            Updated device
        """
        device.updated_at = datetime.utcnow()
        self.session.merge(device)
        self.session.flush()
        return device
    
    def delete(self, device: Device, soft: bool = True) -> None:
        """Delete device.
        
        Args:
            device: Device instance to delete
            soft: Whether to soft delete
        """
        if soft:
            device.deleted_at = datetime.utcnow()
            device.updated_at = datetime.utcnow()
        else:
            self.session.delete(device)
        self.session.flush()
    
    def update_heartbeat(self, device_id: str, ip_address: Optional[str] = None) -> bool:
        """Update device heartbeat.
        
        Args:
            device_id: Unique device identifier
            ip_address: Current IP address
        
        Returns:
            True if updated
        """
        device = self.get_by_device_id(device_id)
        if not device:
            return False
        
        device.last_heartbeat = datetime.utcnow()
        device.status = "online"
        if ip_address:
            device.ip_address = ip_address
        device.updated_at = datetime.utcnow()
        self.session.flush()
        return True
    
    def update_status(self, device_id: str, status: str) -> bool:
        """Update device status.
        
        Args:
            device_id: Unique device identifier
            status: New status (offline, online, sleep)
        
        Returns:
            True if updated
        """
        device = self.get_by_device_id(device_id)
        if not device:
            return False
        
        device.status = status
        device.updated_at = datetime.utcnow()
        self.session.flush()
        return True
    
    def list_by_user(
        self,
        user_id: int,
        page: int = 1,
        page_size: int = 20,
        status: Optional[str] = None,
    ) -> tuple[List[Device], int]:
        """List devices for a user with pagination.
        
        Args:
            user_id: User ID
            page: Page number
            page_size: Items per page
            status: Filter by status
        
        Returns:
            Tuple of (devices list, total count)
        """
        query = self.session.query(Device).filter(
            and_(
                Device.user_id == user_id,
                Device.deleted_at.is_(None)
            )
        )
        
        if status:
            query = query.filter(Device.status == status)
        
        total = query.count()
        
        devices = query.offset((page - 1) * page_size).limit(page_size).all()
        
        return devices, total
    
    def count_by_user(self, user_id: int) -> int:
        """Count devices for a user.
        
        Args:
            user_id: User ID
        
        Returns:
            Count of devices
        """
        return self.session.query(Device).filter(
            and_(
                Device.user_id == user_id,
                Device.deleted_at.is_(None)
            )
        ).count()
    
    def exists_by_device_id(self, device_id: str) -> bool:
        """Check if device ID exists.
        
        Args:
            device_id: Unique device identifier
        
        Returns:
            True if exists
        """
        return self.session.query(Device).filter(
            and_(
                Device.device_id == device_id,
                Device.deleted_at.is_(None)
            )
        ).count() > 0
    
    def get_online_devices(self, older_than_minutes: int = 5) -> List[Device]:
        """Get devices that haven't sent heartbeat recently.
        
        Args:
            older_than_minutes: Consider offline after this many minutes
        
        Returns:
            List of potentially offline devices
        """
        from datetime import timedelta
        
        cutoff = datetime.utcnow() - timedelta(minutes=older_than_minutes)
        
        return self.session.query(Device).filter(
            and_(
                Device.status == "online",
                Device.last_heartbeat < cutoff,
                Device.deleted_at.is_(None)
            )
        ).all()
    
    def close(self) -> None:
        """Close the session."""
        if self._session:
            self._session.close()
            self._session = None
