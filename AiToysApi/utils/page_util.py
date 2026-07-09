"""Universal pagination utility"""

from dataclasses import dataclass, field
from typing import Any, Generic, TypeVar, Sequence

from .response import success_response


T = TypeVar("T")


@dataclass
class PageResult(Generic[T]):
    """Pagination result container."""
    
    items: Sequence[T] = field(default_factory=list)
    total: int = 0
    page: int = 1
    page_size: int = 20
    total_pages: int = 0
    
    def __post_init__(self):
        if self.page_size > 0:
            self.total_pages = (self.total + self.page_size - 1) // self.page_size
    
    @property
    def has_next(self) -> bool:
        """Check if there is a next page."""
        return self.page < self.total_pages
    
    @property
    def has_prev(self) -> bool:
        """Check if there is a previous page."""
        return self.page > 1
    
    @property
    def offset(self) -> int:
        """Get the SQL offset value."""
        return (self.page - 1) * self.page_size
    
    @property
    def limit(self) -> int:
        """Get the SQL limit value."""
        return self.page_size
    
    def to_dict(self) -> dict[str, Any]:
        """Convert to dictionary."""
        return {
            "items": self.items if isinstance(self.items, list) else list(self.items),
            "total": self.total,
            "page": self.page,
            "page_size": self.page_size,
            "total_pages": self.total_pages,
            "has_next": self.has_next,
            "has_prev": self.has_prev,
        }


def paginate(
    items: Sequence[T],
    total: int,
    page: int = 1,
    page_size: int = 20,
) -> PageResult[T]:
    """Create a paginated result.
    
    Args:
        items: List of items for current page
        total: Total number of items
        page: Current page number (1-indexed)
        page_size: Number of items per page
    
    Returns:
        PageResult instance
    """
    return PageResult(
        items=items,
        total=total,
        page=max(1, page),
        page_size=min(max(1, page_size), 100),
    )


def paginated_response(
    items: list[Any],
    total: int,
    page: int = 1,
    page_size: int = 20,
    request_id: str | None = None,
) -> dict[str, Any]:
    """Create a paginated API response.
    
    Args:
        items: List of items for current page
        total: Total number of items
        page: Current page number
        page_size: Number of items per page
        request_id: Optional request ID
    
    Returns:
        API response dictionary with pagination info
    """
    page_result = paginate(items, total, page, page_size)
    return success_response(
        data=page_result.to_dict(),
        request_id=request_id,
    )


def parse_pagination_params(
    page: Any,
    page_size: Any,
    default_page: int = 1,
    default_page_size: int = 20,
    max_page_size: int = 100,
) -> tuple[int, int]:
    """Parse and validate pagination parameters.
    
    Args:
        page: Page number (may be string from request)
        page_size: Page size (may be string from request)
        default_page: Default page if invalid
        default_page_size: Default page size if invalid
        max_page_size: Maximum allowed page size
    
    Returns:
        Tuple of (page, page_size)
    """
    try:
        page = int(page) if page else default_page
        page = max(1, page)
    except (ValueError, TypeError):
        page = default_page
    
    try:
        page_size = int(page_size) if page_size else default_page_size
        page_size = max(1, min(page_size, max_page_size))
    except (ValueError, TypeError):
        page_size = default_page_size
    
    return page, page_size
