"""Security extension endpoints — 2FA, KYC, devices, sessions, risk."""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException

from ..db import get_db
from ..security import get_current_user, require_admin
from ..security_ext.kyc import KycService, KycState
from ..security_ext.services import (
    DeviceService,
    RiskService,
    SessionService,
)
from ..security_ext.totp import TwoFactorService

router = APIRouter(prefix="/security", tags=["security"])


# ---------------------------------------------------------------------------
# 2FA TOTP
# ---------------------------------------------------------------------------
@router.get("/2fa/status")
async def totp_status(user: dict = Depends(get_current_user), db=Depends(get_db)):
    return await TwoFactorService(db).status(user["id"])


@router.post("/2fa/enroll")
async def totp_enroll(user: dict = Depends(get_current_user), db=Depends(get_db)):
    return await TwoFactorService(db).enroll(user["id"], user["email"])


@router.post("/2fa/activate")
async def totp_activate(
    payload: dict,
    user: dict = Depends(get_current_user),
    db=Depends(get_db),
):
    code = (payload or {}).get("code", "")
    if not await TwoFactorService(db).activate(user["id"], code):
        raise HTTPException(status_code=400, detail="invalid TOTP code")
    return {"ok": True}


@router.post("/2fa/disable")
async def totp_disable(user: dict = Depends(get_current_user), db=Depends(get_db)):
    await TwoFactorService(db).disable(user["id"])
    return {"ok": True}


# ---------------------------------------------------------------------------
# KYC
# ---------------------------------------------------------------------------
@router.get("/kyc/me")
async def kyc_status(user: dict = Depends(get_current_user), db=Depends(get_db)):
    return await KycService(db).status(user["id"])


@router.post("/kyc/submit")
async def kyc_submit(
    payload: dict,
    user: dict = Depends(get_current_user),
    db=Depends(get_db),
):
    documents = payload.get("documents") or []
    if not isinstance(documents, list) or not documents:
        raise HTTPException(status_code=400, detail="documents list is required")
    return await KycService(db).submit(user["id"], documents)


@router.get("/kyc/queue")
async def kyc_queue(admin: dict = Depends(require_admin), db=Depends(get_db)):
    items = await KycService(db).queue()
    return {"items": items, "total": len(items)}


@router.post("/kyc/{user_id}/review")
async def kyc_review(
    user_id: str,
    payload: dict,
    admin: dict = Depends(require_admin),
    db=Depends(get_db),
):
    try:
        new_state = KycState(payload.get("state"))
    except ValueError:
        raise HTTPException(status_code=400, detail="invalid state")
    try:
        return await KycService(db).transition(
            user_id, new_state, reviewer_id=admin["id"], note=payload.get("note", "")
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


# ---------------------------------------------------------------------------
# Devices & Sessions
# ---------------------------------------------------------------------------
@router.get("/devices")
async def my_devices(user: dict = Depends(get_current_user), db=Depends(get_db)):
    return {"items": await DeviceService(db).list_for_user(user["id"])}


@router.post("/devices/{fingerprint}/trust")
async def trust_device(
    fingerprint: str,
    payload: dict | None = None,
    user: dict = Depends(get_current_user),
    db=Depends(get_db),
):
    trusted = bool((payload or {}).get("trusted", True))
    await DeviceService(db).trust(user["id"], fingerprint, trusted)
    return {"ok": True}


@router.delete("/devices/{fingerprint}")
async def revoke_device(
    fingerprint: str,
    user: dict = Depends(get_current_user),
    db=Depends(get_db),
):
    await DeviceService(db).revoke(user["id"], fingerprint)
    return {"ok": True}


@router.get("/sessions")
async def my_sessions(user: dict = Depends(get_current_user), db=Depends(get_db)):
    return {"items": await SessionService(db).list_for_user(user["id"])}


# ---------------------------------------------------------------------------
# Risk (admin)
# ---------------------------------------------------------------------------
@router.get("/risk/{user_id}")
async def user_risk(
    user_id: str, admin: dict = Depends(require_admin), db=Depends(get_db)
):
    return await RiskService(db).score(user_id)


@router.post("/risk/{user_id}/flag")
async def flag_user(
    user_id: str,
    payload: dict,
    admin: dict = Depends(require_admin),
    db=Depends(get_db),
):
    try:
        return await RiskService(db).flag(
            user_id, payload.get("rule_id", "manual_flag"), by=admin["id"]
        )
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@router.post("/risk/{user_id}/clear")
async def clear_risk(
    user_id: str, admin: dict = Depends(require_admin), db=Depends(get_db)
):
    await RiskService(db).clear(user_id)
    return {"ok": True}
