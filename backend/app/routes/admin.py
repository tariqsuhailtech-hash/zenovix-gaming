"""Admin endpoints — gated by RBAC."""
from datetime import datetime, timezone

from fastapi import APIRouter, Depends, Query, Request
from motor.motor_asyncio import AsyncIOMotorDatabase

from ..db import get_db
from ..security import require_admin

router = APIRouter(prefix="/admin", tags=["admin"])


# ---------------------------------------------------------------------------
# Dashboard summary
# ---------------------------------------------------------------------------
@router.get("/stats")
async def stats(
    _admin: dict = Depends(require_admin),
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    users_total = await db.users.count_documents({})
    games_total = await db.games.count_documents({})
    promos_active = await db.promotions.count_documents({"active": True})
    audit_today = await db.audit_logs.count_documents(
        {
            "created_at": {
                "$gte": datetime.now(timezone.utc)
                .replace(hour=0, minute=0, second=0, microsecond=0)
                .isoformat()
            }
        }
    )
    return {
        "users_total": users_total,
        "games_total": games_total,
        "promotions_active": promos_active,
        "audit_today": audit_today,
        "system_status": "operational",
    }


# ---------------------------------------------------------------------------
# Players
# ---------------------------------------------------------------------------
@router.get("/players")
async def list_players(
    search: str | None = Query(None),
    limit: int = Query(50, le=200),
    _admin: dict = Depends(require_admin),
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    query: dict = {}
    if search:
        query["$or"] = [
            {"email": {"$regex": search, "$options": "i"}},
            {"username": {"$regex": search, "$options": "i"}},
        ]
    rows = []
    async for doc in db.users.find(query).sort("created_at", -1).limit(limit):
        doc["id"] = str(doc.pop("_id"))
        doc.pop("password_hash", None)
        rows.append(doc)
    return {"items": rows, "total": len(rows)}


# ---------------------------------------------------------------------------
# Games (basic admin listing)
# ---------------------------------------------------------------------------
@router.get("/games")
async def admin_list_games(
    _admin: dict = Depends(require_admin),
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    rows = []
    async for doc in db.games.find().sort("created_at", -1):
        doc["id"] = str(doc.pop("_id"))
        rows.append(doc)
    return {"items": rows, "total": len(rows)}


# ---------------------------------------------------------------------------
# Audit log
# ---------------------------------------------------------------------------
@router.get("/audit")
async def list_audit(
    limit: int = Query(100, le=500),
    request: Request = None,
    admin: dict = Depends(require_admin),
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    xf = request.headers.get("x-forwarded-for", "") if request else ""
    ip = (xf.split(",")[0].strip() if xf else
          (request.client.host if request and request.client else None))
    await db.audit_logs.insert_one(
        {
            "actor_id": admin["id"],
            "actor_email": admin["email"],
            "action": "admin.view_audit",
            "resource": "audit_log",
            "resource_id": None,
            "ip": ip,
            "user_agent": request.headers.get("user-agent") if request else None,
            "metadata": {},
            "created_at": datetime.now(timezone.utc).isoformat(),
        }
    )
    rows = []
    async for doc in db.audit_logs.find().sort("created_at", -1).limit(limit):
        doc["id"] = str(doc.pop("_id"))
        rows.append(doc)
    return {"items": rows, "total": len(rows)}
