"""KYC state machine + document submission.

Document file *storage* itself is delegated to an object-storage
adapter (see ``/app/backend/app/payments``-style adapter pattern).
For Phase 2 we persist the metadata + a reference string – the actual
upload route is added in Phase 3.
"""
from __future__ import annotations

from datetime import datetime, timezone
from enum import Enum

from bson import ObjectId
from motor.motor_asyncio import AsyncIOMotorDatabase


class KycState(str, Enum):
    PENDING = "pending"
    SUBMITTED = "submitted"
    UNDER_REVIEW = "under_review"
    VERIFIED = "verified"
    REJECTED = "rejected"


VALID_TRANSITIONS = {
    KycState.PENDING: {KycState.SUBMITTED},
    KycState.SUBMITTED: {KycState.UNDER_REVIEW, KycState.REJECTED},
    KycState.UNDER_REVIEW: {KycState.VERIFIED, KycState.REJECTED},
    KycState.REJECTED: {KycState.SUBMITTED},
    KycState.VERIFIED: set(),
}


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


class KycService:
    def __init__(self, db: AsyncIOMotorDatabase) -> None:
        self._db = db

    async def submit(self, user_id: str, documents: list[dict]) -> dict:
        await self._db.kyc_records.update_one(
            {"user_id": user_id},
            {
                "$set": {
                    "state": KycState.SUBMITTED.value,
                    "documents": documents,
                    "submitted_at": _now(),
                    "updated_at": _now(),
                }
            },
            upsert=True,
        )
        await self._db.users.update_one(
            {"_id": ObjectId(user_id)},
            {"$set": {"kyc_status": KycState.SUBMITTED.value, "updated_at": _now()}},
        )
        return await self.status(user_id)

    async def transition(
        self, user_id: str, new_state: KycState, *, reviewer_id: str, note: str = ""
    ) -> dict:
        row = await self._db.kyc_records.find_one({"user_id": user_id})
        current = KycState(row.get("state", "pending")) if row else KycState.PENDING
        if new_state not in VALID_TRANSITIONS[current]:
            raise ValueError(f"invalid transition {current} -> {new_state}")
        await self._db.kyc_records.update_one(
            {"user_id": user_id},
            {
                "$set": {
                    "state": new_state.value,
                    "reviewer_id": reviewer_id,
                    "review_note": note,
                    "updated_at": _now(),
                },
                "$push": {
                    "history": {
                        "from": current.value,
                        "to": new_state.value,
                        "reviewer_id": reviewer_id,
                        "note": note,
                        "at": _now(),
                    }
                },
            },
            upsert=True,
        )
        await self._db.users.update_one(
            {"_id": ObjectId(user_id)},
            {"$set": {"kyc_status": new_state.value, "updated_at": _now()}},
        )
        return await self.status(user_id)

    async def status(self, user_id: str) -> dict:
        row = await self._db.kyc_records.find_one({"user_id": user_id})
        if not row:
            return {"user_id": user_id, "state": KycState.PENDING.value}
        row["id"] = str(row.pop("_id"))
        return row

    async def queue(self, limit: int = 100) -> list[dict]:
        rows: list[dict] = []
        cursor = (
            self._db.kyc_records.find(
                {"state": {"$in": [KycState.SUBMITTED.value, KycState.UNDER_REVIEW.value]}}
            )
            .sort("submitted_at", 1)
            .limit(limit)
        )
        async for doc in cursor:
            doc["id"] = str(doc.pop("_id"))
            rows.append(doc)
        return rows
