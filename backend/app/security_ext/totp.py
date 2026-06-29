"""TOTP-based 2FA enrolment & verification.

Scope (Phase 2 foundation):
* Generate per-user TOTP secret + provisioning URI (otpauth://)
* Verify a 6-digit code against the stored secret
* Enable / disable the factor on the user document

This module does NOT modify the existing JWT login flow.  Wiring 2FA
into login lives in Phase 3 (token-exchange protocol).
"""
from __future__ import annotations

from datetime import datetime, timezone

import pyotp
from bson import ObjectId
from motor.motor_asyncio import AsyncIOMotorDatabase


ISSUER = "Zenovix"


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


class TwoFactorService:
    def __init__(self, db: AsyncIOMotorDatabase) -> None:
        self._db = db

    async def enroll(self, user_id: str, email: str) -> dict:
        secret = pyotp.random_base32()
        await self._db.user_security.update_one(
            {"user_id": user_id},
            {
                "$set": {
                    "totp_secret": secret,
                    "totp_enabled": False,
                    "totp_enrolled_at": _now(),
                }
            },
            upsert=True,
        )
        uri = pyotp.totp.TOTP(secret).provisioning_uri(name=email, issuer_name=ISSUER)
        return {"otpauth_uri": uri, "secret": secret}

    async def verify(self, user_id: str, code: str) -> bool:
        row = await self._db.user_security.find_one({"user_id": user_id})
        if not row or not row.get("totp_secret"):
            return False
        return pyotp.TOTP(row["totp_secret"]).verify(code, valid_window=1)

    async def activate(self, user_id: str, code: str) -> bool:
        if not await self.verify(user_id, code):
            return False
        await self._db.user_security.update_one(
            {"user_id": user_id},
            {"$set": {"totp_enabled": True, "totp_activated_at": _now()}},
        )
        return True

    async def disable(self, user_id: str) -> None:
        await self._db.user_security.update_one(
            {"user_id": user_id},
            {"$set": {"totp_enabled": False, "totp_disabled_at": _now()}},
        )

    async def status(self, user_id: str) -> dict:
        row = await self._db.user_security.find_one({"user_id": user_id}) or {}
        return {
            "enrolled": bool(row.get("totp_secret")),
            "enabled": bool(row.get("totp_enabled")),
        }
