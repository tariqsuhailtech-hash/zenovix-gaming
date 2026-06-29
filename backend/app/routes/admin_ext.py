"""Admin extension endpoints — feature flags, maintenance, permissions."""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException

from ..admin_ext import (
    PERMISSIONS,
    FeatureFlagService,
    MaintenanceService,
    has_permission,
)
from ..db import get_db
from ..security import require_admin, require_super_admin

router = APIRouter(prefix="/admin", tags=["admin"])


# ---------------------------------------------------------------------------
# Permissions matrix
# ---------------------------------------------------------------------------
@router.get("/permissions")
async def permissions(_admin: dict = Depends(require_admin)):
    return {"matrix": PERMISSIONS}


@router.get("/permissions/check")
async def check_permission(
    role: str, permission: str, _admin: dict = Depends(require_admin)
):
    return {"role": role, "permission": permission, "allowed": has_permission(role, permission)}


# ---------------------------------------------------------------------------
# Feature flags
# ---------------------------------------------------------------------------
@router.get("/feature-flags")
async def list_flags(_admin: dict = Depends(require_admin), db=Depends(get_db)):
    return {"items": await FeatureFlagService(db).list_all()}


@router.put("/feature-flags/{key}")
async def update_flag(
    key: str,
    payload: dict,
    admin: dict = Depends(require_super_admin),
    db=Depends(get_db),
):
    value = bool(payload.get("value"))
    return await FeatureFlagService(db).set(key, value, by=admin["id"])


# ---------------------------------------------------------------------------
# Maintenance mode
# ---------------------------------------------------------------------------
@router.get("/maintenance")
async def maintenance_status(db=Depends(get_db)):
    """Public on purpose — clients need to know when to render the banner."""
    return await MaintenanceService(db).status()


@router.put("/maintenance")
async def set_maintenance(
    payload: dict,
    admin: dict = Depends(require_super_admin),
    db=Depends(get_db),
):
    enabled = bool(payload.get("enabled"))
    return await MaintenanceService(db).set(
        enabled, payload.get("message"), by=admin["id"]
    )
