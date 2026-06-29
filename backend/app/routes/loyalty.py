"""Referral, VIP, achievement endpoints."""
from __future__ import annotations

from fastapi import APIRouter, Depends

from ..db import get_db
from ..referral import (
    AchievementEngine,
    CommissionEngine,
    PromotionRuleEngine,
    ReferralEngine,
    VipEngine,
)
from ..security import get_current_user, require_admin

router = APIRouter(prefix="/loyalty", tags=["loyalty"])


# Referrals
@router.get("/referral/me")
async def my_referral(user: dict = Depends(get_current_user), db=Depends(get_db)):
    return await ReferralEngine(db).list_for_user(user["id"])


@router.post("/referral/attribute")
async def attribute_referral(
    payload: dict,
    user: dict = Depends(get_current_user),
    db=Depends(get_db),
):
    code = payload.get("code", "").upper()
    return await ReferralEngine(db).attribute(code, user["id"]) or {"ok": False}


# VIP
@router.get("/vip/me")
async def vip_progress(user: dict = Depends(get_current_user), db=Depends(get_db)):
    return await VipEngine(db).progress(user["id"])


@router.post("/vip/{user_id}/add-points")
async def admin_add_points(
    user_id: str,
    payload: dict,
    admin: dict = Depends(require_admin),
    db=Depends(get_db),
):
    points = int(payload.get("points", 0))
    return await VipEngine(db).add_points(user_id, points)


# Achievements
@router.get("/achievements/me")
async def my_achievements(user: dict = Depends(get_current_user), db=Depends(get_db)):
    return {"items": await AchievementEngine(db).list_for_user(user["id"])}


@router.post("/achievements/{user_id}/grant")
async def admin_grant_achievement(
    user_id: str,
    payload: dict,
    admin: dict = Depends(require_admin),
    db=Depends(get_db),
):
    ok = await AchievementEngine(db).grant(user_id, payload.get("achievement_id", ""))
    return {"granted": ok}


# Commission Engine
@router.get("/commission/rules")
async def commission_rules(admin: dict = Depends(require_admin), db=Depends(get_db)):
    return {"items": await CommissionEngine(db).list_rules()}


# Promotion Rule Engine
@router.get("/promotion-rules")
async def list_promotion_rules(admin: dict = Depends(require_admin), db=Depends(get_db)):
    return {"items": await PromotionRuleEngine(db).list_rules()}
