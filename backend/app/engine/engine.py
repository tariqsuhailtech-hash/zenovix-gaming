"""Registry + lifecycle + session manager + event bus."""
from __future__ import annotations

import asyncio
import logging
import uuid
from collections import defaultdict
from datetime import datetime, timezone
from typing import Any, Awaitable, Callable

from bson import ObjectId
from motor.motor_asyncio import AsyncIOMotorDatabase

from .adapter import GameProviderAdapter

logger = logging.getLogger(__name__)


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


# ---------------------------------------------------------------------------
# Registry
# ---------------------------------------------------------------------------
class GameRegistry:
    """Process-wide registry of provider adapters."""

    _adapters: dict[str, GameProviderAdapter] = {}

    @classmethod
    def register(cls, adapter: GameProviderAdapter) -> None:
        if adapter.provider_key in cls._adapters:
            logger.warning("overriding adapter %s", adapter.provider_key)
        cls._adapters[adapter.provider_key] = adapter

    @classmethod
    def get(cls, provider_key: str) -> GameProviderAdapter:
        if provider_key not in cls._adapters:
            raise KeyError(f"adapter '{provider_key}' not registered")
        return cls._adapters[provider_key]

    @classmethod
    def all(cls) -> list[str]:
        return list(cls._adapters.keys())


# ---------------------------------------------------------------------------
# Event Bus — async in-process pub/sub + Mongo persistence
# ---------------------------------------------------------------------------
EventHandler = Callable[[dict[str, Any]], Awaitable[None]]


class EventBus:
    def __init__(self, db: AsyncIOMotorDatabase) -> None:
        self._db = db
        self._subs: dict[str, list[EventHandler]] = defaultdict(list)

    def subscribe(self, topic: str, handler: EventHandler) -> None:
        self._subs[topic].append(handler)

    async def publish(self, topic: str, payload: dict[str, Any]) -> None:
        event = {
            "topic": topic,
            "payload": payload,
            "created_at": _now(),
        }
        await self._db.game_events.insert_one(event)
        # Fire handlers concurrently; never let one bad subscriber kill the bus
        await asyncio.gather(
            *(self._safe(h, payload) for h in self._subs.get(topic, [])),
            return_exceptions=True,
        )

    async def _safe(self, handler: EventHandler, payload: dict[str, Any]) -> None:
        try:
            await handler(payload)
        except Exception as exc:  # pragma: no cover - defensive
            logger.exception("event handler error: %s", exc)


# ---------------------------------------------------------------------------
# Session manager
# ---------------------------------------------------------------------------
class GameSessionManager:
    def __init__(self, db: AsyncIOMotorDatabase, bus: EventBus) -> None:
        self._db = db
        self._bus = bus

    async def open(
        self,
        *,
        user_id: str,
        game_slug: str,
        provider_key: str,
        currency: str = "USD",
        client_meta: dict[str, Any] | None = None,
    ) -> dict:
        adapter = GameRegistry.get(provider_key)
        session_id = str(uuid.uuid4())
        provider_session = await adapter.init_session(
            user_id=user_id,
            game_slug=game_slug,
            currency=currency,
            client_meta=client_meta or {},
        )
        doc = {
            "session_id": session_id,
            "user_id": user_id,
            "game_slug": game_slug,
            "provider_key": provider_key,
            "currency": currency,
            "state": "active",
            "provider_session": provider_session,
            "client_meta": client_meta or {},
            "created_at": _now(),
            "updated_at": _now(),
        }
        await self._db.game_sessions.insert_one(doc)
        await self._bus.publish(
            "game.session.opened",
            {"session_id": session_id, "user_id": user_id, "game_slug": game_slug},
        )
        doc.pop("_id", None)
        return doc

    async def close(self, session_id: str) -> None:
        doc = await self._db.game_sessions.find_one({"session_id": session_id})
        if not doc or doc.get("state") != "active":
            return
        adapter = GameRegistry.get(doc["provider_key"])
        await adapter.close_session(session_id)
        await self._db.game_sessions.update_one(
            {"session_id": session_id},
            {"$set": {"state": "closed", "updated_at": _now()}},
        )
        await self._bus.publish(
            "game.session.closed",
            {"session_id": session_id, "user_id": doc["user_id"]},
        )

    async def list_for_user(self, user_id: str, limit: int = 50) -> list[dict]:
        rows: list[dict] = []
        cursor = (
            self._db.game_sessions.find({"user_id": user_id})
            .sort("created_at", -1)
            .limit(limit)
        )
        async for doc in cursor:
            doc["id"] = str(doc.pop("_id"))
            rows.append(doc)
        return rows


# ---------------------------------------------------------------------------
# Lifecycle Manager  (high-level orchestrator)
# ---------------------------------------------------------------------------
class GameLifecycleManager:
    def __init__(
        self,
        sessions: GameSessionManager,
        bus: EventBus,
    ) -> None:
        self._sessions = sessions
        self._bus = bus

    @property
    def sessions(self) -> GameSessionManager:
        return self._sessions

    @property
    def bus(self) -> EventBus:
        return self._bus


# ---------------------------------------------------------------------------
# Default internal stub adapter (NO RNG, NO BET LOGIC — just plumbing)
# ---------------------------------------------------------------------------
class InternalStubAdapter(GameProviderAdapter):
    """Sentinel adapter used until real provider integrations land.

    It implements the contract so the platform can boot, but it
    performs no game logic – calls are no-ops returning placeholders.
    """

    provider_key = "internal"

    async def init_session(self, *, user_id, game_slug, currency, client_meta) -> dict:
        return {"placeholder": True, "user_id": user_id, "game_slug": game_slug}

    async def get_launch_url(self, session_id: str) -> str:
        return f"/games/launch/placeholder/{session_id}"

    async def on_event(self, session_id: str, event: dict) -> None:
        return None

    async def close_session(self, session_id: str) -> None:
        return None


# Singleton lifecycle manager (initialised on app startup)
_lifecycle: GameLifecycleManager | None = None


def init_engine(db: AsyncIOMotorDatabase) -> GameLifecycleManager:
    global _lifecycle
    if _lifecycle is None:
        bus = EventBus(db)
        sessions = GameSessionManager(db, bus)
        _lifecycle = GameLifecycleManager(sessions, bus)
        GameRegistry.register(InternalStubAdapter())
    return _lifecycle


def get_engine() -> GameLifecycleManager:
    if _lifecycle is None:
        raise RuntimeError("engine not initialised")
    return _lifecycle
