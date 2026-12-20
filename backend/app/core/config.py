from functools import lru_cache

from pydantic import AliasChoices, Field, SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    app_env: str = "development"
    api_cors_origins: str = "http://localhost:5173,http://127.0.0.1:5174"
    database_url: str = ""
    jwt_secret_key: str = Field(default="", validation_alias=AliasChoices("JWT_SECRET", "JWT_SECRET_KEY"))
    jwt_expire_minutes: int = Field(default=60, validation_alias=AliasChoices("JWT_EXPIRATION_MINUTES", "JWT_EXPIRE_MINUTES"))
    jwt_cookie_secure: bool = False
    llm_mode: str = "api"
    litellm_url: str = ""
    llm_model: str = "openai/gpt-oss-20b"
    llm_api_key: SecretStr = SecretStr("")
    embedding_model: str = "sentence-transformers/all-MiniLM-L6-v2"
    upload_directory: str = "uploads"

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    @property
    def cors_origins(self) -> list[str]:
        return [origin.strip() for origin in self.api_cors_origins.split(",") if origin.strip()]

    @property
    def cors_origin_regex(self) -> str | None:
        if self.app_env == "development":
            return r"^https?://(localhost|127\.0\.0\.1)(:\d+)?$"
        return None


@lru_cache
def get_settings() -> Settings:
    return Settings()