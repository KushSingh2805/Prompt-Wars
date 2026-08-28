import time
from collections import defaultdict
from collections.abc import AsyncGenerator
from functools import lru_cache

from fastapi import Header, HTTPException, Request
from sqlalchemy.ext.asyncio import AsyncSession

from src.core.config import Settings
from src.core.database import create_engine, create_session_factory


@lru_cache
def get_settings() -> Settings:
    return Settings()


@lru_cache
def _get_engine():
    settings = get_settings()
    return create_engine(settings)


def get_session_factory():
    return create_session_factory(_get_engine())


async def get_db() -> AsyncGenerator[AsyncSession, None]:
    factory = get_session_factory()
    async with factory() as session:
        yield session


async def verify_api_key(x_api_key: str = Header(alias="X-API-Key")) -> str:
    settings = get_settings()
    if not settings.api_key:
        raise HTTPException(
            status_code=503,
            detail="API key authentication not configured",
        )
    if x_api_key != settings.api_key:
        raise HTTPException(status_code=401, detail="Invalid API key")
    return x_api_key


class RateLimiter:
    def __init__(self, max_requests: int, window_seconds: int):
        self.max_requests = max_requests
        self.window_seconds = window_seconds
        self._requests: dict[str, list[float]] = defaultdict(list)

    def _client_id(self, request: Request) -> str:
        forwarded = request.headers.get("X-Forwarded-For")
        if forwarded:
            return forwarded.split(",")[0].strip()
        return request.client.host if request.client else "unknown"

    def is_allowed(self, request: Request) -> bool:
        client_id = self._client_id(request)
        now = time.time()
        cutoff = now - self.window_seconds
        self._requests[client_id] = [
            t for t in self._requests[client_id] if t > cutoff
        ]
        if len(self._requests[client_id]) >= self.max_requests:
            return False
        self._requests[client_id].append(now)
        return True


_api_limiter = RateLimiter(max_requests=60, window_seconds=60)
_llm_limiter = RateLimiter(max_requests=10, window_seconds=60)
_batch_limiter = RateLimiter(max_requests=5, window_seconds=60)


async def rate_limit_api(request: Request):
    if not _api_limiter.is_allowed(request):
        raise HTTPException(status_code=429, detail="Too many requests")


async def rate_limit_llm(request: Request):
    if not _llm_limiter.is_allowed(request):
        raise HTTPException(status_code=429, detail="Too many LLM requests")


async def rate_limit_batch(request: Request):
    if not _batch_limiter.is_allowed(request):
        raise HTTPException(status_code=429, detail="Too many batch requests")
