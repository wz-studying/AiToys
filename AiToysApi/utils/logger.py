"""Structured logging with log masking and log rotation"""

import logging
import os
import sys
from datetime import datetime
from logging.handlers import RotatingFileHandler
from pathlib import Path
from typing import Any, Optional

from manage.config.config_loader import config_loader


class LogMaskingFilter(logging.Filter):
    """Filter that masks sensitive data in log records."""
    
    SENSITIVE_PATTERNS = [
        (r"\"password\"\s*:\s*\"[^\"]+\"", '"password":"***"'),
        (r"\"token\"\s*:\s*\"[^\"]+\"", '"token":"***"'),
        (r"\"Authorization\"\s*:\s*\"[^\"]+\"", '"Authorization":"***"'),
        (r"\"phone\"\s*:\s*\"[^\"]+\"", '"phone":"***"'),
        (r"\"id_card\"\s*:\s*\"[^\"]+\"", '"id_card":"***"'),
        (r"\"email\"\s*:\s*\"[^\"]+\"", '"email":"***"'),
    ]
    
    def filter(self, record: logging.LogRecord) -> bool:
        """Filter and mask sensitive data in log record."""
        if record.msg:
            record.msg = self._mask_string(str(record.msg))
        
        if record.args:
            record.args = tuple(
                self._mask_string(str(arg)) if isinstance(arg, str) else arg
                for arg in record.args
            )
        
        return True
    
    def _mask_string(self, text: str) -> str:
        """Apply all masking patterns to text."""
        for pattern, replacement in self.SENSITIVE_PATTERNS:
            import re
            text = re.sub(pattern, replacement, text, flags=re.IGNORECASE)
        return text


class JsonFormatter(logging.Formatter):
    """JSON formatter for structured logging."""
    
    def format(self, record: logging.LogRecord) -> str:
        """Format log record as JSON."""
        import json
        
        log_data = {
            "timestamp": datetime.utcnow().isoformat(),
            "level": record.levelname,
            "logger": record.name,
            "message": record.getMessage(),
            "module": record.module,
            "function": record.funcName,
            "line": record.lineno,
        }
        
        if record.exc_info:
            log_data["exception"] = self.formatException(record.exc_info)
        
        if hasattr(record, "request_id"):
            log_data["request_id"] = record.request_id
        
        if hasattr(record, "user_id"):
            log_data["user_id"] = record.user_id
        
        for key, value in record.__dict__.items():
            if key not in ("name", "msg", "args", "created", "filename", "funcName",
                          "levelname", "lineno", "module", "msecs", "message",
                          "pathname", "process", "processName", "relativeCreated",
                          "stack_info", "exc_info", "exc_text", "thread", "threadName",
                          "request_id", "user_id"):
                log_data[key] = value
        
        return json.dumps(log_data, ensure_ascii=False)


def setup_logging(
    name: str = "aitoys",
    level: Optional[str] = None,
    log_file: Optional[str] = None,
    log_format: Optional[str] = None,
) -> None:
    """Setup application-wide logging configuration.
    
    Args:
        name: Logger name
        level: Log level (DEBUG, INFO, WARNING, ERROR, CRITICAL)
        log_file: Path to log file
        log_format: Log format ('text', 'json')
    """
    log_config = config_loader.log_config
    
    if level is None:
        level = log_config.get("level", "INFO")
    
    if log_file is None:
        log_file = log_config.get("file", "logs/aitoys.log")
    
    if log_format is None:
        log_format = log_config.get("format", "text")
    
    logger = logging.getLogger(name)
    logger.setLevel(getattr(logging, level.upper(), logging.INFO))
    
    logger.handlers.clear()
    
    console_handler = logging.StreamHandler(sys.stdout)
    console_handler.setLevel(logging.DEBUG)
    logger.addHandler(console_handler)
    
    log_path = Path(log_file)
    log_path.parent.mkdir(parents=True, exist_ok=True)
    
    file_handler = RotatingFileHandler(
        filename=str(log_path),
        maxBytes=log_config.get("max_bytes", 10 * 1024 * 1024),
        backupCount=log_config.get("backup_count", 5),
        encoding="utf-8",
    )
    file_handler.setLevel(getattr(logging, level.upper(), logging.INFO))
    
    if log_format == "json":
        file_handler.setFormatter(JsonFormatter())
    else:
        file_handler.setFormatter(
            logging.Formatter(
                "%(asctime)s - %(name)s - %(levelname)s - %(message)s"
            )
        )
    
    logger.addHandler(file_handler)
    
    logger.addFilter(LogMaskingFilter())
    
    return logger


def get_logger(name: str) -> logging.Logger:
    """Get a logger instance.
    
    Args:
        name: Logger name (typically __name__)
    
    Returns:
        Logger instance
    """
    return logging.getLogger(name)
