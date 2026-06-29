"""MongoDB client, index bootstrap, and admin seeding."""
from __future__ import annotations

import logging
from datetime import datetime, timezone

from motor.motor_asyncio import AsyncIOMotorClient, AsyncIOMotorDatabase

from .config import settings

logger = logging.getLogger(__name__)

_client: AsyncIOMotorClient | None = None
_db: AsyncIOMotorDatabase | None = None


def init_db() -> AsyncIOMotorDatabase:
    """Initialise singleton Mongo client and return DB handle."""
    global _client, _db
    if _db is None:
        _client = AsyncIOMotorClient(settings.MONGO_URL)
        _db = _client[settings.DB_NAME]
    return _db


def get_db() -> AsyncIOMotorDatabase:
    if _db is None:
        return init_db()
    return _db


async def close_db() -> None:
    global _client
    if _client is not None:
        _client.close()
        _client = None


async def ensure_indexes(db: AsyncIOMotorDatabase) -> None:
    """Create required indexes — idempotent."""
    await db.users.create_index("email", unique=True)
    await db.users.create_index("username")
    await db.users.create_index("role")
    await db.password_reset_tokens.create_index(
        "expires_at", expireAfterSeconds=0
    )
    await db.login_attempts.create_index("identifier")
    await db.audit_logs.create_index([("created_at", -1)])
    await db.audit_logs.create_index("actor_id")
    await db.audit_logs.create_index("action")
    await db.notifications.create_index([("user_id", 1), ("created_at", -1)])
    await db.wallets.create_index("user_id", unique=True)
    await db.transactions.create_index([("wallet_id", 1), ("created_at", -1)])
    await db.games.create_index("slug", unique=True)
    await db.games.create_index("category")
    await db.promotions.create_index("active")
    # ---- Phase 2 indexes ------------------------------------------------
    await db.ledger_wallets.create_index([("owner_id", 1), ("kind", 1), ("currency", 1)], unique=True)
    await db.ledger_transactions.create_index("tx_id", unique=True)
    await db.ledger_transactions.create_index([("created_at", -1)])
    await db.ledger_transactions.create_index("legs.wallet_id")
    await db.game_sessions.create_index("session_id", unique=True)
    await db.game_sessions.create_index([("user_id", 1), ("state", 1)])
    await db.game_events.create_index([("created_at", -1)])
    await db.game_events.create_index("topic")
    await db.user_security.create_index("user_id", unique=True)
    await db.kyc_records.create_index("user_id", unique=True)
    await db.devices.create_index([("user_id", 1), ("fingerprint", 1)], unique=True)
    await db.user_sessions.create_index([("user_id", 1), ("jti", 1)], unique=True)
    await db.user_sessions.create_index("revoked")
    await db.rate_limits.create_index("expires_at", expireAfterSeconds=120)
    await db.risk_scores.create_index("user_id", unique=True)
    await db.payment_intents.create_index([("user_id", 1), ("created_at", -1)])
    await db.referral_codes.create_index("user_id", unique=True)
    await db.referral_codes.create_index("code", unique=True)
    await db.referrals.create_index("referrer_id")
    await db.vip_progress.create_index("user_id", unique=True)
    await db.user_achievements.create_index([("user_id", 1), ("achievement_id", 1)], unique=True)
    await db.feature_flags.create_index("key", unique=True)
    await db.system_config.create_index("key", unique=True)
    await db.outbound_messages.create_index([("created_at", -1)])
    await db.notification_jobs.create_index([("created_at", -1)])
    logger.info("Mongo indexes ensured")


async def seed_admin(db: AsyncIOMotorDatabase) -> None:
    """Create or sync the bootstrap super-admin account."""
    from .security import hash_password, verify_password  # avoid cycle

    existing = await db.users.find_one({"email": settings.ADMIN_EMAIL})
    now = datetime.now(timezone.utc).isoformat()
    if existing is None:
        await db.users.insert_one(
            {
                "email": settings.ADMIN_EMAIL,
                "username": "zenovix-admin",
                "password_hash": hash_password(settings.ADMIN_PASSWORD),
                "full_name": "Zenovix Administrator",
                "role": "super_admin",
                "status": "active",
                "kyc_status": "verified",
                "vip_tier": "obsidian",
                "created_at": now,
                "updated_at": now,
            }
        )
        # Auto-create the admin wallet record for completeness
        await db.wallets.insert_one(
            {
                "user_id": str(
                    (await db.users.find_one({"email": settings.ADMIN_EMAIL}))["_id"]
                ),
                "primary_balance": 0.0,
                "bonus_balance": 0.0,
                "currency": "USD",
                "locked": False,
                "created_at": now,
                "updated_at": now,
            }
        )
        logger.info("Bootstrap admin created: %s", settings.ADMIN_EMAIL)
    elif not verify_password(settings.ADMIN_PASSWORD, existing["password_hash"]):
        await db.users.update_one(
            {"email": settings.ADMIN_EMAIL},
            {
                "$set": {
                    "password_hash": hash_password(settings.ADMIN_PASSWORD),
                    "updated_at": now,
                }
            },
        )
        logger.info("Bootstrap admin password rotated")


async def seed_demo_games(db: AsyncIOMotorDatabase) -> None:
    """Seed the games catalogue — required for the foundation UI."""
    if await db.games.estimated_document_count() > 0:
        return
    now = datetime.now(timezone.utc).isoformat()
    catalogue = [
        ("Thunder Royale", "Pragmatic Play", 96.5, "Slots", "High", 0.10, 500),
        ("Blackjack Pro", "Evolution", 99.5, "Live Casino", "Low", 5.0, 10000),
        ("Roulette Elite", "NetEnt", 97.3, "Table Games", "Medium", 1.0, 5000),
        ("Star Burst Max", "NetEnt", 96.1, "Slots", "Low", 0.10, 100),
        ("Gonzo Quest", "Red Tiger", 95.7, "Slots", "Medium", 0.20, 200),
        ("Lightning Baccarat", "Evolution", 98.9, "Live Casino", "Medium", 1.0, 5000),
        ("Mega Moolah", "Microgaming", 88.1, "Jackpot", "High", 0.25, 25),
        ("Sweet Bonanza", "Pragmatic Play", 96.5, "Slots", "High", 0.20, 125),
        ("Crazy Time", "Evolution", 95.5, "Live Casino", "High", 0.10, 1000),
        ("Wolf Gold", "Pragmatic Play", 96.0, "Slots", "Medium", 0.25, 125),
        ("European Roulette", "NetEnt", 97.3, "Table Games", "Low", 1.0, 5000),
        ("Divine Fortune", "NetEnt", 96.6, "Jackpot", "Medium", 0.20, 100),
    ]
    docs = []
    for i, (title, provider, rtp, cat, vol, mn, mx) in enumerate(catalogue, start=1):
        docs.append(
            {
                "slug": title.lower().replace(" ", "-"),
                "title": title,
                "provider": provider,
                "rtp": rtp,
                "category": cat,
                "volatility": vol,
                "min_bet": mn,
                "max_bet": mx,
                "status": "active",
                "featured": i <= 6,
                "thumbnail_gradient": "amber-900/40 to-red-900/20",
                "created_at": now,
                "updated_at": now,
            }
        )
    await db.games.insert_many(docs)
    logger.info("Seeded %d games", len(docs))


async def seed_demo_promotions(db: AsyncIOMotorDatabase) -> None:
    if await db.promotions.estimated_document_count() > 0:
        return
    now = datetime.now(timezone.utc).isoformat()
    promos = [
        {
            "title": "Welcome Package",
            "description": "100% up to $1,000 + 100 Free Spins on your first deposit.",
            "category": "Welcome",
            "badge": "LIMITED TIME",
            "cta": "Deposit Now",
            "terms": [
                "Min deposit: $20",
                "Wagering: 35x",
                "Max bet: $5",
                "Valid 7 days",
            ],
            "active": True,
            "created_at": now,
        },
        {
            "title": "Weekly Cashback",
            "description": "Get 10% of your net losses back every Monday.",
            "category": "Cashback",
            "badge": None,
            "cta": "View Details",
            "terms": [
                "Min cashback: $5",
                "Max cashback: $500",
                "No wagering required",
            ],
            "active": True,
            "created_at": now,
        },
        {
            "title": "Slot Tournament",
            "description": "Compete for a $50,000 prize pool.",
            "category": "Tournaments",
            "badge": "LIVE NOW",
            "cta": "Join Tournament",
            "terms": ["Entry: Free", "Duration: 7 days"],
            "active": True,
            "created_at": now,
        },
    ]
    await db.promotions.insert_many(promos)
