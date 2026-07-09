"""Global configuration loader - loads YAML configs, resolves environment variables"""

import os
import re
from pathlib import Path
from typing import Any, Dict, Optional

import yaml


class ConfigLoader:
    """Global configuration loader with environment adaptation."""
    
    _instance: Optional["ConfigLoader"] = None
    _config: Dict[str, Any] = {}
    
    def __new__(cls) -> "ConfigLoader":
        if cls._instance is None:
            cls._instance = super().__new__(cls)
        return cls._instance
    
    def __init__(self):
        if not self._config:
            self.load()
    
    def load(self, env: Optional[str] = None) -> None:
        """Load configuration from YAML file.
        
        Args:
            env: Environment name (dev/prod). If None, reads from ENV var or defaults to dev.
        """
        if env is None:
            env = os.getenv("APP_ENV", "dev")
        
        config_dir = Path(__file__).parent.parent.parent / "config"
        config_file = config_dir / f"{env}.yml"
        
        if not config_file.exists():
            raise FileNotFoundError(f"Config file not found: {config_file}")
        
        with open(config_file, "r", encoding="utf-8") as f:
            self._config = yaml.safe_load(f) or {}
        
        self._resolve_env_vars(self._config)
    
    def _resolve_env_vars(self, config: Dict[str, Any]) -> None:
        """Recursively resolve ${ENV_VAR} placeholders in config values."""
        for key, value in config.items():
            if isinstance(value, dict):
                self._resolve_env_vars(value)
            elif isinstance(value, str):
                config[key] = self._substitute_env_var(value)
    
    def _substitute_env_var(self, value: str) -> str:
        """Substitute ${ENV_VAR} patterns with environment variable values."""
        pattern = re.compile(r"\$\{([^}]+)\}")
        
        def replacer(match):
            env_var = match.group(1)
            return os.getenv(env_var, match.group(0))
        
        return pattern.sub(replacer, value)
    
    def get(self, key: str, default: Any = None) -> Any:
        """Get configuration value by dot-notation key.
        
        Args:
            key: Dot-notation key like 'database.host'
            default: Default value if key not found
        
        Returns:
            Configuration value or default
        """
        keys = key.split(".")
        value = self._config
        
        for k in keys:
            if isinstance(value, dict) and k in value:
                value = value[k]
            else:
                return default
        
        return value
    
    @property
    def app_env(self) -> str:
        """Get current application environment."""
        return self.get("app.env", "dev")
    
    @property
    def is_debug(self) -> bool:
        """Check if debug mode is enabled."""
        return self.get("app.debug", False)
    
    @property
    def database_config(self) -> Dict[str, Any]:
        """Get database configuration."""
        return self.get("database", {})
    
    @property
    def redis_config(self) -> Dict[str, Any]:
        """Get Redis configuration."""
        return self.get("redis", {})
    
    @property
    def security_config(self) -> Dict[str, Any]:
        """Get security configuration."""
        return self.get("security", {})
    
    @property
    def rate_limit_config(self) -> Dict[str, Any]:
        """Get rate limit configuration."""
        return self.get("rate_limit", {})
    
    @property
    def log_config(self) -> Dict[str, Any]:
        """Get log configuration."""
        return self.get("log", {})


# Global singleton instance
config_loader = ConfigLoader()
