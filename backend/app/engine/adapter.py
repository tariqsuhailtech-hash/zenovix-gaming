"""Game Provider Adapter contract."""
from __future__ import annotations

from abc import ABC, abstractmethod
from typing import Any


class GameProviderAdapter(ABC):
    """Contract every game provider integration must implement.

    Implementations live OUTSIDE this module (in their own packages or
    micro-services) and register themselves via ``GameRegistry``.
    """

    #: Unique provider key, e.g. "internal", "evolution", "pragmatic"
    provider_key: str = "abstract"

    @abstractmethod
    async def init_session(
        self,
        *,
        user_id: str,
        game_slug: str,
        currency: str,
        client_meta: dict[str, Any],
    ) -> dict:
        """Open a play session and return adapter-specific session data."""

    @abstractmethod
    async def get_launch_url(self, session_id: str) -> str:
        """Return a launch URL or token the client should consume."""

    @abstractmethod
    async def on_event(self, session_id: str, event: dict[str, Any]) -> None:
        """Receive a webhook / streaming event from the provider."""

    @abstractmethod
    async def close_session(self, session_id: str) -> None:
        """Tear down the session."""
