"""Real-time WebSocket infrastructure.

Connection manager allows authenticated clients to subscribe to topics:
* ``user.<user_id>``        – wallet updates, notifications, security
* ``admin.events``          – moderation feed (admin only)
* ``platform.status``       – maintenance / system status

The application publishes to the manager from the engine's EventBus
and wallet/ledger services.  No game-specific logic here.
"""
from __future__ import annotations

import asyncio
import logging
from collections import defaultdict
from typing import Any

from fastapi import WebSocket

logger = logging.getLogger(__name__)


class RealtimeManager:
    def __init__(self) -> None:
        self._topics: dict[str, set[WebSocket]] = defaultdict(set)
        self._lock = asyncio.Lock()

    async def connect(self, ws: WebSocket, topics: list[str]) -> None:
        await ws.accept()
        async with self._lock:
            for t in topics:
                self._topics[t].add(ws)

    async def disconnect(self, ws: WebSocket) -> None:
        async with self._lock:
            for subs in self._topics.values():
                subs.discard(ws)

    async def publish(self, topic: str, payload: dict[str, Any]) -> None:
        dead: list[WebSocket] = []
        subs = list(self._topics.get(topic, []))
        if not subs:
            return
        message = {"topic": topic, "payload": payload}
        for ws in subs:
            try:
                await ws.send_json(message)
            except Exception:
                dead.append(ws)
        if dead:
            async with self._lock:
                for ws in dead:
                    for s in self._topics.values():
                        s.discard(ws)


# Singleton
realtime = RealtimeManager()
