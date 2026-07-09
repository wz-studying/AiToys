"""User service - User profile and management operations"""

from typing import Optional, List, Tuple

from manage.database.pg_manager import pg_manager
from model.entity.user_entity import User
from repository.user_repository import UserRepository
from utils.logger import get_logger
from utils.response import ErrorCode
from utils.page_util import PageResult

logger = get_logger(__name__)


class UserService:
    """Service for user operations."""
    
    def get_profile(self, user_id: int) -> Tuple[bool, str, Optional[dict]]:
        """Get user profile.
        
        Args:
            user_id: User ID
        
        Returns:
            Tuple of (success, message, user_data)
        """
        with pg_manager.session() as session:
            repo = UserRepository(session)
            
            user = repo.get_by_id(user_id)
            if not user:
                return False, "User not found", None
            
            return True, "Success", user.to_dict()
    
    def update_profile(
        self,
        user_id: int,
        nickname: Optional[str] = None,
        avatar_url: Optional[str] = None,
    ) -> Tuple[bool, str, Optional[dict]]:
        """Update user profile.
        
        Args:
            user_id: User ID
            nickname: New nickname
            avatar_url: New avatar URL
        
        Returns:
            Tuple of (success, message, user_data)
        """
        with pg_manager.session() as session:
            repo = UserRepository(session)
            
            user = repo.get_by_id(user_id)
            if not user:
                return False, "User not found", None
            
            if nickname is not None:
                user.nickname = nickname
            if avatar_url is not None:
                user.avatar_url = avatar_url
            
            user = repo.update(user)
            
            logger.info(f"Profile updated for user: {user_id}")
            
            return True, "Profile updated", user.to_dict()
    
    def list_devices(
        self,
        parent_id: int,
        page: int = 1,
        page_size: int = 20,
    ) -> Tuple[List[dict], int]:
        """List devices for a parent user.
        
        Args:
            parent_id: Parent user ID
            page: Page number
            page_size: Items per page
        
        Returns:
            Tuple of (users_list, total_count)
        """
        with pg_manager.session() as session:
            repo = UserRepository(session)
            
            users, total = repo.list_by_parent(parent_id, page, page_size)
            
            return [user.to_dict() for user in users], total
    
    def get_child_count(self, parent_id: int) -> int:
        """Get count of child devices for a parent.
        
        Args:
            parent_id: Parent user ID
        
        Returns:
            Count of child devices
        """
        with pg_manager.session() as session:
            repo = UserRepository(session)
            return repo.count_by_parent(parent_id)
    
    def deactivate(self, user_id: int) -> Tuple[bool, str]:
        """Deactivate user account.
        
        Args:
            user_id: User ID
        
        Returns:
            Tuple of (success, message)
        """
        with pg_manager.session() as session:
            repo = UserRepository(session)
            
            user = repo.get_by_id(user_id)
            if not user:
                return False, "User not found"
            
            user.status = False
            repo.update(user)
            
            logger.info(f"User deactivated: {user_id}")
            
            return True, "Account deactivated"
    
    def reactivate(self, user_id: int) -> Tuple[bool, str]:
        """Reactivate user account.
        
        Args:
            user_id: User ID
        
        Returns:
            Tuple of (success, message)
        """
        with pg_manager.session() as session:
            repo = UserRepository(session)
            
            user = repo.get_by_id(user_id)
            if not user:
                return False, "User not found"
            
            user.status = True
            repo.update(user)
            
            logger.info(f"User reactivated: {user_id}")
            
            return True, "Account reactivated"
    
    def delete_account(self, user_id: int, password: str) -> Tuple[bool, str]:
        """Delete user account (soft delete).
        
        Args:
            user_id: User ID
            password: Password confirmation
        
        Returns:
            Tuple of (success, message)
        """
        from utils.crypto import verify_password
        
        with pg_manager.session() as session:
            repo = UserRepository(session)
            
            user = repo.get_by_id(user_id)
            if not user:
                return False, "User not found"
            
            if not verify_password(password, user.password_hash, user.password_salt):
                return False, "Invalid password"
            
            repo.delete(user, soft=True)
            
            logger.info(f"Account deleted for user: {user_id}")
            
            return True, "Account deleted"
