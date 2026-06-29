"""Wallet — READ-ONLY foundation. No financial calculations yet."""
from fastapi import APIRouter, Depends
from motor.motor_asyncio import AsyncIOMotorDatabase

from ..db import get_db
from ..security import get_current_user

router = APIRouter(prefix="/wallet", tags=["wallet"])


@router.get("")
async def my_wallet(
    user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    wallet = await db.wallets.find_one({"user_id": user["id"]})
    if wallet:
        wallet["id"] = str(wallet.pop("_id"))
    else:
        wallet = {
            "id": None,
            "user_id": user["id"],
            "primary_balance": 0.0,
            "bonus_balance": 0.0,
            "currency": "USD",
            "locked": False,
        }
    return wallet


@router.get("/transactions")
async def my_transactions(
    limit: int = 25,
    user: dict = Depends(get_current_user),
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    cursor = (
        db.transactions.find({"user_id": user["id"]})
        .sort("created_at", -1)
        .limit(min(limit, 100))
    )
    rows = []
    async for doc in cursor:
        doc["id"] = str(doc.pop("_id"))
        rows.append(doc)
    return {"items": rows, "total": len(rows)}
