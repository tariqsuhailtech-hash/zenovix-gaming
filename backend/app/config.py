"""Centralised configuration loaded from environment variables.

Single Responsibility: provide validated runtime config to the rest of
the platform.  Fails fast at boot if a required variable is missing.
"""
from __future__ import annotations

import os
from functools import lru_cache


class Settings:
    """Immutable runtime configuration."""

    # ---- Database --------------------------------------------------------
    MONGO_URL: str = os.environ["MONGO_URL"]
    DB_NAME: str = os.environ["DB_NAME"]

    # ---- Auth ------------------------------------------------------------
    JWT_SECRET: str = os.environ["JWT_SECRET"]
    JWT_ALGORITHM: str = "HS256"
    ACCESS_TOKEN_TTL_MINUTES: int = 15
    REFRESH_TOKEN_TTL_DAYS: int = 7

    # ---- Admin seeding ---------------------------------------------------
    ADMIN_EMAIL: str = os.environ.get("ADMIN_EMAIL", "admin@zenovix.com")
    ADMIN_PASSWORD: str = os.environ.get("ADMIN_PASSWORD", "ZenovixAdmin2026!")

    # ---- Frontend / CORS -------------------------------------------------
    FRONTEND_URL: str = os.environ.get("FRONTEND_URL", "http://localhost:3000")
    CORS_ORIGINS: list[str] = os.environ.get("CORS_ORIGINS", "*").split(",")

    # ---- Brand -----------------------------------------------------------
    PLATFORM_NAME: str = "Zenovix"
    PLATFORM_VERSION: str = "1.0.0-foundation"


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
