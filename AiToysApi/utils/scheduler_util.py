"""Scheduler utility for periodic task management"""

from typing import Any, Callable, Optional
from datetime import datetime

from apscheduler.schedulers.asyncio import AsyncIOScheduler
from apscheduler.triggers.cron import CronTrigger
from apscheduler.triggers.interval import IntervalTrigger
from apscheduler.triggers.date import DateTrigger

from .logger import get_logger

logger = get_logger(__name__)


class SchedulerManager:
    """Manager for scheduled periodic tasks."""
    
    _instance: Optional["SchedulerManager"] = None
    _scheduler: Optional[AsyncIOScheduler] = None
    
    def __new__(cls) -> "SchedulerManager":
        if cls._instance is None:
            cls._instance = super().__new__(cls)
        return cls._instance
    
    def __init__(self):
        if self._scheduler is None:
            self._scheduler = AsyncIOScheduler(timezone="Asia/Shanghai")
    
    @property
    def scheduler(self) -> AsyncIOScheduler:
        """Get the scheduler instance."""
        return self._scheduler
    
    def start(self) -> None:
        """Start the scheduler."""
        if not self._scheduler.running:
            self._scheduler.start()
            logger.info("Scheduler started")
    
    def shutdown(self, wait: bool = True) -> None:
        """Shutdown the scheduler.
        
        Args:
            wait: Whether to wait for running jobs to complete
        """
        if self._scheduler.running:
            self._scheduler.shutdown(wait=wait)
            logger.info("Scheduler shutdown")
    
    def add_job(
        self,
        func: Callable,
        trigger: str = "interval",
        job_id: Optional[str] = None,
        minutes: Optional[int] = None,
        hours: Optional[int] = None,
        days: Optional[int] = None,
        cron: Optional[dict[str, Any]] = None,
        run_date: Optional[datetime] = None,
        args: Optional[list] = None,
        kwargs: Optional[dict] = None,
        replace_existing: bool = True,
        **extra_trigger_args,
    ) -> str:
        """Add a scheduled job.
        
        Args:
            func: Callable to execute
            trigger: Trigger type ('interval', 'cron', 'date')
            job_id: Unique job identifier
            minutes: Interval in minutes
            hours: Interval in hours
            days: Interval in days
            cron: Cron expression dict (e.g., {"hour": 3, "minute": 30})
            run_date: One-time execution datetime
            args: Positional arguments for func
            kwargs: Keyword arguments for func
            replace_existing: Replace existing job with same ID
            **extra_trigger_args: Additional trigger arguments
        
        Returns:
            Job ID
        """
        if job_id is None:
            job_id = f"job_{func.__name__}_{datetime.now().timestamp()}"
        
        if trigger == "interval":
            trigger_obj = IntervalTrigger(
                minutes=minutes or 0,
                hours=hours or 0,
                days=days or 0,
                **extra_trigger_args,
            )
        elif trigger == "cron":
            trigger_obj = CronTrigger(**(cron or {}))
        elif trigger == "date":
            trigger_obj = DateTrigger(run_date=run_date)
        else:
            raise ValueError(f"Unknown trigger type: {trigger}")
        
        self._scheduler.add_job(
            func=func,
            trigger=trigger_obj,
            id=job_id,
            args=args or [],
            kwargs=kwargs or {},
            replace_existing=replace_existing,
        )
        
        logger.info(f"Job added: {job_id} with {trigger} trigger")
        return job_id
    
    def remove_job(self, job_id: str) -> None:
        """Remove a scheduled job.
        
        Args:
            job_id: Job identifier
        """
        self._scheduler.remove_job(job_id)
        logger.info(f"Job removed: {job_id}")
    
    def pause_job(self, job_id: str) -> None:
        """Pause a scheduled job."""
        self._scheduler.pause_job(job_id)
        logger.info(f"Job paused: {job_id}")
    
    def resume_job(self, job_id: str) -> None:
        """Resume a paused job."""
        self._scheduler.resume_job(job_id)
        logger.info(f"Job resumed: {job_id}")
    
    def get_jobs(self) -> list[Any]:
        """Get all scheduled jobs."""
        return self._scheduler.get_jobs()
    
    def get_job(self, job_id: str) -> Optional[Any]:
        """Get a specific job by ID."""
        return self._scheduler.get_job(job_id)
    
    def run_job(self, job_id: str) -> None:
        """Run a job immediately (outside its schedule).
        
        Args:
            job_id: Job identifier
        """
        job = self._scheduler.get_job(job_id)
        if job:
            job.modify(next_run_time=datetime.now())
            logger.info(f"Job triggered manually: {job_id}")
        else:
            logger.warning(f"Job not found: {job_id}")


def daily_task(hour: int = 0, minute: int = 0):
    """Decorator for daily scheduled tasks.
    
    Args:
        hour: Hour to run (0-23)
        minute: Minute to run (0-59)
    """
    def decorator(func: Callable) -> Callable:
        def wrapper(*args, **kwargs):
            return func(*args, **kwargs)
        
        scheduler = SchedulerManager()
        scheduler.add_job(
            func=func,
            trigger="cron",
            cron={"hour": hour, "minute": minute},
            job_id=f"daily_{func.__name__}",
        )
        
        return wrapper
    return decorator


def interval_task(minutes: int = 0, hours: int = 0, days: int = 0):
    """Decorator for interval-based scheduled tasks.
    
    Args:
        minutes: Interval in minutes
        hours: Interval in hours
        days: Interval in days
    """
    def decorator(func: Callable) -> Callable:
        scheduler = SchedulerManager()
        scheduler.add_job(
            func=func,
            trigger="interval",
            minutes=minutes,
            hours=hours,
            days=days,
            job_id=f"interval_{func.__name__}",
        )
        
        return func
    return decorator


# Global singleton instance
scheduler_manager = SchedulerManager()
