"""AES encryption/decryption and data masking utilities"""

import base64
import hashlib
import os
import re
from typing import Any, Optional

from cryptography.hazmat.primitives.ciphers import Cipher, algorithms, modes
from cryptography.hazmat.backends import default_backend

from manage.config.config_loader import config_loader


class AESCrypto:
    """AES encryption/decryption utility for data privacy protection."""
    
    def __init__(self, key: Optional[str] = None):
        """Initialize with encryption key.
        
        Args:
            key: 32-byte key for AES-256. If None, reads from config.
        """
        self._key = self._derive_key(key or config_loader.get("security.crypto_key"))
        self._backend = default_backend()
    
    def _derive_key(self, key: str) -> bytes:
        """Derive a 32-byte key from string using SHA-256."""
        return hashlib.sha256(key.encode()).digest()
    
    def _pad(self, data: bytes) -> bytes:
        """Apply PKCS7 padding."""
        padding_length = 16 - (len(data) % 16)
        return data + bytes([padding_length] * padding_length)
    
    def _unpad(self, data: bytes) -> bytes:
        """Remove PKCS7 padding."""
        padding_length = data[-1]
        return data[:-padding_length]
    
    def encrypt(self, plaintext: str) -> str:
        """Encrypt plaintext string.
        
        Args:
            plaintext: String to encrypt
        
        Returns:
            Base64-encoded ciphertext
        """
        iv = os.urandom(16)
        cipher = Cipher(
            algorithms.AES(self._key),
            modes.CBC(iv),
            backend=self._backend,
        )
        encryptor = cipher.encryptor()
        
        padded_data = self._pad(plaintext.encode("utf-8"))
        ciphertext = encryptor.update(padded_data) + encryptor.finalize()
        
        return base64.b64encode(iv + ciphertext).decode("utf-8")
    
    def decrypt(self, ciphertext: str) -> str:
        """Decrypt ciphertext string.
        
        Args:
            ciphertext: Base64-encoded ciphertext
        
        Returns:
            Decrypted plaintext
        """
        encrypted_data = base64.b64decode(ciphertext)
        iv = encrypted_data[:16]
        ciphertext_data = encrypted_data[16:]
        
        cipher = Cipher(
            algorithms.AES(self._key),
            modes.CBC(iv),
            backend=self._backend,
        )
        decryptor = cipher.decryptor()
        
        padded_plaintext = decryptor.update(ciphertext_data) + decryptor.finalize()
        return self._unpad(padded_plaintext).decode("utf-8")
    
    def encrypt_dict(self, data: dict[str, Any], fields: list[str]) -> dict[str, Any]:
        """Encrypt specified fields in a dictionary.
        
        Args:
            data: Dictionary to process
            fields: List of field names to encrypt
        
        Returns:
            Dictionary with specified fields encrypted
        """
        result = data.copy()
        for field in fields:
            if field in result and result[field]:
                result[field] = self.encrypt(str(result[field]))
        return result


def hash_password(password: str, salt: Optional[str] = None) -> tuple[str, str]:
    """Hash a password using PBKDF2.
    
    Args:
        password: Plain text password
        salt: Optional salt. If None, generates a random salt.
    
    Returns:
        Tuple of (hashed_password, salt)
    """
    import secrets
    
    if salt is None:
        salt = secrets.token_hex(16)
    
    key = hashlib.pbkdf2_hmac(
        "sha256",
        password.encode("utf-8"),
        salt.encode("utf-8"),
        100000,
    )
    return base64.b64encode(key).decode("utf-8"), salt


def verify_password(password: str, hashed: str, salt: str) -> bool:
    """Verify a password against its hash.
    
    Args:
        password: Plain text password to verify
        hashed: Stored hash
        salt: Salt used for hashing
    
    Returns:
        True if password matches
    """
    new_hash, _ = hash_password(password, salt)
    return new_hash == hashed


def mask_phone(phone: str) -> str:
    """Mask phone number, showing only last 4 digits."""
    if not phone or len(phone) < 4:
        return "****"
    return "*" * (len(phone) - 4) + phone[-4:]


def mask_id_card(id_card: str) -> str:
    """Mask ID card number, showing first 3 and last 4 digits."""
    if not id_card or len(id_card) < 7:
        return "****"
    return id_card[:3] + "*" * (len(id_card) - 7) + id_card[-4:]


def mask_email(email: str) -> str:
    """Mask email address."""
    if not email or "@" not in email:
        return "****"
    local, domain = email.rsplit("@", 1)
    if len(local) <= 2:
        masked_local = "*" * len(local)
    else:
        masked_local = local[0] + "*" * (len(local) - 2) + local[-1]
    return f"{masked_local}@{domain}"


def mask_name(name: str) -> str:
    """Mask person's name, showing only last character."""
    if not name:
        return "**"
    return "*" * (len(name) - 1) + name[-1]


def privacy_sanitize(data: dict[str, Any], field: str, mask_type: str = "auto") -> dict[str, Any]:
    """Sanitize privacy-sensitive data in a dictionary.
    
    Args:
        data: Dictionary containing data
        field: Field name to sanitize
        mask_type: Mask type ('phone', 'id_card', 'email', 'name', 'auto')
    
    Returns:
        Dictionary with specified field masked
    """
    if field not in data:
        return data
    
    value = str(data[field])
    
    if mask_type == "auto":
        if re.match(r"^1[3-9]\d{9}$", value):
            mask_type = "phone"
        elif re.match(r"^\d{17}[\dXx]$", value):
            mask_type = "id_card"
        elif "@" in value:
            mask_type = "email"
        else:
            mask_type = "name"
    
    mask_functions = {
        "phone": mask_phone,
        "id_card": mask_id_card,
        "email": mask_email,
        "name": mask_name,
    }
    
    result = data.copy()
    result[field] = mask_functions.get(mask_type, mask_name)(value)
    return result
