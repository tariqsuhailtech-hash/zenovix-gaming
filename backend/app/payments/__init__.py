"""Payment Architecture — provider-agnostic adapter pattern.

The platform exposes a single ``PaymentService`` that delegates to
registered ``PaymentAdapter`` implementations.  Adding Stripe / PayPal
/ crypto / bank-wire later only requires registering a new adapter –
no business-logic changes.
"""
from __future__ import annotations

from abc import ABC, abstractmethod
from datetime import datetime, timezone
from enum import Enum

from motor.motor_asyncio import AsyncIOMotorDatabase


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


class PaymentIntentState(str, Enum):
    CREATED = "created"
    PROCESSING = "processing"
    SUCCEEDED = "succeeded"
    FAILED = "failed"
    CANCELLED = "cancelled"


# ---------------------------------------------------------------------------
# Adapter contract
# ---------------------------------------------------------------------------
class PaymentAdapter(ABC):
    provider_key: str = "abstract"
    supports_deposit: bool = True
    supports_withdrawal: bool = True

    @abstractmethod
    async def create_intent(
        self,
        *,
        user_id: str,
        amount: float,
        currency: str,
        direction: str,
        metadata: dict,
    ) -> dict:
        """Return provider-specific intent (id, client_secret, redirect_url…)."""

    @abstractmethod
    async def cancel_intent(self, intent_id: str) -> None: ...

    @abstractmethod
    async def reconcile_webhook(self, payload: dict) -> dict:
        """Map provider webhook → normalised event (intent_id, state)."""


# ---------------------------------------------------------------------------
# Registry
# ---------------------------------------------------------------------------
class PaymentRegistry:
    _adapters: dict[str, PaymentAdapter] = {}

    @classmethod
    def register(cls, adapter: PaymentAdapter) -> None:
        cls._adapters[adapter.provider_key] = adapter

    @classmethod
    def get(cls, provider_key: str) -> PaymentAdapter:
        if provider_key not in cls._adapters:
            raise KeyError(f"payment adapter '{provider_key}' not registered")
        return cls._adapters[provider_key]

    @classmethod
    def list_keys(cls) -> list[str]:
        return list(cls._adapters.keys())


# ---------------------------------------------------------------------------
# Stub adapter so the API is usable from day-one (no real money)
# ---------------------------------------------------------------------------
class StubPaymentAdapter(PaymentAdapter):
    provider_key = "stub"

    async def create_intent(self, **kwargs) -> dict:
        return {"intent_id": f"stub_{int(datetime.now(timezone.utc).timestamp())}"}

    async def cancel_intent(self, intent_id: str) -> None:
        return None

    async def reconcile_webhook(self, payload: dict) -> dict:
        return {
            "intent_id": payload.get("intent_id"),
            "state": payload.get("state", PaymentIntentState.SUCCEEDED.value),
        }


# ---------------------------------------------------------------------------
# Service
# ---------------------------------------------------------------------------
class PaymentService:
    def __init__(self, db: AsyncIOMotorDatabase) -> None:
        self._db = db

    async def create_intent(
        self,
        *,
        user_id: str,
        amount: float,
        currency: str,
        provider_key: str,
        direction: str,  # "deposit" | "withdrawal"
        metadata: dict | None = None,
    ) -> dict:
        if amount <= 0:
            raise ValueError("amount must be positive")
        if direction not in ("deposit", "withdrawal"):
            raise ValueError("direction must be deposit or withdrawal")
        adapter = PaymentRegistry.get(provider_key)
        provider_intent = await adapter.create_intent(
            user_id=user_id,
            amount=amount,
            currency=currency,
            direction=direction,
            metadata=metadata or {},
        )
        doc = {
            "user_id": user_id,
            "provider_key": provider_key,
            "direction": direction,
            "amount": amount,
            "currency": currency,
            "state": PaymentIntentState.CREATED.value,
            "provider_intent": provider_intent,
            "metadata": metadata or {},
            "created_at": _now(),
            "updated_at": _now(),
        }
        res = await self._db.payment_intents.insert_one(doc)
        doc["id"] = str(res.inserted_id)
        doc.pop("_id", None)
        return doc

    async def update_state(self, intent_db_id: str, state: PaymentIntentState) -> None:
        from bson import ObjectId

        await self._db.payment_intents.update_one(
            {"_id": ObjectId(intent_db_id)},
            {"$set": {"state": state.value, "updated_at": _now()}},
        )

    async def list_for_user(self, user_id: str, limit: int = 50) -> list[dict]:
        rows: list[dict] = []
        async for d in (
            self._db.payment_intents.find({"user_id": user_id})
            .sort("created_at", -1)
            .limit(limit)
        ):
            d["id"] = str(d.pop("_id"))
            rows.append(d)
        return rows


def bootstrap_payments() -> None:
    PaymentRegistry.register(StubPaymentAdapter())
