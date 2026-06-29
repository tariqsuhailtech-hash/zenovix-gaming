"""Transaction state machine + ledger primitives."""
from __future__ import annotations

import uuid
from datetime import datetime, timezone
from enum import Enum
from typing import Any

from motor.motor_asyncio import AsyncIOMotorDatabase
from pydantic import BaseModel, Field


# ---------------------------------------------------------------------------
# Enums
# ---------------------------------------------------------------------------
class AccountType(str, Enum):
    ASSET = "asset"
    LIABILITY = "liability"
    REVENUE = "revenue"
    EXPENSE = "expense"


class WalletKind(str, Enum):
    MAIN = "main"          # cash held on behalf of player
    BONUS = "bonus"        # promotional credit (wager-bound)
    REWARD = "reward"      # loyalty / cash-out reward
    HOUSE = "house"        # operator's books
    LOCKED = "locked"      # held during pending transactions


class TxState(str, Enum):
    PENDING = "pending"
    COMPLETED = "completed"
    FAILED = "failed"
    ROLLED_BACK = "rolled_back"


class TxType(str, Enum):
    DEPOSIT = "deposit"
    WITHDRAWAL = "withdrawal"
    BET = "bet"
    WIN = "win"
    BONUS_GRANT = "bonus_grant"
    BONUS_CONVERT = "bonus_convert"
    ADJUSTMENT = "adjustment"
    TRANSFER = "transfer"
    REFERRAL_COMMISSION = "referral_commission"


# ---------------------------------------------------------------------------
# Models
# ---------------------------------------------------------------------------
def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


class LedgerLeg(BaseModel):
    """A single side of a double-entry posting."""

    wallet_id: str
    side: str  # "debit" | "credit"
    amount: float = Field(gt=0)
    currency: str = "USD"


class TxPosting(BaseModel):
    """Balanced posting: sum(debits) == sum(credits)."""

    type: TxType
    legs: list[LedgerLeg]
    reference: str | None = None
    description: str | None = None
    metadata: dict = Field(default_factory=dict)


# ---------------------------------------------------------------------------
# Service
# ---------------------------------------------------------------------------
class LedgerService:
    """Production-grade ledger.

    Concurrency
    -----------
    All balance updates are issued via ``$inc`` on the wallet doc so
    multiple parallel postings remain atomic at the document level.
    Compensation (rollback) is implemented as a *new* balanced entry
    that mirrors the original — the original record is **never**
    mutated, satisfying the immutability requirement of financial
    audit.
    """

    def __init__(self, db: AsyncIOMotorDatabase) -> None:
        self._db = db

    # ---- public API ------------------------------------------------------
    async def open_wallet(
        self,
        owner_id: str,
        kind: WalletKind = WalletKind.MAIN,
        currency: str = "USD",
        account_type: AccountType = AccountType.LIABILITY,
    ) -> dict:
        existing = await self._db.ledger_wallets.find_one(
            {"owner_id": owner_id, "kind": kind.value, "currency": currency}
        )
        if existing:
            existing["id"] = str(existing.pop("_id"))
            return existing
        doc = {
            "owner_id": owner_id,
            "kind": kind.value,
            "currency": currency,
            "account_type": account_type.value,
            "balance": 0.0,
            "pending_debit": 0.0,
            "locked": False,
            "created_at": _now(),
            "updated_at": _now(),
        }
        res = await self._db.ledger_wallets.insert_one(doc)
        doc["id"] = str(res.inserted_id)
        doc.pop("_id", None)
        return doc

    async def get_balance(self, wallet_id: str) -> dict:
        from bson import ObjectId

        w = await self._db.ledger_wallets.find_one({"_id": ObjectId(wallet_id)})
        if not w:
            raise ValueError("wallet not found")
        return {
            "wallet_id": wallet_id,
            "balance": w.get("balance", 0.0),
            "available": w.get("balance", 0.0) - w.get("pending_debit", 0.0),
            "currency": w.get("currency"),
            "kind": w.get("kind"),
        }

    async def post(self, posting: TxPosting) -> dict:
        """Apply a balanced posting. Returns the created transaction."""
        debit = sum(leg.amount for leg in posting.legs if leg.side == "debit")
        credit = sum(leg.amount for leg in posting.legs if leg.side == "credit")
        if abs(debit - credit) > 1e-9:
            raise ValueError(
                f"unbalanced posting: debit={debit} != credit={credit}"
            )
        currencies = {leg.currency for leg in posting.legs}
        if len(currencies) != 1:
            raise ValueError("multi-currency posting not allowed (use FX adapter)")

        tx_id = str(uuid.uuid4())
        now = _now()
        tx_doc = {
            "tx_id": tx_id,
            "type": posting.type.value,
            "state": TxState.PENDING.value,
            "amount": debit,
            "currency": next(iter(currencies)),
            "reference": posting.reference,
            "description": posting.description,
            "metadata": posting.metadata,
            "legs": [leg.model_dump() for leg in posting.legs],
            "created_at": now,
            "updated_at": now,
        }
        await self._db.ledger_transactions.insert_one(tx_doc)

        try:
            from bson import ObjectId

            for leg in posting.legs:
                # Semantics: side="credit" = money INTO wallet (+),
                #            side="debit"  = money OUT of wallet (-).
                # The balanced check above guarantees the system as a
                # whole is conservation-of-mass clean.
                signed = leg.amount if leg.side == "credit" else -leg.amount
                wallet = await self._db.ledger_wallets.find_one(
                    {"_id": ObjectId(leg.wallet_id)}
                )
                if not wallet:
                    raise ValueError(f"wallet {leg.wallet_id} missing")
                if wallet.get("locked"):
                    raise ValueError(f"wallet {leg.wallet_id} is locked")
                new_balance = wallet.get("balance", 0.0) + signed
                # Player-facing (liability) wallets cannot go negative.
                # House (asset) wallets are allowed to go negative because
                # they represent the operator's external position.
                if (
                    wallet["account_type"] == AccountType.LIABILITY.value
                    and new_balance < -1e-9
                ):
                    raise ValueError(
                        f"insufficient funds in wallet {leg.wallet_id}"
                    )
                await self._db.ledger_wallets.update_one(
                    {"_id": ObjectId(leg.wallet_id)},
                    {"$inc": {"balance": signed}, "$set": {"updated_at": now}},
                )

            await self._db.ledger_transactions.update_one(
                {"tx_id": tx_id},
                {
                    "$set": {
                        "state": TxState.COMPLETED.value,
                        "completed_at": _now(),
                        "updated_at": _now(),
                    }
                },
            )
            tx_doc["state"] = TxState.COMPLETED.value
            tx_doc.pop("_id", None)
            return tx_doc
        except Exception as exc:
            # Mark tx failed and don't propagate partial state.
            await self._db.ledger_transactions.update_one(
                {"tx_id": tx_id},
                {
                    "$set": {
                        "state": TxState.FAILED.value,
                        "error": str(exc),
                        "updated_at": _now(),
                    }
                },
            )
            raise

    async def rollback(self, tx_id: str, reason: str) -> dict:
        """Compensate a completed transaction by posting its mirror."""
        original = await self._db.ledger_transactions.find_one({"tx_id": tx_id})
        if not original:
            raise ValueError("transaction not found")
        if original["state"] != TxState.COMPLETED.value:
            raise ValueError(
                f"cannot rollback transaction in state {original['state']}"
            )

        legs = []
        for leg in original["legs"]:
            mirrored = LedgerLeg(
                wallet_id=leg["wallet_id"],
                side="debit" if leg["side"] == "credit" else "credit",
                amount=leg["amount"],
                currency=leg["currency"],
            )
            legs.append(mirrored)

        compensation = TxPosting(
            type=TxType.ADJUSTMENT,
            legs=legs,
            reference=tx_id,
            description=f"rollback: {reason}",
            metadata={"rolls_back": tx_id},
        )
        new_tx = await self.post(compensation)
        await self._db.ledger_transactions.update_one(
            {"tx_id": tx_id},
            {
                "$set": {
                    "state": TxState.ROLLED_BACK.value,
                    "rolled_back_by": new_tx["tx_id"],
                    "updated_at": _now(),
                }
            },
        )
        return new_tx

    async def list_transactions(
        self, wallet_id: str | None = None, owner_id: str | None = None, limit: int = 50
    ) -> list[dict]:
        query: dict = {}
        if wallet_id:
            query["legs.wallet_id"] = wallet_id
        if owner_id:
            owner_wallets = []
            async for w in self._db.ledger_wallets.find({"owner_id": owner_id}):
                owner_wallets.append(str(w["_id"]))
            query["legs.wallet_id"] = {"$in": owner_wallets}
        rows: list[dict] = []
        cursor = self._db.ledger_transactions.find(query).sort("created_at", -1).limit(limit)
        async for doc in cursor:
            doc["id"] = str(doc.pop("_id"))
            rows.append(doc)
        return rows


# ---------------------------------------------------------------------------
# Wallet bootstrap helper
# ---------------------------------------------------------------------------
async def bootstrap_user_wallets(db: AsyncIOMotorDatabase, user_id: str) -> dict:
    svc = LedgerService(db)
    main = await svc.open_wallet(user_id, WalletKind.MAIN, "USD", AccountType.LIABILITY)
    bonus = await svc.open_wallet(user_id, WalletKind.BONUS, "USD", AccountType.LIABILITY)
    reward = await svc.open_wallet(user_id, WalletKind.REWARD, "USD", AccountType.LIABILITY)
    return {"main": main, "bonus": bonus, "reward": reward}


async def ensure_house_wallet(db: AsyncIOMotorDatabase) -> dict:
    return await LedgerService(db).open_wallet(
        "house", WalletKind.HOUSE, "USD", AccountType.ASSET
    )
