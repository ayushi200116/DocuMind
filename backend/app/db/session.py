from collections.abc import Generator

from fastapi import HTTPException
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.postgres import get_postgres_engine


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
            raise HTTPException(status_code=503, detail="Database operation failed.") from error