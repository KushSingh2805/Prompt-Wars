from sqlalchemy.ext.asyncio import AsyncSession, async_sessionmaker, create_async_engine
from sqlalchemy.orm import DeclarativeBase

from src.core.config import Settings


class Base(DeclarativeBase):
    pass


def create_engine(settings: Settings):
    kwargs: dict = {"echo": False}
    if not settings.database_url.startswith("sqlite"):
        kwargs["pool_size"] = 10
    return create_async_engine(settings.database_url, **kwargs)


def create_session_factory(engine) -> async_sessionmaker[AsyncSession]:
    return async_sessionmaker(engine, class_=AsyncSession, expire_on_commit=False)
