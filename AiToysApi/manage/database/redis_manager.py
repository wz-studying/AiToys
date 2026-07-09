"""Redis global client manager with multi-DB isolation and connection management"""

import json
from typing import Any, Optional, Union

import redis
from redis import Redis
from redis.connection import ConnectionPool

from ..config.config_loader import config_loader


class RedisManager:
    """Redis global client with multi-DB isolation and connection management."""
    
    _instance: Optional["RedisManager"] = None
    _pools: dict[int, ConnectionPool] = {}
    _clients: dict[int, Redis] = {}
    
    def __new__(cls) -> "RedisManager":
        if cls._instance is None:
            cls._instance = super().__new__(cls)
        return cls._instance
    
    def __init__(self):
        if not self._pools:
            self._init_default_pools()
    
    def _init_default_pools(self) -> None:
        """Initialize default connection pools for configured DBs."""
        redis_config = config_loader.redis_config
        
        default_db = redis_config.get("db", 0)
        self._create_pool(db=default_db)
        
        for db_idx in range(1, 16):
            if db_idx != default_db:
                self._create_pool(db=db_idx)
    
    def _create_pool(self, db: int = 0) -> ConnectionPool:
        """Create a connection pool for specified database.
        
        Args:
            db: Redis database index (0-15)
        
        Returns:
            Connection pool instance
        """
        redis_config = config_loader.redis_config
        
        pool = ConnectionPool(
            host=redis_config.get("host", "localhost"),
            port=redis_config.get("port", 6379),
            db=db,
            password=redis_config.get("password") or None,
            max_connections=redis_config.get("max_connections", 50),
            decode_responses=True,
        )
        
        self._pools[db] = pool
        return pool
    
    def get_client(self, db: int = 0) -> Redis:
        """Get Redis client for specified database.
        
        Args:
            db: Redis database index (0-15)
        
        Returns:
            Redis client instance
        """
        if db not in self._clients:
            if db not in self._pools:
                self._create_pool(db)
            self._clients[db] = Redis(connection_pool=self._pools[db])
        return self._clients[db]
    
    def get_default_client(self) -> Redis:
        """Get default Redis client (configured DB)."""
        redis_config = config_loader.redis_config
        return self.get_client(db=redis_config.get("db", 0))
    
    def set(
        self,
        key: str,
        value: Union[str, int, float, bool, list, dict],
        expire: Optional[int] = None,
        db: int = 0,
    ) -> bool:
        """Set a key-value pair in Redis.
        
        Args:
            key: Cache key
            value: Value to store
            expire: Expiration time in seconds
            db: Database index
        
        Returns:
            True if successful
        """
        client = self.get_client(db)
        
        if isinstance(value, (list, dict)):
            value = json.dumps(value, ensure_ascii=False)
        
        result = client.set(key, value)
        
        if expire:
            client.expire(key, expire)
        
        return result
    
    def get(self, key: str, db: int = 0, parse_json: bool = True) -> Any:
        """Get value from Redis.
        
        Args:
            key: Cache key
            db: Database index
            parse_json: Whether to parse JSON values
        
        Returns:
            Cached value or None
        """
        client = self.get_client(db)
        value = client.get(key)
        
        if value and parse_json:
            try:
                return json.loads(value)
            except (json.JSONDecodeError, TypeError):
                return value
        
        return value
    
    def delete(self, key: str, db: int = 0) -> int:
        """Delete a key from Redis."""
        return self.get_client(db).delete(key)
    
    def exists(self, key: str, db: int = 0) -> bool:
        """Check if key exists in Redis."""
        return bool(self.get_client(db).exists(key))
    
    def expire(self, key: str, seconds: int, db: int = 0) -> bool:
        """Set expiration time for a key."""
        return self.get_client(db).expire(key, seconds)
    
    def ttl(self, key: str, db: int = 0) -> int:
        """Get remaining TTL for a key."""
        return self.get_client(db).ttl(key)
    
    def incr(self, key: str, amount: int = 1, db: int = 0) -> int:
        """Increment a key value."""
        return self.get_client(db).incr(key, amount)
    
    def decr(self, key: str, amount: int = 1, db: int = 0) -> int:
        """Decrement a key value."""
        return self.get_client(db).decr(key, amount)
    
    def hset(self, name: str, key: str, value: Any, db: int = 0) -> int:
        """Set a hash field."""
        if isinstance(value, (list, dict)):
            value = json.dumps(value, ensure_ascii=False)
        return self.get_client(db).hset(name, key, value)
    
    def hget(self, name: str, key: str, db: int = 0, parse_json: bool = True) -> Any:
        """Get a hash field."""
        value = self.get_client(db).hget(name, key)
        
        if value and parse_json:
            try:
                return json.loads(value)
            except (json.JSONDecodeError, TypeError):
                return value
        
        return value
    
    def hgetall(self, name: str, db: int = 0) -> dict:
        """Get all hash fields."""
        return self.get_client(db).hgetall(name)
    
    def lpush(self, key: str, *values: Any, db: int = 0) -> int:
        """Push values to list head."""
        str_values = [
            json.dumps(v, ensure_ascii=False) if isinstance(v, (list, dict)) else str(v)
            for v in values
        ]
        return self.get_client(db).lpush(key, *str_values)
    
    def rpush(self, key: str, *values: Any, db: int = 0) -> int:
        """Push values to list tail."""
        str_values = [
            json.dumps(v, ensure_ascii=False) if isinstance(v, (list, dict)) else str(v)
            for v in values
        ]
        return self.get_client(db).rpush(key, *str_values)
    
    def lrange(self, key: str, start: int = 0, end: int = -1, db: int = 0) -> list:
        """Get list range."""
        return self.get_client(db).lrange(key, start, end)
    
    def close(self) -> None:
        """Close all connections and pools."""
        for client in self._clients.values():
            client.close()
        for pool in self._pools.values():
            pool.disconnect()
        self._clients.clear()
        self._pools.clear()


# Global singleton instance
redis_manager = RedisManager()
