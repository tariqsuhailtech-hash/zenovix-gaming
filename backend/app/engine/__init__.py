"""Game Engine Foundation — provider adapters, session manager, event bus.

Architecture
============
* ``GameProviderAdapter``      – abstract contract every external/internal
  game provider must implement.  Adapters are *the* boundary between
  the platform and any game logic – the platform itself never runs RNG
  or settles plays.
* ``GameRegistry``             – plug-and-play lookup for adapters at
  runtime.  Future games register themselves at startup.
* ``GameSessionManager``       – per-player + per-game session lifecycle:
  open → active → closed.  Persists session metadata so multi-device
  resume is possible.
* ``EventBus``                 – async in-process pub/sub for game
  events.  Also persists to ``game_events`` so the audit trail and
  downstream analytics workers can replay history.
* ``GameLifecycleManager``     – orchestrates the full lifecycle hooks
  (``on_start`` / ``on_end`` / ``on_event``) and ties the session
  manager and event bus together.

No RNG / payout / bet computation lives here.
"""
from __future__ import annotations
