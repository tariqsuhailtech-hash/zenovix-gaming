"""Domain models — Pydantic v2.

Follows the BaseDocument pattern: ObjectId is mapped to a string `id`
field and never leaks to API consumers.
"""
from __future__ import annotations

from datetime import datetime, timezone
from typing import Annotated, Any, Optional

from bson import ObjectId
from pydantic import BaseModel, BeforeValidator, ConfigDict, EmailStr, Field
from pydantic import AliasChoices


def _coerce_object_id(value: Any) -> str:
    if isinstance(value, ObjectId):
        return str(value)
    return str(value)


PyObjectId = Annotated[str, BeforeValidator(_coerce_object_id)]


def now_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


# ---------------------------------------------------------------------------
# Base Document
# ---------------------------------------------------------------------------
class BaseDocument(BaseModel):
    model_config = ConfigDict(populate_by_name=True, extra="ignore")
    id: Optional[PyObjectId] = Field(
        default=None,
        validation_alias=AliasChoices("id", "_id"),
        serialization_alias="id",
    )

    @classmethod
    def from_mongo(cls, doc: dict | None):
        if doc is None:
            return None
        if "_id" in doc:
            doc["id"] = str(doc.pop("_id"))
        return cls(**doc)


# ---------------------------------------------------------------------------
# User
# ---------------------------------------------------------------------------
class UserPublic(BaseDocument):
    email: EmailStr
    username: str
    full_name: Optional[str] = None
    role: str = "user"
    status: str = "active"
    kyc_status: str = "pending"
    vip_tier: str = "bronze"
    avatar_url: Optional[str] = None
    created_at: str = Field(default_factory=now_iso)
    updated_at: str = Field(default_factory=now_iso)


class UserRegisterRequest(BaseModel):
    email: EmailStr
    username: str = Field(min_length=3, max_length=24)
    password: str = Field(min_length=8, max_length=128)
    full_name: Optional[str] = None


class UserLoginRequest(BaseModel):
    email: EmailStr
    password: str


class UserUpdateRequest(BaseModel):
    full_name: Optional[str] = None
    avatar_url: Optional[str] = None


class PasswordResetRequest(BaseModel):
    email: EmailStr


class PasswordResetConfirm(BaseModel):
    token: str
    new_password: str = Field(min_length=8, max_length=128)


# ---------------------------------------------------------------------------
# Wallet
# ---------------------------------------------------------------------------
class Wallet(BaseDocument):
    user_id: str
    primary_balance: float = 0.0
    bonus_balance: float = 0.0
    currency: str = "USD"
    locked: bool = False
    created_at: str = Field(default_factory=now_iso)
    updated_at: str = Field(default_factory=now_iso)


class Transaction(BaseDocument):
    wallet_id: str
    user_id: str
    type: str  # deposit | withdrawal | bet | win | bonus | adjustment
    amount: float
    currency: str = "USD"
    status: str = "completed"  # pending | completed | failed
    reference: Optional[str] = None
    description: Optional[str] = None
    created_at: str = Field(default_factory=now_iso)


# ---------------------------------------------------------------------------
# Game
# ---------------------------------------------------------------------------
class Game(BaseDocument):
    slug: str
    title: str
    provider: str
    rtp: float
    category: str
    volatility: str = "Medium"
    min_bet: float = 0.0
    max_bet: float = 0.0
    status: str = "active"
    featured: bool = False
    thumbnail_gradient: Optional[str] = None
    description: Optional[str] = None
    created_at: str = Field(default_factory=now_iso)
    updated_at: str = Field(default_factory=now_iso)


# ---------------------------------------------------------------------------
# Promotion
# ---------------------------------------------------------------------------
class Promotion(BaseDocument):
    title: str
    description: str
    category: str
    badge: Optional[str] = None
    cta: str = "Claim"
    terms: list[str] = Field(default_factory=list)
    active: bool = True
    created_at: str = Field(default_factory=now_iso)


# ---------------------------------------------------------------------------
# Notification
# ---------------------------------------------------------------------------
class Notification(BaseDocument):
    user_id: str
    title: str
    body: str
    category: str = "system"  # security | reward | financial | system | promotion
    read: bool = False
    created_at: str = Field(default_factory=now_iso)


# ---------------------------------------------------------------------------
# Audit Log
# ---------------------------------------------------------------------------
class AuditLog(BaseDocument):
    actor_id: Optional[str] = None
    actor_email: Optional[str] = None
    action: str
    resource: Optional[str] = None
    resource_id: Optional[str] = None
    ip: Optional[str] = None
    user_agent: Optional[str] = None
    metadata: dict = Field(default_factory=dict)
    created_at: str = Field(default_factory=now_iso)


# ---------------------------------------------------------------------------
# Standard API Envelope
# ---------------------------------------------------------------------------
class ApiResponse(BaseModel):
    ok: bool = True
    data: Any = None
    message: Optional[str] = None
