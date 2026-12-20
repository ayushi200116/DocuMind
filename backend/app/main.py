from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError

from app.api.auth import router as auth_router
from app.api.workspace import router as workspace_router
from app.core.config import get_settings
from app.core.postgres import get_postgres_engine

settings = get_settings()

app = FastAPI(title="DocuMind API", version="0.1.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_origin_regex=settings.cors_origin_regex,
    allow_credentials=True,
    allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
    allow_headers=["Authorization", "Content-Type"],
)
app.include_router(auth_router)
app.include_router(workspace_router)


@app.get("/api/v1/health", tags=["health"])
def health_check() -> dict[str, str]:
    return {"status": "ok", "service": "documind-api"}


@app.get("/api/v1/health/postgres", tags=["health"])
def postgres_health_check() -> dict[str, str]:
    try:
        with get_postgres_engine().connect() as connection:
            connection.execute(text("SELECT 1"))
    except RuntimeError as error:
        raise HTTPException(status_code=503, detail=str(error)) from error
    except SQLAlchemyError as error:
        raise HTTPException(
            status_code=503,
            detail="PostgreSQL is unreachable. Check DATABASE_URL and the database network settings.",
        ) from error

    return {"status": "ok", "service": "postgres"}