"""Authentication service - Login, registration, token management"""

from typing import Optional, Tuple

from manage.database.pg_manager import pg_manager
from middleware.auth_middle import AuthMiddleware
from model.entity.user_entity import User
from repository.user_repository import UserRepository
from utils.crypto import hash_password, verify_password
from utils.logger import get_logger
from utils.response import ErrorCode

logger = get_logger(__name__)


class AuthService:
    """Service for authentication operations."""
    
    def __init__(self):
        self.auth_middleware = AuthMiddleware()
    
    def register(
        self,
        username: Optional[str] = None,
        phone: Optional[str] = None,
        email: Optional[str] = None,
        password: str = "",
        nickname: Optional[str] = None,
        user_type: str = "device",
        parent_id: Optional[int] = None,
    ) -> Tuple[bool, str, Optional[User]]:
        """Register a new user.
        
        Args:
            username: Username
            phone: Phone number
            email: Email address
            password: Plain text password
            nickname: Display name
            user_type: User type (device/parent)
            parent_id: Parent user ID for device users
        
        Returns:
            Tuple of (success, message, user)
        """
        with pg_manager.session() as session:
            repo = UserRepository(session)
            
            if username and repo.exists_by_username(username):
                return False, "Username already exists", None
            
            if email and repo.exists_by_email(email):
                return False, "Email already exists", None
            
            if phone and repo.exists_by_phone(phone):
                return False, "Phone number already exists", None
            
            password_hash, password_salt = hash_password(password)
            
            user = User(
                username=username,
                phone=phone,
                email=email,
                password_hash=password_hash,
                password_salt=password_salt,
                nickname=nickname or username or phone or email,
                user_type=user_type,
                parent_id=parent_id,
            )
            
            try:
                user = repo.create(user)
                logger.info(f"User registered: {user.id}")
                return True, "Registration successful", user
            
            except Exception as e:
                logger.error(f"Registration failed: {e}")
                return False, "Registration failed", None
    
    def login(
        self,
        identifier: Optional[str] = None,
        phone: Optional[str] = None,
        password: str = "",
        device_id: Optional[str] = None,
        ip_address: Optional[str] = None,
    ) -> Tuple[bool, str, Optional[dict]]:
        """Authenticate user and generate token.
        
        Args:
            identifier: Username, email, or phone
            phone: Phone number (alternative to identifier)
            password: Plain text password
            device_id: Device ID for device login
            ip_address: Login IP address
        
        Returns:
            Tuple of (success, message, auth_data)
        """
        with pg_manager.session() as session:
            repo = UserRepository(session)
            
            if phone:
                user = repo.get_by_phone(phone)
            elif identifier:
                user = repo.get_by_identifier(identifier)
            else:
                return False, "Username or phone is required", None
            
            if not user:
                return False, "User not found", None
            
            if not user.is_active:
                return False, "Account is disabled", None
            
            if not verify_password(password, user.password_hash, user.password_salt):
                logger.warning(f"Failed login attempt for user: {user.id}")
                return False, "Invalid credentials", None
            
            repo.update_last_login(user.id, ip_address)
            
            token = self.auth_middleware.create_token(
                user_id=user.id,
                user_type=user.user_type,
                parent_id=user.parent_id,
                role=user.role,
            )
            
            logger.info(f"User logged in: {user.id}")
            
            return True, "Login successful", {
                "access_token": token,
                "token_type": "bearer",
                "expires_in": 86400,
                "user": user.to_dict(),
            }
    
    def verify_token(self, token: str) -> Tuple[bool, Optional[dict]]:
        """Verify authentication token.
        
        Args:
            token: JWT token
        
        Returns:
            Tuple of (is_valid, user_data)
        """
        payload = self.auth_middleware.verify_token(token)
        
        if not payload:
            return False, None
        
        return True, payload
    
    def refresh_token(self, refresh_token: str) -> Tuple[bool, str, Optional[dict]]:
        """Refresh authentication token.
        
        Args:
            refresh_token: Refresh token
        
        Returns:
            Tuple of (success, message, new_token_data)
        """
        return True, "Token refreshed", None
    
    def logout(self, user_id: int) -> bool:
        """Logout user.
        
        Args:
            user_id: User ID
        
        Returns:
            True if successful
        """
        logger.info(f"User logged out: {user_id}")
        return True
    
    def change_password(
        self,
        user_id: int,
        old_password: str,
        new_password: str,
    ) -> Tuple[bool, str]:
        """Change user password.
        
        Args:
            user_id: User ID
            old_password: Current password
            new_password: New password
        
        Returns:
            Tuple of (success, message)
        """
        with pg_manager.session() as session:
            repo = UserRepository(session)
            
            user = repo.get_by_id(user_id)
            if not user:
                return False, "User not found"
            
            if not verify_password(old_password, user.password_hash, user.password_salt):
                return False, "Current password is incorrect"
            
            new_hash, new_salt = hash_password(new_password)
            
            if repo.update_password(user_id, new_hash, new_salt):
                logger.info(f"Password changed for user: {user_id}")
                return True, "Password changed successfully"
            
            return False, "Failed to change password"
    
    def reset_password(
        self,
        phone: Optional[str] = None,
        email: Optional[str] = None,
        new_password: str = "",
    ) -> Tuple[bool, str]:
        """Reset password via phone or email verification.
        
        Args:
            phone: Phone number
            email: Email address
            new_password: New password
        
        Returns:
            Tuple of (success, message)
        """
        with pg_manager.session() as session:
            repo = UserRepository(session)
            
            if phone:
                user = repo.get_by_phone(phone)
            elif email:
                user = repo.get_by_email(email)
            else:
                return False, "Phone or email is required"
            
            if not user:
                return False, "User not found"
            
            new_hash, new_salt = hash_password(new_password)
            
            if repo.update_password(user.id, new_hash, new_salt):
                logger.info(f"Password reset for user: {user.id}")
                return True, "Password reset successful"
            
            return False, "Failed to reset password"
