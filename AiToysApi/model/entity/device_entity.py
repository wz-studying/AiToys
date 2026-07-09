"""Device entity model"""

from datetime import datetime
from typing import Optional

from sqlalchemy import Column, Integer, String, DateTime, Boolean, Enum, ForeignKey, Text
from sqlalchemy.orm import relationship

from .base_entity import Base


class Device(Base):
    """Device entity for AI toy devices."""
    
    __tablename__ = "devices"
    
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    
    device_id = Column(String(64), unique=True, index=True, nullable=False)
    
    user_id = Column(Integer, ForeignKey("users.id"), nullable=False, index=True)
    
    device_name = Column(String(100), nullable=True)
    device_model = Column(String(100), nullable=True)
    
    device_type = Column(Enum("toy", "speaker", "display", name="device_type_enum"), default="toy")
    
    firmware_version = Column(String(20), nullable=True)
    
    status = Column(Enum("offline", "online", "sleep", name="device_status_enum"), default="offline")
    
    last_heartbeat = Column(DateTime, nullable=True)
    
    ip_address = Column(String(45), nullable=True)
    mac_address = Column(String(17), nullable=True)
    
    settings = Column(Text, nullable=True)
    
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
    deleted_at = Column(DateTime, nullable=True)
    
    def __repr__(self) -> str:
        return f"<Device(id={self.id}, device_id={self.device_id}, status={self.status})>"
    
    def to_dict(self) -> dict:
        """Convert entity to dictionary."""
        return {
            "id": self.id,
            "device_id": self.device_id,
            "user_id": self.user_id,
            "device_name": self.device_name,
            "device_model": self.device_model,
            "device_type": self.device_type,
            "firmware_version": self.firmware_version,
            "status": self.status,
            "last_heartbeat": self.last_heartbeat.isoformat() if self.last_heartbeat else None,
            "ip_address": self.ip_address,
            "mac_address": self.mac_address,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
    
    @property
    def is_online(self) -> bool:
        """Check if device is online."""
        return self.status == "online"
    
    def update_heartbeat(self) -> None:
        """Update device heartbeat timestamp."""
        self.last_heartbeat = datetime.utcnow()
        self.status = "online"
