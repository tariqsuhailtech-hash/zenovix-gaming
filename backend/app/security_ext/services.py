"""Device fingerprinting + session management + IP intelligence + risk scoring.

These services share a small, simple data model so the foundation can
be wired into the existing auth layer in Phase 3.
"""
from __future__ import annotations

import hashlib
from datetime import datetime, timezone

from motor.motor_asyncio import AsyncIOMotorDatabase


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


# ---------------------------------------------------------------------------
# Devices
# ---------------------------------------------------------------------------
class DeviceService:
    def __init__(self, db: AsyncIOMotorDatabase) -> None:
        self._db = db

    @staticmethod
    def fingerprint(user_agent: str, ip: str) -> str:
        raw = f"{user_agent}|{ip}".encode()
        return hashlib.sha256(raw).hexdigest()[:32]

    async def touch(self, user_id: str, user_agent: str, ip: str) -> dict:
        fp = self.fingerprint(user_agent, ip)
        await self._db.devices.update_one(
            {"user_id": user_id, "fingerprint": fp},
            {
                "$set": {
                    "user_agent": user_agent,
                    "last_ip": ip,
                    "last_seen": _now(),
                },
                "$setOnInsert": {"first_seen": _now(), "trusted": False},
                "$inc": {"hits": 1},
            },
            upsert=True,
        )
        return {"fingerprint": fp}

    async def list_for_user(self, user_id: str) -> list[dict]:
        rows: list[dict] = []
        async for d in self._db.devices.find({"user_id": user_id}):
            d["id"] = str(d.pop("_id"))
            rows.append(d)
        return rows

    async def trust(self, user_id: str, fingerprint: str, trusted: bool) -> None:
        await self._db.devices.update_one(
            {"user_id": user_id, "fingerprint": fingerprint},
            {"$set": {"trusted": trusted, "updated_at": _now()}},
        )

    async def revoke(self, user_id: str, fingerprint: str) -> None:
        await self._db.devices.delete_one(
            {"user_id": user_id, "fingerprint": fingerprint}
        )


# ---------------------------------------------------------------------------
# Sessions (active JWT sessions = devices currently logged in)
# ---------------------------------------------------------------------------
class SessionService:
    def __init__(self, db: AsyncIOMotorDatabase) -> None:
        self._db = db

    async def register(
        self, user_id: str, fingerprint: str, jti: str, expires_at: str
    ) -> None:
        await self._db.user_sessions.insert_one(
            {
                "user_id": user_id,
                "fingerprint": fingerprint,
                "jti": jti,
                "expires_at": expires_at,
                "revoked": False,
                "created_at": _now(),
            }
        )

    async def list_for_user(self, user_id: str) -> list[dict]:
        rows: list[dict] = []
        async for s in self._db.user_sessions.find(
            {"user_id": user_id, "revoked": False}
        ).sort("created_at", -1):
            s["id"] = str(s.pop("_id"))
            rows.append(s)
        return rows

    async def revoke(self, user_id: str, jti: str) -> None:
        await self._db.user_sessions.update_one(
            {"user_id": user_id, "jti": jti},
            {"$set": {"revoked": True, "revoked_at": _now()}},
        )

    async def revoke_all(self, user_id: str, except_jti: str | None = None) -> int:
        q: dict = {"user_id": user_id, "revoked": False}
        if except_jti:
            q["jti"] = {"$ne": except_jti}
        res = await self._db.user_sessions.update_many(
            q, {"$set": {"revoked": True, "revoked_at": _now()}}
        )
        return res.modified_count


# ---------------------------------------------------------------------------
# Rate limiter (Mongo-backed fixed window)
# ---------------------------------------------------------------------------
class RateLimiter:
    """Pod-independent rate limiter using a fixed-window Mongo counter.

    Resolution: per-minute buckets keyed by (key, window_start).
    """

    def __init__(self, db: AsyncIOMotorDatabase) -> None:
        self._db = db

    async def check(self, key: str, limit: int, window_seconds: int = 60) -> tuple[bool, int]:
        now = datetime.now(timezone.utc)
        bucket = int(now.timestamp() // window_seconds)
        bucket_key = f"{key}:{bucket}"
        res = await self._db.rate_limits.find_one_and_update(
            {"key": bucket_key},
            {
                "$inc": {"count": 1},
                "$setOnInsert": {"expires_at": now.timestamp() + window_seconds},
            },
            upsert=True,
            return_document=True,
        )
        # Motor returns the updated doc when return_document=True
        count = (res or {}).get("count", 1)
        return count <= limit, count


# ---------------------------------------------------------------------------
# Risk scoring (rules-based foundation)
# ---------------------------------------------------------------------------
RISK_RULES: list[dict] = [
    {"id": "new_device", "score": 15},
    {"id": "ip_country_change", "score": 25},
    {"id": "high_velocity", "score": 30},
    {"id": "kyc_unverified", "score": 10},
    {"id": "manual_flag", "score": 50},
]


class RiskService:
    """Foundation: per-user risk score persisted in `risk_scores` collection."""

    def __init__(self, db: AsyncIOMotorDatabase) -> None:
        self._db = db

    async def score(self, user_id: str) -> dict:
        row = await self._db.risk_scores.find_one({"user_id": user_id})
        if not row:
            return {"user_id": user_id, "score": 0, "flags": []}
        row["id"] = str(row.pop("_id"))
        return row

    async def flag(self, user_id: str, rule_id: str, *, by: str | None = None) -> dict:
        rule = next((r for r in RISK_RULES if r["id"] == rule_id), None)
        if rule is None:
            raise ValueError(f"unknown risk rule {rule_id}")
        flag_doc = {
            "rule_id": rule_id,
            "score": rule["score"],
            "by": by,
            "at": _now(),
        }
        await self._db.risk_scores.update_one(
            {"user_id": user_id},
            {
                "$inc": {"score": rule["score"]},
                "$push": {"flags": flag_doc},
                "$set": {"updated_at": _now()},
                "$setOnInsert": {"created_at": _now()},
            },
            upsert=True,
        )
        return await self.score(user_id)

    async def clear(self, user_id: str) -> None:
        await self._db.risk_scores.update_one(
            {"user_id": user_id},
            {"$set": {"score": 0, "flags": [], "updated_at": _now()}},
            upsert=True,
        )


# ---------------------------------------------------------------------------
# IP intelligence stub (foundation)
# ---------------------------------------------------------------------------
class IpIntelligenceService:
    """Resolves IP metadata via a pluggable adapter.

    Phase 2 ships the in-process stub; Phase 3 will register a real
    MaxMind/IPinfo adapter through ``set_adapter``.
    """

    _adapter: "IpAdapter | None" = None

    @classmethod
    def set_adapter(cls, adapter: "IpAdapter") -> None:
        cls._adapter = adapter

    @classmethod
    async def lookup(cls, ip: str) -> dict:
        if cls._adapter is None:
            return {"ip": ip, "country": None, "asn": None, "proxy": False}
        return await cls._adapter.lookup(ip)


class IpAdapter:
    async def lookup(self, ip: str) -> dict:  # pragma: no cover - interface
        raise NotImplementedError
