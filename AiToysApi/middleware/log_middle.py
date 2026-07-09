"""Full-chain request logging and audit logging middleware"""

import time
import uuid
from datetime import datetime
from functools import wraps
from typing import Any, Callable, Optional

from fastapi import Request, Response
from starlette.middleware.base import BaseHTTPMiddleware

from utils.logger import get_logger
from utils.crypto import privacy_sanitize

logger = get_logger(__name__)


class LogMiddleware(BaseHTTPMiddleware):
    """Full-chain request logging middleware."""
    
    def __init__(self, app: Any, exclude_paths: Optional[set] = None):
        super().__init__(app)
        self.exclude_paths = exclude_paths or {
            "/health",
            "/metrics",
            "/favicon.ico",
        }
    
    async def dispatch(self, request: Request, call_next: Callable) -> Response:
        """Process request with full-chain logging."""
        path = request.url.path
        
        if any(path.startswith(excluded) for excluded in self.exclude_paths):
            return await call_next(request)
        
        request_id = str(uuid.uuid4())
        request.state.request_id = request_id
        
        start_time = time.time()
        
        client_ip = self._get_client_ip(request)
        user_agent = request.headers.get("user-agent", "")
        
        log_data = {
            "request_id": request_id,
            "method": request.method,
            "path": path,
            "client_ip": client_ip,
            "user_agent": user_agent,
            "query_params": dict(request.query_params),
        }
        
        logger.info(f"Request started: {request.method} {path}", extra=log_data)
        
        try:
            request_body = await self._get_request_body(request)
            if request_body and len(request_body) < 1000:
                try:
                    body_json = json.loads(request_body)
                    sanitized_body = privacy_sanitize(body_json)
                    log_data["body"] = sanitized_body
                except (json.JSONDecodeError, UnicodeDecodeError):
                    pass
            
        except Exception:
            pass
        
        try:
            response = await call_next(request)
            
            process_time = time.time() - start_time
            
            response_log_data = {
                **log_data,
                "status_code": response.status_code,
                "process_time_ms": round(process_time * 1000, 2),
            }
            
            if response.status_code >= 500:
                logger.error(f"Request failed: {request.method} {path}", extra=response_log_data)
            elif response.status_code >= 400:
                logger.warning(f"Request error: {request.method} {path}", extra=response_log_data)
            else:
                logger.info(f"Request completed: {request.method} {path}", extra=response_log_data)
            
            response.headers["X-Request-ID"] = request_id
            response.headers["X-Process-Time"] = f"{process_time:.3f}s"
            
            return response
        
        except Exception as e:
            process_time = time.time() - start_time
            logger.exception(
                f"Request exception: {request.method} {path}",
                extra={
                    **log_data,
                    "process_time_ms": round(process_time * 1000, 2),
                    "error": str(e),
                },
            )
            raise
    
    def _get_client_ip(self, request: Request) -> str:
        """Extract real client IP from request."""
        forwarded = request.headers.get("x-forwarded-for")
        if forwarded:
            return forwarded.split(",")[0].strip()
        
        real_ip = request.headers.get("x-real-ip")
        if real_ip:
            return real_ip
        
        if request.client:
            return request.client.host
        
        return "unknown"
    
    async def _get_request_body(self, request: Request) -> Optional[bytes]:
        """Get request body without consuming it."""
        body = await request.body()
        request._body = body
        return body


def request_logging(func: Callable) -> Callable:
    """Decorator for endpoint-specific request logging.
    
    Usage:
        @router.post("/api/endpoint")
        @request_logging
        async def endpoint(request: Request):
            ...
    """
    @wraps(func)
    async def wrapper(*args, **kwargs):
        request = kwargs.get("request")
        if not request:
            for arg in args:
                if isinstance(arg, Request):
                    request = arg
                    break
        
        if not request:
            return await func(*args, **kwargs)
        
        request_id = getattr(request.state, "request_id", None) or str(uuid.uuid4())
        
        start_time = time.time()
        
        try:
            result = await func(*args, **kwargs)
            
            process_time = time.time() - start_time
            
            logger.info(
                f"Endpoint completed: {request.method} {request.url.path}",
                extra={
                    "request_id": request_id,
                    "endpoint": request.url.path,
                    "process_time_ms": round(process_time * 1000, 2),
                },
            )
            
            return result
        
        except Exception as e:
            process_time = time.time() - start_time
            
            logger.error(
                f"Endpoint error: {request.method} {request.url.path}",
                extra={
                    "request_id": request_id,
                    "endpoint": request.url.path,
                    "process_time_ms": round(process_time * 1000, 2),
                    "error": str(e),
                },
            )
            raise
    
    return wrapper


class AuditLogger:
    """Audit logger for sensitive operations."""
    
    AUDIT_OPERATIONS = {
        "login",
        "logout",
        "password_change",
        "payment",
        "data_export",
        "permission_change",
        "delete_account",
    }
    
    @staticmethod
    def log(
        operation: str,
        user_id: int,
        details: dict,
        request_id: Optional[str] = None,
    ) -> None:
        """Log an audit event.
        
        Args:
            operation: Operation type
            user_id: User performing the operation
            details: Operation details
            request_id: Request tracking ID
        """
        if operation not in AuditLogger.AUDIT_OPERATIONS:
            return
        
        sanitized_details = privacy_sanitize(details)
        
        audit_log = {
            "timestamp": datetime.utcnow().isoformat(),
            "operation": operation,
            "user_id": user_id,
            "request_id": request_id,
            "details": sanitized_details,
        }
        
        logger.info(f"AUDIT: {operation}", extra=audit_log)
    
    @staticmethod
    def log_login(user_id: int, success: bool, request_id: Optional[str] = None) -> None:
        """Log login attempt."""
        AuditLogger.log(
            "login",
            user_id,
            {"success": success},
            request_id,
        )
    
    @staticmethod
    def log_payment(
        user_id: int,
        amount: float,
        currency: str,
        status: str,
        request_id: Optional[str] = None,
    ) -> None:
        """Log payment operation."""
        AuditLogger.log(
            "payment",
            user_id,
            {"amount": amount, "currency": currency, "status": status},
            request_id,
        )


import json
