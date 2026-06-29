"""Payment endpoints (provider-agnostic adapter pattern)."""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException

from ..db import get_db
from ..payments import PaymentIntentState, PaymentRegistry, PaymentService
from ..security import get_current_user

router = APIRouter(prefix="/payments", tags=["payments"])


@router.get("/providers")
async def providers():
    return {"providers": PaymentRegistry.list_keys()}


@router.post("/intents")
async def create_intent(
    payload: dict,
    user: dict = Depends(get_current_user),
    db=Depends(get_db),
):
    try:
        return await PaymentService(db).create_intent(
            user_id=user["id"],
            amount=float(payload.get("amount", 0)),
            currency=payload.get("currency", "USD"),
            provider_key=payload.get("provider_key", "stub"),
            direction=payload.get("direction", "deposit"),
            metadata=payload.get("metadata") or {},
        )
    except (ValueError, KeyError) as exc:
        raise HTTPException(status_code=400, detail=str(exc))


@router.get("/intents/me")
async def my_intents(user: dict = Depends(get_current_user), db=Depends(get_db)):
    items = await PaymentService(db).list_for_user(user["id"])
    return {"items": items, "total": len(items)}


@router.post("/webhook/{provider_key}")
async def webhook(provider_key: str, payload: dict, db=Depends(get_db)):
    """Public webhook endpoint — each provider verifies its own signature
    inside ``reconcile_webhook`` before the result is acted upon."""
    try:
        adapter = PaymentRegistry.get(provider_key)
        normalised = await adapter.reconcile_webhook(payload)
    except KeyError as exc:
        raise HTTPException(status_code=404, detail=str(exc))
    return {"ok": True, "normalised": normalised}
