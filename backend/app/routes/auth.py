"""Authentication endpoints — register, login, logout, me, refresh."""
from __future__ import annotations

import secrets
from datetime import datetime, timedelta, timezone

import jwt
from bson import ObjectId
from fastapi import APIRouter, Depends, HTTPException, Request, Response, status
from motor.motor_asyncio import AsyncIOMotorDatabase

from ..db import get_db
from ..models import (
    PasswordResetConfirm,
    PasswordResetRequest,
    UserLoginRequest,
    UserPublic,
    UserRegisterRequest,
)
from ..security import (
    ACCESS_COOKIE,
    REFRESH_COOKIE,
    clear_auth_cookies,
    create_access_token,
    create_refresh_token,
    decode_token,
    get_current_user,
    hash_password,
    set_auth_cookies,
    verify_password,
)

router = APIRouter(prefix="/auth", tags=["auth"])

# --- Brute-force protection thresholds ---
MAX_FAILED = 5
LOCK_MINUTES = 15


async def _record_failed(db, identifier: str) -> None:
    await db.login_attempts.update_one(
        {"identifier": identifier},
        {
            "$inc": {"count": 1},
            "$set": {"last_attempt": datetime.now(timezone.utc).isoformat()},
        },
        upsert=True,
    )


async def _is_locked(db, identifier: str) -> bool:
    doc = await db.login_attempts.find_one({"identifier": identifier})
    if not doc:
        return False
    if doc.get("count", 0) < MAX_FAILED:
        return False
    last = doc.get("last_attempt")
    if not last:
        return False
    last_dt = datetime.fromisoformat(last)
    return datetime.now(timezone.utc) - last_dt < timedelta(minutes=LOCK_MINUTES)


async def _clear_attempts(db, identifier: str) -> None:
    await db.login_attempts.delete_one({"identifier": identifier})


def _client_ip(request: Request) -> str:
    xf = request.headers.get("x-forwarded-for", "")
    if xf:
        return xf.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


def _public_user(doc: dict) -> dict:
    return {
        "id": str(doc["_id"]) if "_id" in doc else doc.get("id"),
        "email": doc["email"],
        "username": doc["username"],
        "full_name": doc.get("full_name"),
        "role": doc.get("role", "user"),
        "status": doc.get("status", "active"),
        "kyc_status": doc.get("kyc_status", "pending"),
        "vip_tier": doc.get("vip_tier", "bronze"),
        "avatar_url": doc.get("avatar_url"),
        "created_at": doc.get("created_at"),
    }


# ---------------------------------------------------------------------------
# Endpoints
# ---------------------------------------------------------------------------
@router.post("/register", response_model=UserPublic, status_code=201)
async def register(
    payload: UserRegisterRequest,
    response: Response,
    request: Request,
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    email = payload.email.lower()
    if await db.users.find_one({"email": email}):
        raise HTTPException(status_code=409, detail="Email already registered")
    if await db.users.find_one({"username": payload.username}):
        raise HTTPException(status_code=409, detail="Username already taken")

    now = datetime.now(timezone.utc).isoformat()
    user_doc = {
        "email": email,
        "username": payload.username,
        "password_hash": hash_password(payload.password),
        "full_name": payload.full_name,
        "role": "user",
        "status": "active",
        "kyc_status": "pending",
        "vip_tier": "bronze",
        "avatar_url": None,
        "created_at": now,
        "updated_at": now,
    }
    result = await db.users.insert_one(user_doc)
    user_id = str(result.inserted_id)

    # Bootstrap wallet
    await db.wallets.insert_one(
        {
            "user_id": user_id,
            "primary_balance": 0.0,
            "bonus_balance": 0.0,
            "currency": "USD",
            "locked": False,
            "created_at": now,
            "updated_at": now,
        }
    )

    # Audit
    await db.audit_logs.insert_one(
        {
            "actor_id": user_id,
            "actor_email": email,
            "action": "user.register",
            "resource": "user",
            "resource_id": user_id,
            "ip": _client_ip(request),
            "user_agent": request.headers.get("user-agent"),
            "metadata": {},
            "created_at": now,
        }
    )

    set_auth_cookies(
        response,
        create_access_token(user_id, email, "user"),
        create_refresh_token(user_id),
    )
    user_doc["_id"] = result.inserted_id
    return UserPublic(**_public_user(user_doc))


@router.post("/login", response_model=UserPublic)
async def login(
    payload: UserLoginRequest,
    response: Response,
    request: Request,
    db: AsyncIOMotorDatabase = Depends(get_db),
):
    email = payload.email.lower()
    ip = _client_ip(request)
    # Identifier is email-first so the lock survives multi-pod replicas and
    # cannot be defeated by IP rotation. IP is still logged for audit/forensics.
    identifier = email

    if await _is_locked(db, identifier):
        raise HTTPException(
            status_code=429,
            detail="Too many failed attempts. Try again in 15 minutes.",
        )

    user = await db.users.find_one({"email": email})
    if not user or not verify_password(payload.password, user["password_hash"]):
        await _record_failed(db, identifier)
        # Re-check lock immediately so the 5th failure already triggers lockout
        if await _is_locked(db, identifier):
            raise HTTPException(
                status_code=429,
                detail="Too many failed attempts. Try again in 15 minutes.",
            )
        raise HTTPException(status_code=401, detail="Invalid email or password")

    if user.get("status") != "active":
        raise HTTPException(status_code=403, detail="Account suspended")

    await _clear_attempts(db, identifier)

    now = datetime.now(timezone.utc).isoformat()
    await db.audit_logs.insert_one(
        {
            "actor_id": str(user["_id"]),
            "actor_email": email,
            "action": "user.login",
            "resource": "user",
            "resource_id": str(user["_id"]),
            "ip": ip,
            "user_agent": request.headers.get("user-agent"),
            "metadata": {},
            "created_at": now,
        }
    )

    set_auth_cookies(
        response,
        create_access_token(str(user["_id"]), email, user.get("role", "user")),
        create_refresh_token(str(user["_id"])),
    )
    return UserPublic(**_public_user(user))


@router.post("/logout")
async def logout(response: Response):
    clear_auth_cookies(response)
    return {"ok": True}


@router.get("/me", response_model=UserPublic)
async def me(user: dict = Depends(get_current_user)):
    return UserPublic(**user)


@router.post("/refresh")
async def refresh(request: Request, response: Response, db=Depends(get_db)):
    token = request.cookies.get(REFRESH_COOKIE)
    if not token:
        raise HTTPException(status_code=401, detail="Missing refresh token")
    try:
        payload = decode_token(token)
        if payload.get("type") != "refresh":
            raise HTTPException(status_code=401, detail="Invalid token type")
        user = await db.users.find_one({"_id": ObjectId(payload["sub"])})
        if not user:
            raise HTTPException(status_code=401, detail="User not found")
        access_token = create_access_token(
            str(user["_id"]), user["email"], user.get("role", "user")
        )
        response.set_cookie(
            key=ACCESS_COOKIE,
            value=access_token,
            httponly=True,
            secure=True,
            samesite="none",
            max_age=15 * 60,
            path="/",
        )
        return {"ok": True}
    except jwt.PyJWTError:
        raise HTTPException(status_code=401, detail="Invalid refresh token")


@router.post("/forgot-password")
async def forgot_password(payload: PasswordResetRequest, db=Depends(get_db)):
    user = await db.users.find_one({"email": payload.email.lower()})
    # Always return ok to prevent user enumeration
    if user:
        token = secrets.token_urlsafe(32)
        await db.password_reset_tokens.insert_one(
            {
                "token": token,
                "user_id": str(user["_id"]),
                "expires_at": datetime.now(timezone.utc) + timedelta(hours=1),
                "used": False,
                "created_at": datetime.now(timezone.utc).isoformat(),
            }
        )
        # In production this would email — for foundation we log
        print(f"[ZENOVIX RESET LINK] /reset-password?token={token}")
    return {"ok": True, "message": "If the email exists, a reset link has been sent."}


@router.post("/reset-password")
async def reset_password(payload: PasswordResetConfirm, db=Depends(get_db)):
    record = await db.password_reset_tokens.find_one(
        {"token": payload.token, "used": False}
    )
    if not record:
        raise HTTPException(status_code=400, detail="Invalid or expired token")
    if record["expires_at"] < datetime.now(timezone.utc):
        raise HTTPException(status_code=400, detail="Token expired")

    await db.users.update_one(
        {"_id": ObjectId(record["user_id"])},
        {
            "$set": {
                "password_hash": hash_password(payload.new_password),
                "updated_at": datetime.now(timezone.utc).isoformat(),
            }
        },
    )
    await db.password_reset_tokens.update_one(
        {"_id": record["_id"]}, {"$set": {"used": True}}
    )
    return {"ok": True}
