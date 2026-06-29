"""Games catalogue (read-only foundation)."""
from fastapi import APIRouter, Depends, HTTPException, Query
from motor.motor_asyncio import AsyncIOMotorDatabase

from ..db import get_db

router = APIRouter(prefix="/games", tags=["games"])


def _serialize(doc: dict) -> dict:
    doc["id"] = str(doc.pop("_id"))
    return doc


@router.get("")
async def list_games(
    category: str | None = Query(None),
    provider: str | None = Query(None),
    featured: bool | None = Query(None),
    search: str | None = Query(None),
    limit: int = Query(50, le=200),
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    query: dict = {"status": "active"}
    if category and category != "All":
        query["category"] = category
    if provider and provider != "All Providers":
        query["provider"] = provider
    if featured is not None:
        query["featured"] = featured
    if search:
        query["title"] = {"$regex": search, "$options": "i"}

    rows = []
    async for doc in db.games.find(query).limit(limit):
        rows.append(_serialize(doc))
    return {"items": rows, "total": len(rows)}


@router.get("/{slug}")
async def get_game(slug: str, db: AsyncIOMotorDatabase = Depends(get_db)):
    doc = await db.games.find_one({"slug": slug})
    if not doc:
        raise HTTPException(status_code=404, detail="Game not found")
    return _serialize(doc)
