"""User entity model"""

from datetime import datetime
from typing import Optional

from sqlalchemy import Column, Integer, String, DateTime, Boolean, Enum
from sqlalchemy.orm import relationship

from .base_entity import Base


class User(Base):
    """User entity representing both device users and parent accounts."""
    
    __tablename__ = "users"
    
    id = Column(Integer, primary_key=True, index=True, autoincrement=True)
    
    username = Column(String(50), unique=True, index=True, nullable=True)
    email = Column(String(255), unique=True, index=True, nullable=True)
    phone = Column(String(20), unique=True, index=True, nullable=True)
    
    password_hash = Column(String(255), nullable=False)
    password_salt = Column(String(64), nullable=False)
    
    user_type = Column(Enum("device", "parent", name="user_type_enum"), nullable=False, default="device")
    
    role = Column(String(20), default="user")
    
    nickname = Column(String(100), nullable=True)
    avatar_url = Column(String(500), nullable=True)
    
    parent_id = Column(Integer, nullable=True, index=True)
    
    status = Column(Boolean, default=True)
    
    last_login_at = Column(DateTime, nullable=True)
    last_login_ip = Column(String(45), nullable=True)
    
    created_at = Column(DateTime, default=datetime.utcnow, nullable=False)
    updated_at = Column(DateTime, default=datetime.utcnow, onupdate=datetime.utcnow, nullable=False)
    deleted_at = Column(DateTime, nullable=True)
    
    def __repr__(self) -> str:
        return f"<User(id={self.id}, username={self.username}, user_type={self.user_type})>"
    
    def to_dict(self, include_sensitive: bool = False) -> dict:
        """Convert entity to dictionary.
        
        Args:
            include_sensitive: Whether to include sensitive fields
        
        Returns:
            Dictionary representation
        """
        data = {
            "id": self.id,
            "username": self.username,
            "email": self.email,
            "phone": self.phone,
            "user_type": self.user_type,
            "role": self.role,
            "nickname": self.nickname,
            "avatar_url": self.avatar_url,
            "parent_id": self.parent_id,
            "status": self.status,
            "last_login_at": self.last_login_at.isoformat() if self.last_login_at else None,
            "created_at": self.created_at.isoformat() if self.created_at else None,
        }
        
        return data
    
    @property
    def is_active(self) -> bool:
        """Check if user is active."""
        return self.status and self.deleted_at is None
