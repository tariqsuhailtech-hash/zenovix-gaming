"""Zenovix Core Platform — FastAPI entry point.

This module assembles the application by wiring up the foundation
components:

* Configuration (`app.config`)
* MongoDB lifecycle + bootstrap (`app.db`)
* Security primitives (`app.security`)
* API routers per domain (`app.routes.*`)

Every architectural concern is isolated in its own module so future
work (games, RNG, multiplayer, billing) plugs in without rewriting
this entry point.
"""
from __future__ import annotations

import logging
import os
from contextlib import asynccontextmanager
from pathlib import Path

from dotenv import load_dotenv

# ---- env must load before any app imports that read environment ----------
ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

from fastapi import APIRouter, FastAPI, Request  # noqa: E402
from fastapi.exceptions import RequestValidationError  # noqa: E402
from fastapi.responses import JSONResponse  # noqa: E402
from starlette.exceptions import HTTPException as StarletteHTTPException  # noqa: E402
from starlette.middleware.cors import CORSMiddleware  # noqa: E402

from app.config import settings  # noqa: E402
from app.db import (  # noqa: E402
    close_db,
    ensure_indexes,
    init_db,
    seed_admin,
    seed_demo_games,
    seed_demo_promotions,
)
from app.routes import (  # noqa: E402
    admin,
    auth,
    games,
    health,
    notifications,
    promotions,
    users,
    wallet,
)

# ---------------------------------------------------------------------------
# Logging
# ---------------------------------------------------------------------------
logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s %(levelname)-5s [%(name)s] %(message)s",
)
logger = logging.getLogger("zenovix")


# ---------------------------------------------------------------------------
# Lifespan
# ---------------------------------------------------------------------------
@asynccontextmanager
async def lifespan(app: FastAPI):
    db = init_db()
    await ensure_indexes(db)
    await seed_admin(db)
    await seed_demo_games(db)
    await seed_demo_promotions(db)
    logger.info(
        "Zenovix Core Platform v%s ready", settings.PLATFORM_VERSION
    )
    yield
    await close_db()


# ---------------------------------------------------------------------------
# App
# ---------------------------------------------------------------------------
app = FastAPI(
    title="Zenovix Core Platform API",
    version=settings.PLATFORM_VERSION,
    docs_url="/api/docs",
    redoc_url="/api/redoc",
    openapi_url="/api/openapi.json",
    lifespan=lifespan,
)

# Global API router carrying the /api prefix
api_router = APIRouter(prefix="/api")
api_router.include_router(health.router)
api_router.include_router(auth.router)
api_router.include_router(users.router)
api_router.include_router(wallet.router)
api_router.include_router(games.router)
api_router.include_router(promotions.router)
api_router.include_router(notifications.router)
api_router.include_router(admin.router)


@api_router.get("/")
async def root():
    return {
        "platform": settings.PLATFORM_NAME,
        "version": settings.PLATFORM_VERSION,
        "ok": True,
    }


app.include_router(api_router)

# ---------------------------------------------------------------------------
# CORS
# ---------------------------------------------------------------------------
origins = [o for o in settings.CORS_ORIGINS if o]
if settings.FRONTEND_URL and settings.FRONTEND_URL not in origins:
    origins.append(settings.FRONTEND_URL)
# Allow regex for emergent preview subdomains
app.add_middleware(
    CORSMiddleware,
    allow_origins=origins,
    allow_origin_regex=r"https://.*\.preview\.emergentagent\.com",
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


# ---------------------------------------------------------------------------
# Error envelope
# ---------------------------------------------------------------------------
@app.exception_handler(StarletteHTTPException)
async def http_exception_handler(_request: Request, exc: StarletteHTTPException):
    return JSONResponse(
        status_code=exc.status_code,
        content={"ok": False, "detail": exc.detail},
    )


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(_request: Request, exc: RequestValidationError):
    msg = "; ".join(
        f"{'.'.join(str(p) for p in err.get('loc', []))}: {err.get('msg', '')}"
        for err in exc.errors()
    )
    return JSONResponse(
        status_code=422,
        content={"ok": False, "detail": msg or "Validation error"},
    )
