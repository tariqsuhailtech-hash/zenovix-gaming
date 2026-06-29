"""Referral + Commission + VIP + Achievement + Reward + Promotion-rule engines."""
from __future__ import annotations

import secrets
import string
from datetime import datetime, timezone
from typing import Any

from bson import ObjectId
from motor.motor_asyncio import AsyncIOMotorDatabase


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


# ---------------------------------------------------------------------------
# Referral Engine
# ---------------------------------------------------------------------------
class ReferralEngine:
    def __init__(self, db: AsyncIOMotorDatabase) -> None:
        self._db = db

    @staticmethod
    def _new_code() -> str:
        alphabet = string.ascii_uppercase + string.digits
        return "ZX-" + "".join(secrets.choice(alphabet) for _ in range(8))

    async def ensure_code(self, user_id: str) -> str:
        row = await self._db.referral_codes.find_one({"user_id": user_id})
        if row:
            return row["code"]
        code = self._new_code()
        await self._db.referral_codes.insert_one(
            {"user_id": user_id, "code": code, "created_at": _now()}
        )
        return code

    async def attribute(self, code: str, new_user_id: str) -> dict | None:
        owner = await self._db.referral_codes.find_one({"code": code})
        if not owner:
            return None
        if owner["user_id"] == new_user_id:
            return None
        await self._db.referrals.insert_one(
            {
                "referrer_id": owner["user_id"],
                "referee_id": new_user_id,
                "code": code,
                "status": "attributed",
                "created_at": _now(),
            }
        )
        return {"referrer_id": owner["user_id"]}

    async def list_for_user(self, user_id: str) -> dict:
        code = await self.ensure_code(user_id)
        referrals: list[dict] = []
        async for r in self._db.referrals.find({"referrer_id": user_id}):
            r["id"] = str(r.pop("_id"))
            referrals.append(r)
        return {"code": code, "referrals": referrals, "count": len(referrals)}


# ---------------------------------------------------------------------------
# Commission Engine
# ---------------------------------------------------------------------------
class CommissionEngine:
    """Pluggable commission rule store.

    A rule looks like:
        { "id": "default", "rate": 0.10, "applies_to": "deposit" }

    The engine **computes** payouts but never moves money on its own –
    that responsibility belongs to the LedgerService caller.
    """

    def __init__(self, db: AsyncIOMotorDatabase) -> None:
        self._db = db

    async def list_rules(self) -> list[dict]:
        rows: list[dict] = []
        async for r in self._db.commission_rules.find():
            r["id"] = str(r.pop("_id"))
            rows.append(r)
        return rows

    async def compute(self, applies_to: str, amount: float) -> float:
        rules = await self.list_rules()
        for rule in rules:
            if rule.get("applies_to") == applies_to and rule.get("active", True):
                return round(amount * float(rule["rate"]), 2)
        return 0.0


# ---------------------------------------------------------------------------
# VIP Tier Engine
# ---------------------------------------------------------------------------
TIERS = [
    {"name": "bronze", "points": 0, "cashback": 0.05},
    {"name": "silver", "points": 5_000, "cashback": 0.07},
    {"name": "gold", "points": 15_000, "cashback": 0.10},
    {"name": "platinum", "points": 50_000, "cashback": 0.15},
    {"name": "diamond", "points": 150_000, "cashback": 0.18},
    {"name": "obsidian", "points": 500_000, "cashback": 0.20},
]


class VipEngine:
    def __init__(self, db: AsyncIOMotorDatabase) -> None:
        self._db = db

    @staticmethod
    def tier_for(points: int) -> dict:
        current = TIERS[0]
        for t in TIERS:
            if points >= t["points"]:
                current = t
        return current

    async def add_points(self, user_id: str, points: int) -> dict:
        await self._db.vip_progress.update_one(
            {"user_id": user_id},
            {
                "$inc": {"points": points},
                "$set": {"updated_at": _now()},
                "$setOnInsert": {"created_at": _now()},
            },
            upsert=True,
        )
        return await self.progress(user_id)

    async def progress(self, user_id: str) -> dict:
        row = await self._db.vip_progress.find_one({"user_id": user_id})
        points = (row or {}).get("points", 0)
        tier = self.tier_for(points)
        # next tier
        next_tier = next((t for t in TIERS if t["points"] > points), None)
        await self._db.users.update_one(
            {"_id": ObjectId(user_id)},
            {"$set": {"vip_tier": tier["name"], "updated_at": _now()}},
        )
        return {
            "user_id": user_id,
            "points": points,
            "tier": tier,
            "next_tier": next_tier,
            "to_next": (next_tier["points"] - points) if next_tier else 0,
        }


# ---------------------------------------------------------------------------
# Achievement Engine
# ---------------------------------------------------------------------------
ACHIEVEMENTS = [
    {"id": "first_login", "title": "Welcome Aboard", "points": 50},
    {"id": "first_deposit", "title": "First Deposit", "points": 100},
    {"id": "kyc_verified", "title": "Identity Verified", "points": 200},
    {"id": "vip_silver", "title": "Silver Status", "points": 500},
    {"id": "vip_gold", "title": "Gold Status", "points": 1000},
    {"id": "vip_obsidian", "title": "Obsidian Elite", "points": 5000},
]


class AchievementEngine:
    def __init__(self, db: AsyncIOMotorDatabase) -> None:
        self._db = db

    async def grant(self, user_id: str, achievement_id: str) -> bool:
        meta = next((a for a in ACHIEVEMENTS if a["id"] == achievement_id), None)
        if not meta:
            return False
        existing = await self._db.user_achievements.find_one(
            {"user_id": user_id, "achievement_id": achievement_id}
        )
        if existing:
            return False
        await self._db.user_achievements.insert_one(
            {
                "user_id": user_id,
                "achievement_id": achievement_id,
                "points": meta["points"],
                "title": meta["title"],
                "granted_at": _now(),
            }
        )
        return True

    async def list_for_user(self, user_id: str) -> list[dict]:
        rows: list[dict] = []
        async for r in self._db.user_achievements.find({"user_id": user_id}):
            r["id"] = str(r.pop("_id"))
            rows.append(r)
        return rows


# ---------------------------------------------------------------------------
# Promotion Rule Engine
# ---------------------------------------------------------------------------
class PromotionRuleEngine:
    """Evaluates simple declarative rules against a context dict.

    A rule:
        {
          "id": "welcome",
          "active": true,
          "trigger": "user.registered",
          "match": {"country": ["US","CA"]},   # optional
          "reward": {"bonus_amount": 50, "currency": "USD"}
        }
    """

    def __init__(self, db: AsyncIOMotorDatabase) -> None:
        self._db = db

    async def list_rules(self) -> list[dict]:
        rows: list[dict] = []
        async for r in self._db.promotion_rules.find({"active": True}):
            r["id"] = str(r.pop("_id"))
            rows.append(r)
        return rows

    @staticmethod
    def _matches(rule: dict, context: dict) -> bool:
        match = rule.get("match") or {}
        for key, allowed in match.items():
            value = context.get(key)
            if isinstance(allowed, list):
                if value not in allowed:
                    return False
            elif value != allowed:
                return False
        return True

    async def evaluate(self, trigger: str, context: dict) -> list[dict]:
        rules = await self.list_rules()
        return [
            r
            for r in rules
            if r.get("trigger") == trigger and self._matches(r, context)
        ]
