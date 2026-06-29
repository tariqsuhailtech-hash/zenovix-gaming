"""Wallet & ledger HTTP endpoints (Phase 2)."""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException

from ..db import get_db
from ..ledger.ledger import (
    LedgerService,
    TxPosting,
    TxType,
    WalletKind,
    bootstrap_user_wallets,
)
from ..security import get_current_user, require_admin

router = APIRouter(prefix="/ledger", tags=["ledger"])


@router.get("/wallets")
async def my_wallets(user: dict = Depends(get_current_user), db=Depends(get_db)):
    wallets = await bootstrap_user_wallets(db, user["id"])
    svc = LedgerService(db)
    out = {}
    for kind, w in wallets.items():
        out[kind] = await svc.get_balance(w["id"])
    return out


@router.get("/transactions")
async def my_transactions(
    limit: int = 50,
    user: dict = Depends(get_current_user),
    db=Depends(get_db),
):
    rows = await LedgerService(db).list_transactions(owner_id=user["id"], limit=limit)
    return {"items": rows, "total": len(rows)}


# ---------------------------------------------------------------------------
# Admin: post adjustment (the only mutating ledger endpoint exposed in Phase 2)
# ---------------------------------------------------------------------------
@router.post("/admin/adjust")
async def admin_adjust(
    payload: dict,
    admin: dict = Depends(require_admin),
    db=Depends(get_db),
):
    """Admin-only balance adjustment (audit-recorded).

    body = { user_id, kind: 'main'|'bonus'|'reward', amount, reason }
    """
    user_id = payload.get("user_id")
    kind = payload.get("kind", "main")
    amount = float(payload.get("amount", 0))
    reason = payload.get("reason", "manual adjustment")
    if not user_id or amount == 0:
        raise HTTPException(status_code=400, detail="user_id and non-zero amount required")

    wallets = await bootstrap_user_wallets(db, user_id)
    target = wallets.get(kind)
    if target is None:
        raise HTTPException(status_code=400, detail=f"unknown wallet kind {kind}")
    from ..ledger.ledger import LedgerLeg, ensure_house_wallet

    house = await ensure_house_wallet(db)
    if amount > 0:
        # money flow: house -> player
        legs = [
            LedgerLeg(wallet_id=house["id"], side="debit", amount=abs(amount)),
            LedgerLeg(wallet_id=target["id"], side="credit", amount=abs(amount)),
        ]
    else:
        # money flow: player -> house  (claw-back)
        legs = [
            LedgerLeg(wallet_id=target["id"], side="debit", amount=abs(amount)),
            LedgerLeg(wallet_id=house["id"], side="credit", amount=abs(amount)),
        ]
    posting = TxPosting(
        type=TxType.ADJUSTMENT,
        legs=legs,
        reference=admin["id"],
        description=reason,
        metadata={"admin_id": admin["id"], "admin_email": admin["email"]},
    )
    try:
        tx = await LedgerService(db).post(posting)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    return tx
