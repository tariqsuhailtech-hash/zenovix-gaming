"""Notification Engine — channels, templates, queue, dispatcher."""
from __future__ import annotations

from abc import ABC, abstractmethod
from datetime import datetime, timezone
from string import Template

from motor.motor_asyncio import AsyncIOMotorDatabase


def _now() -> str:
    return datetime.now(timezone.utc).isoformat()


# ---------------------------------------------------------------------------
# Channel contract
# ---------------------------------------------------------------------------
class NotificationChannel(ABC):
    channel_key: str = "abstract"

    @abstractmethod
    async def send(self, *, to: str, subject: str, body: str, metadata: dict) -> dict:
        ...


# ---------------------------------------------------------------------------
# Channels — foundation only.  Real providers register adapters in Phase 3.
# ---------------------------------------------------------------------------
class InAppChannel(NotificationChannel):
    """Persists the notification on the user's in-app feed."""

    channel_key = "in_app"

    def __init__(self, db: AsyncIOMotorDatabase) -> None:
        self._db = db

    async def send(self, *, to: str, subject: str, body: str, metadata: dict) -> dict:
        doc = {
            "user_id": to,
            "title": subject,
            "body": body,
            "category": metadata.get("category", "system"),
            "read": False,
            "created_at": _now(),
        }
        res = await self._db.notifications.insert_one(doc)
        doc["id"] = str(res.inserted_id)
        doc.pop("_id", None)
        return doc


class EmailChannel(NotificationChannel):
    """SMTP / API adapter is registered via ``set_adapter`` in Phase 3."""

    channel_key = "email"
    _adapter: "EmailAdapter | None" = None

    def __init__(self, db: AsyncIOMotorDatabase) -> None:
        self._db = db

    @classmethod
    def set_adapter(cls, adapter: "EmailAdapter") -> None:
        cls._adapter = adapter

    async def send(self, *, to: str, subject: str, body: str, metadata: dict) -> dict:
        record = {
            "channel": "email",
            "to": to,
            "subject": subject,
            "body": body,
            "metadata": metadata,
            "status": "queued",
            "created_at": _now(),
        }
        if EmailChannel._adapter is not None:
            try:
                result = await EmailChannel._adapter.send(
                    to=to, subject=subject, body=body, metadata=metadata
                )
                record["status"] = "sent"
                record["provider_result"] = result
            except Exception as exc:  # pragma: no cover - defensive
                record["status"] = "failed"
                record["error"] = str(exc)
        await self._db.outbound_messages.insert_one(record)
        return record


class SmsChannel(NotificationChannel):
    channel_key = "sms"
    _adapter: "SmsAdapter | None" = None

    def __init__(self, db: AsyncIOMotorDatabase) -> None:
        self._db = db

    @classmethod
    def set_adapter(cls, adapter: "SmsAdapter") -> None:
        cls._adapter = adapter

    async def send(self, *, to: str, subject: str, body: str, metadata: dict) -> dict:
        record = {
            "channel": "sms",
            "to": to,
            "body": body,
            "metadata": metadata,
            "status": "queued",
            "created_at": _now(),
        }
        if SmsChannel._adapter is not None:
            try:
                result = await SmsChannel._adapter.send(to=to, body=body, metadata=metadata)
                record["status"] = "sent"
                record["provider_result"] = result
            except Exception as exc:  # pragma: no cover
                record["status"] = "failed"
                record["error"] = str(exc)
        await self._db.outbound_messages.insert_one(record)
        return record


class PushChannel(NotificationChannel):
    channel_key = "push"
    _adapter: "PushAdapter | None" = None

    def __init__(self, db: AsyncIOMotorDatabase) -> None:
        self._db = db

    @classmethod
    def set_adapter(cls, adapter: "PushAdapter") -> None:
        cls._adapter = adapter

    async def send(self, *, to: str, subject: str, body: str, metadata: dict) -> dict:
        record = {
            "channel": "push",
            "to": to,
            "subject": subject,
            "body": body,
            "metadata": metadata,
            "status": "queued",
            "created_at": _now(),
        }
        if PushChannel._adapter is not None:
            try:
                result = await PushChannel._adapter.send(
                    to=to, subject=subject, body=body, metadata=metadata
                )
                record["status"] = "sent"
                record["provider_result"] = result
            except Exception as exc:  # pragma: no cover
                record["status"] = "failed"
                record["error"] = str(exc)
        await self._db.outbound_messages.insert_one(record)
        return record


# Adapter base contracts (registered from outside)
class EmailAdapter(ABC):
    @abstractmethod
    async def send(self, *, to: str, subject: str, body: str, metadata: dict) -> dict: ...


class SmsAdapter(ABC):
    @abstractmethod
    async def send(self, *, to: str, body: str, metadata: dict) -> dict: ...


class PushAdapter(ABC):
    @abstractmethod
    async def send(self, *, to: str, subject: str, body: str, metadata: dict) -> dict: ...


# ---------------------------------------------------------------------------
# Templates
# ---------------------------------------------------------------------------
TEMPLATES: dict[str, dict] = {
    "user.registered": {
        "subject": "Welcome to Zenovix, $username!",
        "body": "Hi $username,\n\nYour Zenovix account is ready. Enjoy your welcome bonus.",
    },
    "user.kyc.verified": {
        "subject": "KYC Approved",
        "body": "Hi $username,\n\nYour identity verification is complete.",
    },
    "wallet.deposit.success": {
        "subject": "Deposit received",
        "body": "Hi $username,\n\nWe credited $$amount to your wallet. Have fun.",
    },
    "security.new_device": {
        "subject": "New device sign-in",
        "body": "A new device signed in to your account from $ip.",
    },
}


def render(template_id: str, context: dict) -> tuple[str, str]:
    tpl = TEMPLATES.get(template_id)
    if not tpl:
        raise KeyError(f"unknown template {template_id}")
    return (
        Template(tpl["subject"]).safe_substitute(context),
        Template(tpl["body"]).safe_substitute(context),
    )


# ---------------------------------------------------------------------------
# Queue + Dispatcher
# ---------------------------------------------------------------------------
class NotificationDispatcher:
    """Persistent queue + multi-channel fan-out.

    Foundation behaviour: queues a job, immediately attempts delivery
    on the requested channels (in-app always, others if adapters are
    registered). Failures are recorded but don't raise – background
    workers (Phase 3) will retry failed jobs.
    """

    def __init__(self, db: AsyncIOMotorDatabase) -> None:
        self._db = db
        self._channels: dict[str, NotificationChannel] = {
            "in_app": InAppChannel(db),
            "email": EmailChannel(db),
            "sms": SmsChannel(db),
            "push": PushChannel(db),
        }

    async def dispatch(
        self,
        *,
        user_id: str,
        template_id: str,
        context: dict,
        channels: list[str] | None = None,
        recipient_email: str | None = None,
        recipient_phone: str | None = None,
        recipient_push: str | None = None,
    ) -> dict:
        channels = channels or ["in_app"]
        subject, body = render(template_id, context)
        job = {
            "user_id": user_id,
            "template_id": template_id,
            "channels": channels,
            "context": context,
            "status": "processing",
            "results": [],
            "created_at": _now(),
        }
        res = await self._db.notification_jobs.insert_one(job)
        job_id = str(res.inserted_id)
        results: list[dict] = []
        for ch in channels:
            channel = self._channels.get(ch)
            if not channel:
                results.append({"channel": ch, "status": "no_channel"})
                continue
            to = {
                "in_app": user_id,
                "email": recipient_email,
                "sms": recipient_phone,
                "push": recipient_push,
            }.get(ch)
            if not to:
                results.append({"channel": ch, "status": "no_recipient"})
                continue
            try:
                r = await channel.send(
                    to=to, subject=subject, body=body, metadata=context
                )
                results.append({"channel": ch, "status": r.get("status", "sent")})
            except Exception as exc:
                results.append({"channel": ch, "status": "failed", "error": str(exc)})

        await self._db.notification_jobs.update_one(
            {"_id": res.inserted_id},
            {
                "$set": {
                    "status": "completed",
                    "results": results,
                    "updated_at": _now(),
                }
            },
        )
        return {"job_id": job_id, "results": results}
