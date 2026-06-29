"""Health & liveness endpoints."""
from datetime import datetime, timezone

from fastapi import APIRouter

from ..config import settings

router = APIRouter(prefix="/health", tags=["platform"])


@router.get("")
async def health() -> dict:
    return {
        "status": "ok",
        "platform": settings.PLATFORM_NAME,
        "version": settings.PLATFORM_VERSION,
        "time": datetime.now(timezone.utc).isoformat(),
    }
