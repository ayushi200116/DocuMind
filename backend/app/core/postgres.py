from functools import lru_cache

from sqlalchemy import create_engine
from sqlalchemy.engine import Engine, make_url

from app.core.config import get_settings


@lru_cache
def get_postgres_engine() -> Engine:
    database_url = get_settings().database_url
    if not database_url:
        raise RuntimeError("PostgreSQL is not configured. Set DATABASE_URL in backend/.env.")

    url = make_url(database_url)
    if url.drivername in {"postgres", "postgresql"}:
        url = url.set(drivername="postgresql+psycopg")

    return create_engine(
        url,
        pool_pre_ping=True,
        connect_args={"sslmode": "require"},
    )