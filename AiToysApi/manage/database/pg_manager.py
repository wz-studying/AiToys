"""PostgreSQL connection pool manager with RLS context support"""

from contextlib import contextmanager
from typing import Any, Dict, Generator, Optional

from sqlalchemy import create_engine, event, text
from sqlalchemy.engine import Engine
from sqlalchemy.orm import Session, sessionmaker
from sqlalchemy.pool import QueuePool

from ..config.config_loader import config_loader


class PGManager:
    """PostgreSQL connection pool manager with Row-Level Security context support."""
    
    _instance: Optional["PGManager"] = None
    _engine: Optional[Engine] = None
    _session_factory: Optional[sessionmaker] = None
    
    def __new__(cls) -> "PGManager":
        if cls._instance is None:
            cls._instance = super().__new__(cls)
        return cls._instance
    
    def __init__(self):
        if self._engine is None:
            self._init_engine()
    
    def _init_engine(self) -> None:
        """Initialize SQLAlchemy engine with connection pool."""
        db_config = config_loader.database_config
        
        database_url = (
            f"postgresql://{db_config.get('user')}:{db_config.get('password')}"
            f"@{db_config.get('host')}:{db_config.get('port')}/{db_config.get('name')}"
        )
        
        self._engine = create_engine(
            database_url,
            poolclass=QueuePool,
            pool_size=db_config.get("pool_size", 10),
            max_overflow=db_config.get("max_overflow", 20),
            pool_pre_ping=True,
            pool_recycle=3600,
            echo=config_loader.is_debug,
        )
        
        self._session_factory = sessionmaker(bind=self._engine, expire_on_commit=False)
    
    @property
    def engine(self) -> Engine:
        """Get SQLAlchemy engine instance."""
        if self._engine is None:
            self._init_engine()
        return self._engine
    
    def get_session(self) -> Session:
        """Get a new database session."""
        if self._session_factory is None:
            self._init_engine()
        return self._session_factory()
    
    @contextmanager
    def session(self, rls_context: Optional[Dict[str, Any]] = None) -> Generator[Session, None, None]:
        """Context manager for database sessions with optional RLS context.
        
        Args:
            rls_context: Optional RLS (Row-Level Security) context data
                         e.g., {"user_id": 123, "tenant_id": "org_456"}
        
        Yields:
            Database session with RLS context set if provided
        """
        session = self.get_session()
        try:
            if rls_context:
                self._set_rls_context(session, rls_context)
            yield session
            session.commit()
        except Exception:
            session.rollback()
            raise
        finally:
            session.close()
    
    def _set_rls_context(self, session: Session, context: Dict[str, Any]) -> None:
        """Set Row-Level Security context for PostgreSQL.
        
        This executes SET LOCAL statements to configure RLS policies.
        """
        for key, value in context.items():
            if value is not None:
                session.execute(text(f"SET LOCAL {key} = '{value}'"))
    
    @contextmanager
    def transaction(self) -> Generator[Session, None, None]:
        """Context manager for explicit transactions."""
        session = self.get_session()
        try:
            yield session
            session.commit()
        except Exception:
            session.rollback()
            raise
        finally:
            session.close()
    
    def execute_raw(self, query: str, params: Optional[Dict[str, Any]] = None) -> Any:
        """Execute raw SQL query.
        
        Args:
            query: SQL query string
            params: Query parameters
        
        Returns:
            Query result
        """
        with self.session() as session:
            result = session.execute(text(query), params or {})
            return result.fetchall() if result.returns_rows else result.rowcount
    
    def close(self) -> None:
        """Close the engine and all connections."""
        if self._engine:
            self._engine.dispose()
            self._engine = None
            self._session_factory = None


# Global singleton instance
pg_manager = PGManager()
