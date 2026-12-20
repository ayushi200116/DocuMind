import logging
from collections.abc import Generator

from fastapi import HTTPException
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.postgres import get_postgres_engine

logger = logging.getLogger(__name__)


def get_db() -> Generator[Session, None, None]:
    try:
        engine = get_postgres_engine()
    except RuntimeError as error:
        raise HTTPException(status_code=503, detail="Database is not configured.") from error

    with Session(engine) as session:
        try:
            yield session
        except SQLAlchemyError as error:
            session.rollback()
            original_error = getattr(error, "orig", None)
            diagnostic = getattr(original_error, "diag", None)
            sqlstate = (
                getattr(original_error, "sqlstate", None)
                or getattr(original_error, "pgcode", None)
                or getattr(diagnostic, "sqlstate", None)
            )
            primary_message = getattr(diagnostic, "message_primary", None)
            logger.error(
                "Database operation failed: %s (SQLSTATE: %s; database: %s)",
                type(error).__name__,
                sqlstate or "unknown",
                primary_message or "unavailable",
            )
            detail = "Database operation failed."
            if get_settings().app_env == "development":
                database_detail = f"; {primary_message[:240]}" if primary_message else ""
                detail = f"Database operation failed ({type(error).__name__}; SQLSTATE: {sqlstate or 'unavailable'}{database_detail})."
            raise HTTPException(status_code=503, detail=detail) from error