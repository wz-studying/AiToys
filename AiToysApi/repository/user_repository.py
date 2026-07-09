"""User repository - Data access layer for user operations"""

from datetime import datetime
from typing import Optional, List

from sqlalchemy import and_, or_
from sqlalchemy.orm import Session

from model.entity.user_entity import User
from manage.database.pg_manager import pg_manager
from utils.logger import get_logger

logger = get_logger(__name__)


class UserRepository:
    """Repository for user data operations."""
    
    def __init__(self, session: Optional[Session] = None):
        self._session = session
    
    @property
    def session(self) -> Session:
        """Get database session."""
        if self._session is None:
            self._session = pg_manager.get_session()
        return self._session
    
    def get_by_id(self, user_id: int) -> Optional[User]:
        """Get user by ID.
        
        Args:
            user_id: User ID
        
        Returns:
            User instance or None
        """
        return self.session.query(User).filter(
            and_(
                User.id == user_id,
                User.deleted_at.is_(None)
            )
        ).first()
    
    def get_by_username(self, username: str) -> Optional[User]:
        """Get user by username."""
        return self.session.query(User).filter(
            and_(
                User.username == username,
                User.deleted_at.is_(None)
            )
        ).first()
    
    def get_by_email(self, email: str) -> Optional[User]:
        """Get user by email."""
        return self.session.query(User).filter(
            and_(
                User.email == email,
                User.deleted_at.is_(None)
            )
        ).first()
    
    def get_by_phone(self, phone: str) -> Optional[User]:
        """Get user by phone number."""
        return self.session.query(User).filter(
            and_(
                User.phone == phone,
                User.deleted_at.is_(None)
            )
        ).first()
    
    def get_by_identifier(self, identifier: str) -> Optional[User]:
        """Get user by username, email, or phone.
        
        Args:
            identifier: Username, email, or phone
        
        Returns:
            User instance or None
        """
        return self.session.query(User).filter(
            and_(
                or_(
                    User.username == identifier,
                    User.email == identifier,
                    User.phone == identifier
                ),
                User.deleted_at.is_(None)
            )
        ).first()
    
    def create(self, user: User) -> User:
        """Create a new user.
        
        Args:
            user: User instance to create
        
        Returns:
            Created user with ID
        """
        self.session.add(user)
        self.session.flush()
        return user
    
    def update(self, user: User) -> User:
        """Update user.
        
        Args:
            user: User instance to update
        
        Returns:
            Updated user
        """
        user.updated_at = datetime.utcnow()
        self.session.merge(user)
        self.session.flush()
        return user
    
    def delete(self, user: User, soft: bool = True) -> None:
        """Delete user.
        
        Args:
            user: User instance to delete
            soft: Whether to soft delete
        """
        if soft:
            user.soft_delete()
            user.updated_at = datetime.utcnow()
        else:
            self.session.delete(user)
        self.session.flush()
    
    def update_password(self, user_id: int, password_hash: str, password_salt: str) -> bool:
        """Update user password.
        
        Args:
            user_id: User ID
            password_hash: New password hash
            password_salt: New password salt
        
        Returns:
            True if updated
        """
        user = self.get_by_id(user_id)
        if not user:
            return False
        
        user.password_hash = password_hash
        user.password_salt = password_salt
        user.updated_at = datetime.utcnow()
        self.session.flush()
        return True
    
    def update_last_login(self, user_id: int, ip_address: Optional[str] = None) -> None:
        """Update user's last login information.
        
        Args:
            user_id: User ID
            ip_address: Login IP address
        """
        user = self.get_by_id(user_id)
        if user:
            user.last_login_at = datetime.utcnow()
            user.last_login_ip = ip_address
            self.session.flush()
    
    def list_by_parent(
        self,
        parent_id: int,
        page: int = 1,
        page_size: int = 20,
    ) -> tuple[List[User], int]:
        """List users by parent ID.
        
        Args:
            parent_id: Parent user ID
            page: Page number
            page_size: Items per page
        
        Returns:
            Tuple of (users list, total count)
        """
        query = self.session.query(User).filter(
            and_(
                User.parent_id == parent_id,
                User.deleted_at.is_(None)
            )
        )
        
        total = query.count()
        
        users = query.offset((page - 1) * page_size).limit(page_size).all()
        
        return users, total
    
    def list_by_type(
        self,
        user_type: str,
        page: int = 1,
        page_size: int = 20,
    ) -> tuple[List[User], int]:
        """List users by type.
        
        Args:
            user_type: User type (device/parent)
            page: Page number
            page_size: Items per page
        
        Returns:
            Tuple of (users list, total count)
        """
        query = self.session.query(User).filter(
            and_(
                User.user_type == user_type,
                User.deleted_at.is_(None)
            )
        )
        
        total = query.count()
        
        users = query.offset((page - 1) * page_size).limit(page_size).all()
        
        return users, total
    
    def count_by_parent(self, parent_id: int) -> int:
        """Count users by parent ID.
        
        Args:
            parent_id: Parent user ID
        
        Returns:
            Count of users
        """
        return self.session.query(User).filter(
            and_(
                User.parent_id == parent_id,
                User.deleted_at.is_(None)
            )
        ).count()
    
    def exists_by_username(self, username: str, exclude_id: Optional[int] = None) -> bool:
        """Check if username exists.
        
        Args:
            username: Username to check
            exclude_id: User ID to exclude from check
        
        Returns:
            True if exists
        """
        query = self.session.query(User).filter(
            and_(
                User.username == username,
                User.deleted_at.is_(None)
            )
        )
        
        if exclude_id:
            query = query.filter(User.id != exclude_id)
        
        return query.count() > 0
    
    def exists_by_email(self, email: str, exclude_id: Optional[int] = None) -> bool:
        """Check if email exists."""
        query = self.session.query(User).filter(
            and_(
                User.email == email,
                User.deleted_at.is_(None)
            )
        )
        
        if exclude_id:
            query = query.filter(User.id != exclude_id)
        
        return query.count() > 0
    
    def exists_by_phone(self, phone: str, exclude_id: Optional[int] = None) -> bool:
        """Check if phone exists."""
        query = self.session.query(User).filter(
            and_(
                User.phone == phone,
                User.deleted_at.is_(None)
            )
        )
        
        if exclude_id:
            query = query.filter(User.id != exclude_id)
        
        return query.count() > 0
    
    def close(self) -> None:
        """Close the session."""
        if self._session:
            self._session.close()
            self._session = None
