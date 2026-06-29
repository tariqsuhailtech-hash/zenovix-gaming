"""Promotions read-only endpoints."""
from fastapi import APIRouter, Depends
from motor.motor_asyncio import AsyncIOMotorDatabase

from ..db import get_db

router = APIRouter(prefix="/promotions", tags=["promotions"])


@router.get("")
async def list_promotions(
    category: str | None = None,
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    query: dict = {"active": True}
    if category and category != "All":
        query["category"] = category
    rows = []
    async for doc in db.promotions.find(query):
        doc["id"] = str(doc.pop("_id"))
        rows.append(doc)
    return {"items": rows, "total": len(rows)}
