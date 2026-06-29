"""Zenovix Phase 2 — Backend API tests.

Covers:
- Ledger (double-entry adjustments, balance enforcement, listing)
- Engine (providers, session open/close, event-bus row writes)
- 2FA TOTP (enroll/activate/disable)
- KYC (submit/queue/review state machine)
- Devices & Sessions (empty for fresh users)
- Risk (admin flag/clear/score)
- Payments (providers, intent create, list, webhook stub)
- Loyalty (VIP, achievement idempotency, referral)
- Admin extensions (feature flags, maintenance, permissions)

NOTE: Run against public REACT_APP_BACKEND_URL so cookies + ingress behave as prod.
"""
from __future__ import annotations

import os
import uuid

import pyotp
import pytest
import requests

BASE_URL = os.environ.get(
    "REACT_APP_BACKEND_URL",
    "https://zenovix-engine.preview.emergentagent.com",
).rstrip("/")
API = f"{BASE_URL}/api"

ADMIN_EMAIL = "admin@zenovix.com"
ADMIN_PASSWORD = "ZenovixAdmin2026!"


def _unique_user():
    tag = uuid.uuid4().hex[:8]
    return {
        "email": f"TEST_{tag}@zenovix-test.com",
        "username": f"TEST_{tag}",
        "password": "ZenTest!2026",
        "full_name": "TEST User",
        "accept_terms": True,
    }


@pytest.fixture(scope="module")
def admin_session():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    r = s.post(f"{API}/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
    if r.status_code != 200:
        pytest.skip(f"Admin login failed ({r.status_code}): {r.text}")
    s._admin = r.json()
    return s


@pytest.fixture
def user_session():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    payload = _unique_user()
    r = s.post(f"{API}/auth/register", json=payload)
    if r.status_code != 201:
        pytest.skip(f"Register failed ({r.status_code}): {r.text}")
    s._user = r.json()
    s._creds = payload
    return s


# ---------------------------------------------------------------------------
# Ledger
# ---------------------------------------------------------------------------
class TestLedger:
    def test_wallets_initial(self, user_session):
        r = user_session.get(f"{API}/ledger/wallets")
        assert r.status_code == 200, r.text
        data = r.json()
        for kind in ("main", "bonus", "reward"):
            assert kind in data, f"missing wallet kind {kind}"
            w = data[kind]
            assert isinstance(w, dict) and "balance" in w and "wallet_id" in w
            assert w["balance"] == 0.0
            assert w.get("available") == 0.0

    def test_transactions_initial_empty(self, user_session):
        r = user_session.get(f"{API}/ledger/transactions")
        assert r.status_code == 200
        body = r.json()
        assert body["items"] == []
        assert body["total"] == 0

    def test_admin_credit_then_debit_and_balance_consistency(self, admin_session, user_session):
        uid = user_session._user["id"]

        # CREDIT +50
        r = admin_session.post(
            f"{API}/ledger/admin/adjust",
            json={"user_id": uid, "kind": "main", "amount": 50, "reason": "TEST credit"},
        )
        assert r.status_code == 200, r.text
        tx = r.json()
        assert tx.get("state") == "completed"
        legs = tx.get("legs") or []
        debits = sum(l["amount"] for l in legs if l["side"] == "debit")
        credits = sum(l["amount"] for l in legs if l["side"] == "credit")
        assert debits == credits == 50, f"unbalanced legs {legs}"

        # Verify balance updated to 50
        r = user_session.get(f"{API}/ledger/wallets")
        assert r.json()["main"]["balance"] == 50.0

        # DEBIT -20
        r = admin_session.post(
            f"{API}/ledger/admin/adjust",
            json={"user_id": uid, "kind": "main", "amount": -20, "reason": "TEST debit"},
        )
        assert r.status_code == 200, r.text
        assert r.json()["state"] == "completed"

        r = user_session.get(f"{API}/ledger/wallets")
        assert r.json()["main"]["balance"] == 30.0

        # Transactions list (reverse chronological)
        r = user_session.get(f"{API}/ledger/transactions")
        assert r.status_code == 200
        items = r.json()["items"]
        assert len(items) >= 2
        # Latest first
        types = [it.get("type") for it in items[:2]]
        assert all(t == "adjustment" for t in types)
        # All transactions balanced
        for tx in items:
            d = sum(l["amount"] for l in tx.get("legs", []) if l["side"] == "debit")
            c = sum(l["amount"] for l in tx.get("legs", []) if l["side"] == "credit")
            assert d == c, f"unbalanced tx {tx.get('id')}: d={d} c={c}"

    def test_insufficient_funds_returns_400(self, admin_session, user_session):
        uid = user_session._user["id"]
        # No prior balance — try to debit
        r = admin_session.post(
            f"{API}/ledger/admin/adjust",
            json={"user_id": uid, "kind": "main", "amount": -9999, "reason": "TEST overdraw"},
        )
        assert r.status_code == 400, r.text
        assert "insufficient" in r.text.lower() or "negative" in r.text.lower()

    def test_non_admin_cannot_adjust(self, user_session):
        uid = user_session._user["id"]
        r = user_session.post(
            f"{API}/ledger/admin/adjust",
            json={"user_id": uid, "kind": "main", "amount": 10},
        )
        assert r.status_code == 403


# ---------------------------------------------------------------------------
# Engine
# ---------------------------------------------------------------------------
class TestEngine:
    def test_providers_lists_internal(self, user_session):
        r = user_session.get(f"{API}/engine/providers")
        assert r.status_code == 200
        provs = r.json()["providers"]
        assert "internal" in provs

    def test_open_close_session(self, user_session):
        r = user_session.post(
            f"{API}/engine/sessions",
            json={"game_slug": "thunder-royale", "provider_key": "internal"},
        )
        assert r.status_code == 200, r.text
        session = r.json()
        assert session.get("state") == "active"
        sid = session.get("session_id") or session.get("id")
        assert sid, f"no session id in response: {session}"

        # list mine
        r = user_session.get(f"{API}/engine/sessions/me")
        assert r.status_code == 200
        items = r.json()["items"]
        assert any((s.get("session_id") or s.get("id")) == sid for s in items)

        # close
        r = user_session.delete(f"{API}/engine/sessions/{sid}")
        assert r.status_code == 200
        assert r.json().get("ok") is True

    def test_open_session_unknown_game(self, user_session):
        r = user_session.post(
            f"{API}/engine/sessions",
            json={"game_slug": "TEST_does_not_exist", "provider_key": "internal"},
        )
        assert r.status_code == 404


# ---------------------------------------------------------------------------
# 2FA TOTP
# ---------------------------------------------------------------------------
class TestTwoFactor:
    def test_enroll_activate_disable_flow(self, user_session):
        # Status — initial
        r = user_session.get(f"{API}/security/2fa/status")
        assert r.status_code == 200
        st = r.json()
        assert st.get("enabled") is False

        # Enroll
        r = user_session.post(f"{API}/security/2fa/enroll")
        assert r.status_code == 200, r.text
        data = r.json()
        assert "secret" in data
        assert "otpauth_uri" in data
        secret = data["secret"]

        # Status now enrolled
        r = user_session.get(f"{API}/security/2fa/status")
        assert r.json().get("enrolled") is True

        # Wrong code -> 400
        r = user_session.post(f"{API}/security/2fa/activate", json={"code": "000000"})
        assert r.status_code == 400

        # Correct code -> ok
        code = pyotp.TOTP(secret).now()
        r = user_session.post(f"{API}/security/2fa/activate", json={"code": code})
        assert r.status_code == 200, r.text

        # Status now enabled
        r = user_session.get(f"{API}/security/2fa/status")
        assert r.json().get("enabled") is True

        # Disable
        r = user_session.post(f"{API}/security/2fa/disable")
        assert r.status_code == 200
        r = user_session.get(f"{API}/security/2fa/status")
        assert r.json().get("enabled") is False


# ---------------------------------------------------------------------------
# KYC
# ---------------------------------------------------------------------------
class TestKyc:
    def test_submit_queue_review_flow(self, user_session, admin_session):
        uid = user_session._user["id"]
        # submit
        r = user_session.post(
            f"{API}/security/kyc/submit",
            json={"documents": [{"type": "passport", "url": "https://x/y.png"}]},
        )
        assert r.status_code == 200, r.text
        assert r.json().get("state") == "submitted"

        # admin queue contains user
        r = admin_session.get(f"{API}/security/kyc/queue")
        assert r.status_code == 200
        ids = [i.get("user_id") for i in r.json()["items"]]
        assert uid in ids

        # Invalid transition: submitted -> verified directly is illegal
        r = admin_session.post(
            f"{API}/security/kyc/{uid}/review", json={"state": "verified"}
        )
        assert r.status_code == 400, f"submitted->verified should be illegal, got {r.status_code}: {r.text}"

        # Legal path: submitted -> under_review -> verified
        r = admin_session.post(
            f"{API}/security/kyc/{uid}/review", json={"state": "under_review"}
        )
        assert r.status_code == 200, r.text
        r = admin_session.post(
            f"{API}/security/kyc/{uid}/review", json={"state": "verified"}
        )
        assert r.status_code == 200, r.text
        assert r.json().get("state") == "verified"

    def test_invalid_state_value(self, admin_session, user_session):
        r = admin_session.post(
            f"{API}/security/kyc/{user_session._user['id']}/review",
            json={"state": "TEST_bogus_state"},
        )
        assert r.status_code == 400


# ---------------------------------------------------------------------------
# Devices, sessions, risk
# ---------------------------------------------------------------------------
class TestDevicesSessionsRisk:
    def test_devices_initial_empty(self, user_session):
        r = user_session.get(f"{API}/security/devices")
        assert r.status_code == 200
        assert r.json()["items"] == []

    def test_sessions_initial(self, user_session):
        r = user_session.get(f"{API}/security/sessions")
        assert r.status_code == 200
        assert isinstance(r.json()["items"], list)

    def test_risk_flag_and_clear(self, admin_session, user_session):
        uid = user_session._user["id"]
        r = admin_session.post(
            f"{API}/security/risk/{uid}/flag", json={"rule_id": "manual_flag"}
        )
        assert r.status_code == 200, r.text
        body = r.json()
        score_after_flag = body.get("score", 0)
        assert score_after_flag > 0

        r = admin_session.get(f"{API}/security/risk/{uid}")
        assert r.status_code == 200
        data = r.json()
        assert data.get("score", 0) > 0
        assert isinstance(data.get("flags", []), list)

        # clear
        r = admin_session.post(f"{API}/security/risk/{uid}/clear")
        assert r.status_code == 200
        r = admin_session.get(f"{API}/security/risk/{uid}")
        assert r.json().get("score", 0) == 0


# ---------------------------------------------------------------------------
# Payments
# ---------------------------------------------------------------------------
class TestPayments:
    def test_providers_includes_stub(self, user_session):
        r = user_session.get(f"{API}/payments/providers")
        assert r.status_code == 200
        provs = r.json()["providers"]
        assert "stub" in provs

    def test_create_intent_and_list(self, user_session):
        r = user_session.post(
            f"{API}/payments/intents",
            json={"amount": 25.0, "currency": "USD", "provider_key": "stub", "direction": "deposit"},
        )
        assert r.status_code == 200, r.text
        intent = r.json()
        assert intent.get("state") == "created"

        r = user_session.get(f"{API}/payments/intents/me")
        assert r.status_code == 200
        items = r.json()["items"]
        assert any(i.get("id") == intent.get("id") for i in items)

    def test_webhook_stub_normalises(self):
        r = requests.post(
            f"{API}/payments/webhook/stub", json={"state": "succeeded", "id": "TEST_x"}
        )
        assert r.status_code == 200, r.text
        body = r.json()
        assert body.get("ok") is True
        assert "normalised" in body

    def test_webhook_unknown_provider(self):
        r = requests.post(
            f"{API}/payments/webhook/TEST_unknown", json={"state": "succeeded"}
        )
        assert r.status_code == 404


# ---------------------------------------------------------------------------
# Loyalty (VIP/Referral/Achievements)
# ---------------------------------------------------------------------------
class TestLoyalty:
    def test_vip_add_points_changes_tier(self, admin_session, user_session):
        uid = user_session._user["id"]
        r = admin_session.post(
            f"{API}/loyalty/vip/{uid}/add-points", json={"points": 6000}
        )
        assert r.status_code == 200, r.text

        r = user_session.get(f"{API}/loyalty/vip/me")
        assert r.status_code == 200
        data = r.json()
        # Tier object: {"name": "silver", "points": 5000, "cashback": ...}
        tier_obj = data.get("tier") or {}
        tier_name = (tier_obj.get("name") if isinstance(tier_obj, dict) else tier_obj) or ""
        tier_name = tier_name.lower()
        assert tier_name in ("silver", "gold", "platinum", "diamond"), f"unexpected tier {tier_name}"
        assert data.get("points", 0) >= 6000

    def test_grant_achievement_idempotent(self, admin_session, user_session):
        uid = user_session._user["id"]
        r1 = admin_session.post(
            f"{API}/loyalty/achievements/{uid}/grant",
            json={"achievement_id": "first_login"},
        )
        assert r1.status_code == 200, r1.text
        assert r1.json().get("granted") is True

        r2 = admin_session.post(
            f"{API}/loyalty/achievements/{uid}/grant",
            json={"achievement_id": "first_login"},
        )
        assert r2.status_code == 200
        assert r2.json().get("granted") is False

    def test_referral_code_format(self, user_session):
        r = user_session.get(f"{API}/loyalty/referral/me")
        assert r.status_code == 200, r.text
        data = r.json()
        code = data.get("code", "")
        assert code.startswith("ZX-"), f"bad referral code: {code}"
        assert len(code) >= 10
        assert "count" in data or "referred_count" in data or "total" in data


# ---------------------------------------------------------------------------
# Admin extensions
# ---------------------------------------------------------------------------
class TestAdminExtensions:
    def test_feature_flags_default_seven(self, admin_session):
        r = admin_session.get(f"{API}/admin/feature-flags")
        assert r.status_code == 200, r.text
        items = r.json()["items"]
        assert len(items) >= 7
        keys = {f["key"] for f in items}
        assert "registration_enabled" in keys
        assert "deposits_enabled" in keys

    def test_super_admin_can_toggle_flag(self, admin_session):
        r = admin_session.put(
            f"{API}/admin/feature-flags/registration_enabled",
            json={"value": False},
        )
        assert r.status_code == 200, r.text
        # Re-enable
        admin_session.put(
            f"{API}/admin/feature-flags/registration_enabled", json={"value": True}
        )

    def test_normal_user_cannot_toggle_flag(self, user_session):
        r = user_session.put(
            f"{API}/admin/feature-flags/registration_enabled", json={"value": False}
        )
        assert r.status_code == 403

    def test_maintenance_status_default(self, admin_session):
        r = admin_session.get(f"{API}/admin/maintenance")
        assert r.status_code == 200
        assert r.json().get("enabled") is False

    def test_super_admin_toggles_maintenance(self, admin_session):
        r = admin_session.put(
            f"{API}/admin/maintenance", json={"enabled": True, "message": "TEST BRB"}
        )
        assert r.status_code == 200, r.text
        r = admin_session.get(f"{API}/admin/maintenance")
        assert r.json().get("enabled") is True
        # Reset
        admin_session.put(f"{API}/admin/maintenance", json={"enabled": False, "message": ""})

    def test_permissions_matrix(self, admin_session):
        r = admin_session.get(f"{API}/admin/permissions")
        assert r.status_code == 200, r.text
        matrix = r.json().get("matrix")
        assert isinstance(matrix, dict)
        assert "super_admin" in matrix or "admin" in matrix
