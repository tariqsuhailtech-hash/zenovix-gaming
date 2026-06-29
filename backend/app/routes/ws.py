"""WebSocket endpoint for real-time updates."""
from __future__ import annotations

import jwt
from fastapi import APIRouter, Query, WebSocket, WebSocketDisconnect

from ..config import settings
from ..realtime import realtime

router = APIRouter(tags=["realtime"])


def _authenticate(token: str | None) -> dict | None:
    if not token:
        return None
    try:
        return jwt.decode(token, settings.JWT_SECRET, algorithms=[settings.JWT_ALGORITHM])
    except jwt.PyJWTError:
        return None


@router.websocket("/ws")
async def ws_endpoint(websocket: WebSocket, token: str | None = Query(default=None)):
    payload = _authenticate(token) or _authenticate(websocket.cookies.get("zen_access"))
    if not payload:
        await websocket.accept()
        await websocket.close(code=4401, reason="unauthenticated")
        return

    user_id = payload.get("sub")
    role = payload.get("role", "user")
    topics = [f"user.{user_id}", "platform.status"]
    if role in {"admin", "super_admin"}:
        topics.append("admin.events")

    await realtime.connect(websocket, topics)
    try:
        # Keep the connection alive; the server pushes events.  Incoming
        # messages are echoed back as ping/pong (foundation only).
        while True:
            msg = await websocket.receive_text()
            if msg == "ping":
                await websocket.send_text("pong")
    except WebSocketDisconnect:
        await realtime.disconnect(websocket)
