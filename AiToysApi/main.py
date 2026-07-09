"""AiToys API - Main application entry point"""

import os
import sys
from contextlib import asynccontextmanager

from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from manage.config.config_loader import config_loader
from manage.database.pg_manager import pg_manager
from manage.database.redis_manager import redis_manager
from utils.logger import setup_logging, get_logger
from utils.response import ErrorCode, error_response
from utils.scheduler_util import scheduler_manager
from middleware import (
    AuthMiddleware,
    RateLimitMiddleware,
    RiskControlMiddleware,
    CryptoMiddleware,
    LogMiddleware,
)
from handler import auth_router, user_router, device_router

logger = get_logger(__name__)


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Application lifespan manager for startup and shutdown events."""
    logger.info("Starting AiToys API...")
    
    setup_logging()
    
    try:
        _ = pg_manager.engine
        logger.info("PostgreSQL connection established")
    except Exception as e:
        logger.error(f"Failed to connect to PostgreSQL: {e}")
    
    try:
        _ = redis_manager.get_client()
        logger.info("Redis connection established")
    except Exception as e:
        logger.error(f"Failed to connect to Redis: {e}")
    
    scheduler_manager.start()
    logger.info("Scheduler started")
    
    logger.info("AiToys API started successfully")
    
    yield
    
    logger.info("Shutting down AiToys API...")
    
    scheduler_manager.shutdown(wait=True)
    
    pg_manager.close()
    redis_manager.close()
    
    logger.info("AiToys API shutdown complete")


def create_app() -> FastAPI:
    """Create and configure FastAPI application."""
    
    app = FastAPI(
        title="AiToys API",
        description="AI Toys Backend API Service",
        version="1.0.0",
        docs_url="/docs",
        redoc_url="/redoc",
        openapi_url="/openapi.json",
        lifespan=lifespan,
    )
    
    app.add_middleware(
        CORSMiddleware,
        allow_origins=["*"],
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )
    
    app.add_middleware(LogMiddleware)
    app.add_middleware(CryptoMiddleware)
    app.add_middleware(RateLimitMiddleware)
    
    app.include_router(auth_router)
    app.include_router(user_router)
    app.include_router(device_router)
    
    @app.get("/health", tags=["Health"])
    async def health_check():
        """Health check endpoint."""
        return {"status": "healthy", "version": "1.0.0"}
    
    @app.get("/", tags=["Root"])
    async def root():
        """Root endpoint."""
        return {
            "name": "AiToys API",
            "version": "1.0.0",
            "docs": "/docs",
        }
    
    @app.exception_handler(Exception)
    async def global_exception_handler(request: Request, exc: Exception):
        """Global exception handler."""
        logger.exception(f"Unhandled exception: {exc}")
        return JSONResponse(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            content=error_response(
                ErrorCode.INTERNAL_ERROR,
                message="An internal error occurred",
            ),
        )
    
    @app.exception_handler(HTTPException)
    async def http_exception_handler(request: Request, exc: HTTPException):
        """HTTP exception handler."""
        return JSONResponse(
            status_code=exc.status_code,
            content={"code": exc.status_code, "message": exc.detail},
        )
    
    return app


app = create_app()


if __name__ == "__main__":
    import uvicorn
    
    host = config_loader.get("app.host", "0.0.0.0")
    port = config_loader.get("app.port", 8000)
    debug = config_loader.is_debug
    
    uvicorn.run(
        "main:app",
        host=host,
        port=port,
        reload=debug,
        log_level="debug" if debug else "info",
    )
