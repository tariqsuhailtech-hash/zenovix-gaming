"""Game engine endpoints: session lifecycle, provider listing."""
from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException

from ..db import get_db
from ..engine.engine import GameRegistry, get_engine
from ..security import get_current_user

router = APIRouter(prefix="/engine", tags=["engine"])


@router.get("/providers")
async def list_providers():
    return {"providers": GameRegistry.all()}


@router.post("/sessions")
async def open_session(
    payload: dict,
    user: dict = Depends(get_current_user),
    db=Depends(get_db),
):
    game_slug = payload.get("game_slug")
    provider_key = payload.get("provider_key", "internal")
    if not game_slug:
        raise HTTPException(status_code=400, detail="game_slug is required")
    game = await db.games.find_one({"slug": game_slug})
    if not game:
        raise HTTPException(status_code=404, detail="game not found")
    try:
        session = await get_engine().sessions.open(
            user_id=user["id"],
            game_slug=game_slug,
            provider_key=provider_key,
            currency=payload.get("currency", "USD"),
            client_meta=payload.get("client_meta") or {},
        )
    except KeyError as exc:
        raise HTTPException(status_code=400, detail=str(exc))
    return session


@router.delete("/sessions/{session_id}")
async def close_session(session_id: str, user: dict = Depends(get_current_user)):
    await get_engine().sessions.close(session_id)
    return {"ok": True}


@router.get("/sessions/me")
async def my_sessions(user: dict = Depends(get_current_user)):
    return {"items": await get_engine().sessions.list_for_user(user["id"])}
