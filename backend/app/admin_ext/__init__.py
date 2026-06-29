"""Admin extensions: permissions matrix, feature flags, maintenance mode."""
from __future__ import annotations

from datetime import datetime, timezone

from motor.motor_asyncio import AsyncIOMotorDatabase


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


# ---------------------------------------------------------------------------
# Permission Matrix
# ---------------------------------------------------------------------------
PERMISSIONS = {
    "user": [
        "self.read",
        "self.update",
        "wallet.read",
        "wallet.transact",
        "games.play",
        "promotions.claim",
    ],
    "admin": [
        "users.read",
        "users.update",
        "games.read",
        "games.update",
        "audit.read",
        "kyc.review",
        "risk.read",
        "feature_flags.read",
    ],
    "super_admin": [
        "*",  # wildcard
        "users.delete",
        "system.config",
        "feature_flags.write",
        "maintenance.toggle",
        "permissions.update",
    ],
}


def has_permission(role: str, permission: str) -> bool:
    perms = PERMISSIONS.get(role, [])
    if "*" in perms:
        return True
    if permission in perms:
        return True
    # admin inherits user, super_admin inherits admin
    if role == "admin":
        return permission in PERMISSIONS["user"]
    if role == "super_admin":
        return permission in PERMISSIONS["admin"] or permission in PERMISSIONS["user"]
    return False


# ---------------------------------------------------------------------------
# Feature Flags
# ---------------------------------------------------------------------------
DEFAULT_FLAGS = [
    {"key": "registration_enabled", "value": True, "description": "Public registration"},
    {"key": "deposits_enabled", "value": False, "description": "Real-money deposits"},
    {"key": "withdrawals_enabled", "value": False, "description": "Real-money withdrawals"},
    {"key": "live_chat", "value": True, "description": "Live chat widget"},
    {"key": "referrals_enabled", "value": True, "description": "Referral programme"},
    {"key": "achievements_enabled", "value": True, "description": "Achievements"},
    {"key": "two_factor_required_admin", "value": False, "description": "Force 2FA for admins"},
]


class FeatureFlagService:
    def __init__(self, db: AsyncIOMotorDatabase) -> None:
        self._db = db

    async def bootstrap(self) -> None:
        for f in DEFAULT_FLAGS:
            await self._db.feature_flags.update_one(
                {"key": f["key"]},
                {
                    "$setOnInsert": {
                        **f,
                        "created_at": _now(),
                        "updated_at": _now(),
                    }
                },
                upsert=True,
            )

    async def list_all(self) -> list[dict]:
        rows: list[dict] = []
        async for r in self._db.feature_flags.find().sort("key", 1):
            r["id"] = str(r.pop("_id"))
            rows.append(r)
        return rows

    async def get(self, key: str) -> bool:
        row = await self._db.feature_flags.find_one({"key": key})
        return bool(row and row.get("value"))

    async def set(self, key: str, value: bool, by: str | None = None) -> dict:
        await self._db.feature_flags.update_one(
            {"key": key},
            {
                "$set": {
                    "value": value,
                    "updated_at": _now(),
                    "updated_by": by,
                }
            },
            upsert=True,
        )
        row = await self._db.feature_flags.find_one({"key": key})
        row["id"] = str(row.pop("_id"))
        return row


# ---------------------------------------------------------------------------
# Maintenance Mode
# ---------------------------------------------------------------------------
class MaintenanceService:
    KEY = "_maintenance"

    def __init__(self, db: AsyncIOMotorDatabase) -> None:
        self._db = db

    async def status(self) -> dict:
        row = await self._db.system_config.find_one({"key": self.KEY})
        if not row:
            return {"enabled": False, "message": None}
        return {
            "enabled": bool(row.get("enabled")),
            "message": row.get("message"),
            "since": row.get("updated_at"),
        }

    async def set(self, enabled: bool, message: str | None, by: str) -> dict:
        await self._db.system_config.update_one(
            {"key": self.KEY},
            {
                "$set": {
                    "key": self.KEY,
                    "enabled": enabled,
                    "message": message,
                    "updated_by": by,
                    "updated_at": _now(),
                }
            },
            upsert=True,
        )
        return await self.status()
