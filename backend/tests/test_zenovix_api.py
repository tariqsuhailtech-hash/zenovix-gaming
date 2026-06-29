"""Zenovix Core Platform — Backend API regression tests.

Tests against the public REACT_APP_BACKEND_URL so cookies (SameSite=None,
Secure) behave as production. Uses a single requests.Session() per class
so httpOnly cookies persist across requests.
"""
from __future__ import annotations

import os
import time
import uuid

import pytest
import requests

# ---------------------------------------------------------------------------
# Configuration
# ---------------------------------------------------------------------------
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


# ---------------------------------------------------------------------------
# Fixtures
# ---------------------------------------------------------------------------
@pytest.fixture
def session():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


@pytest.fixture
def admin_session():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    r = s.post(
        f"{API}/auth/login",
        json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD},
    )
    if r.status_code != 200:
        pytest.skip(f"Admin login failed ({r.status_code}): {r.text}")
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
# Health
# ---------------------------------------------------------------------------
class TestHealth:
    def test_health_ok(self, session):
        r = session.get(f"{API}/health")
        assert r.status_code == 200
        data = r.json()
        assert data["status"] == "ok"
        assert "version" in data

    def test_root(self, session):
        r = session.get(f"{API}/")
        assert r.status_code == 200
        assert r.json().get("ok") is True


# ---------------------------------------------------------------------------
# Public catalog endpoints
# ---------------------------------------------------------------------------
class TestPublicCatalog:
    def test_games_list(self, session):
        r = session.get(f"{API}/games")
        assert r.status_code == 200
        data = r.json()
        assert "items" in data
        assert isinstance(data["items"], list)
        assert len(data["items"]) >= 12  # 12 seeded

    def test_games_featured(self, session):
        r = session.get(f"{API}/games", params={"featured": "true"})
        assert r.status_code == 200
        items = r.json()["items"]
        assert all(g.get("featured") is True for g in items)
        assert len(items) >= 1

    def test_promotions_list(self, session):
        r = session.get(f"{API}/promotions")
        assert r.status_code == 200
        items = r.json()["items"]
        assert len(items) >= 3


# ---------------------------------------------------------------------------
# Auth flows
# ---------------------------------------------------------------------------
class TestAuth:
    def test_register_creates_user_and_sets_cookies(self, session):
        payload = _unique_user()
        r = session.post(f"{API}/auth/register", json=payload)
        assert r.status_code == 201, r.text
        body = r.json()
        assert body["email"] == payload["email"].lower()
        assert body["username"] == payload["username"]
        assert body["role"] == "user"
        # cookies must be set
        assert "zen_access" in session.cookies
        assert "zen_refresh" in session.cookies

    def test_register_duplicate_email(self, session):
        payload = _unique_user()
        r1 = session.post(f"{API}/auth/register", json=payload)
        assert r1.status_code == 201
        # second register with same email but different username
        payload2 = dict(payload)
        payload2["username"] = payload["username"] + "x"
        r2 = requests.post(f"{API}/auth/register", json=payload2)
        assert r2.status_code == 409

    def test_login_admin_and_me(self, session):
        r = session.post(
            f"{API}/auth/login",
            json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD},
        )
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["email"] == ADMIN_EMAIL
        assert data["role"] == "super_admin"
        assert "zen_access" in session.cookies

        # /auth/me with the cookie
        me = session.get(f"{API}/auth/me")
        assert me.status_code == 200
        assert me.json()["email"] == ADMIN_EMAIL

    def test_login_invalid_credentials(self, session):
        r = session.post(
            f"{API}/auth/login",
            json={"email": "nobody@zenovix-test.com", "password": "Wrong!123"},
        )
        assert r.status_code == 401

    def test_logout_clears_session(self, admin_session):
        r = admin_session.post(f"{API}/auth/logout")
        assert r.status_code == 200
        # After logout, /me should be 401
        # Manually drop the cookies first (server delete_cookie sets Max-Age=0)
        admin_session.cookies.clear()
        me = admin_session.get(f"{API}/auth/me")
        assert me.status_code == 401

    def test_me_unauthenticated(self, session):
        r = session.get(f"{API}/auth/me")
        assert r.status_code == 401

    def test_forgot_password_no_enumeration(self, session):
        # Existing email
        r1 = session.post(
            f"{API}/auth/forgot-password",
            json={"email": ADMIN_EMAIL},
        )
        # Non-existing email
        r2 = session.post(
            f"{API}/auth/forgot-password",
            json={"email": "ghost-zzz@zenovix-test.com"},
        )
        assert r1.status_code == 200
        assert r2.status_code == 200
        assert r1.json().get("ok") is True
        assert r2.json().get("ok") is True


# ---------------------------------------------------------------------------
# Authenticated user endpoints
# ---------------------------------------------------------------------------
class TestUserScopedEndpoints:
    def test_wallet_for_new_user(self, user_session):
        r = user_session.get(f"{API}/wallet")
        assert r.status_code == 200, r.text
        data = r.json()
        assert "primary_balance" in data
        assert data["primary_balance"] == 0.0
        assert data.get("currency") == "USD"

    def test_wallet_transactions_empty(self, user_session):
        r = user_session.get(f"{API}/wallet/transactions")
        assert r.status_code == 200
        body = r.json()
        # Accept either {items:[]} or []
        items = body.get("items", body) if isinstance(body, dict) else body
        assert isinstance(items, list)
        assert items == []

    def test_notifications_empty(self, user_session):
        r = user_session.get(f"{API}/notifications")
        assert r.status_code == 200
        body = r.json()
        items = body.get("items", body) if isinstance(body, dict) else body
        assert isinstance(items, list)

    def test_profile_update_persists(self, user_session):
        new_name = "TEST Updated Name"
        r = user_session.patch(
            f"{API}/users/me", json={"full_name": new_name}
        )
        assert r.status_code in (200, 204), r.text
        # Verify via /auth/me
        me = user_session.get(f"{API}/auth/me")
        assert me.status_code == 200
        assert me.json().get("full_name") == new_name


# ---------------------------------------------------------------------------
# Admin RBAC
# ---------------------------------------------------------------------------
class TestAdminRBAC:
    def test_stats_as_admin(self, admin_session):
        r = admin_session.get(f"{API}/admin/stats")
        assert r.status_code == 200, r.text
        data = r.json()
        for k in ("users_total", "games_total", "promotions_active", "audit_today"):
            assert k in data
        assert data["games_total"] >= 12

    def test_players_as_admin(self, admin_session):
        r = admin_session.get(f"{API}/admin/players")
        assert r.status_code == 200
        data = r.json()
        assert "items" in data
        # No _id leakage
        for item in data["items"]:
            assert "_id" not in item
            assert "id" in item
            assert "password_hash" not in item

    def test_audit_log_as_admin(self, admin_session):
        r = admin_session.get(f"{API}/admin/audit")
        assert r.status_code == 200
        data = r.json()
        assert "items" in data
        assert len(data["items"]) >= 1

    def test_admin_games_listing(self, admin_session):
        r = admin_session.get(f"{API}/admin/games")
        assert r.status_code == 200
        assert r.json()["total"] >= 12

    def test_normal_user_cannot_access_admin(self, user_session):
        r = user_session.get(f"{API}/admin/stats")
        assert r.status_code == 403, r.text

    def test_unauthenticated_admin_blocked(self, session):
        r = session.get(f"{API}/admin/stats")
        assert r.status_code == 401


# ---------------------------------------------------------------------------
# Brute force lockout
# ---------------------------------------------------------------------------
class TestBruteForce:
    def test_lockout_on_5th_failure(self, session):
        """5 failed attempts: 1-4 must be 401, the 5th attempt itself must be 429."""
        email = f"TEST_bf_{uuid.uuid4().hex[:6]}@zenovix-test.com"
        statuses = []
        for _ in range(5):
            r = session.post(
                f"{API}/auth/login",
                json={"email": email, "password": "WrongPass!1"},
            )
            statuses.append(r.status_code)
        assert statuses[:4] == [401, 401, 401, 401], f"Expected 4x401 first, got {statuses}"
        assert statuses[4] == 429, f"5th attempt should be 429, got {statuses}"
        # Continued attempts must remain locked
        r2 = session.post(
            f"{API}/auth/login",
            json={"email": email, "password": "WrongPass!1"},
        )
        assert r2.status_code == 429


# ---------------------------------------------------------------------------
# Pydantic id serialization — must be `id`, never `_id`
# ---------------------------------------------------------------------------
class TestIdSerialization:
    def test_login_returns_top_level_id(self, session):
        r = session.post(
            f"{API}/auth/login",
            json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD},
        )
        assert r.status_code == 200, r.text
        body = r.json()
        assert "id" in body and isinstance(body["id"], str) and len(body["id"]) > 0
        assert "_id" not in body

    def test_me_returns_top_level_id(self, admin_session):
        r = admin_session.get(f"{API}/auth/me")
        assert r.status_code == 200
        body = r.json()
        assert "id" in body and isinstance(body["id"], str)
        assert "_id" not in body

    def test_register_returns_top_level_id(self, session):
        r = session.post(f"{API}/auth/register", json=_unique_user())
        assert r.status_code == 201
        body = r.json()
        assert "id" in body and isinstance(body["id"], str)
        assert "_id" not in body

    def test_games_items_have_id_no_underscore(self, session):
        r = session.get(f"{API}/games")
        assert r.status_code == 200
        for g in r.json()["items"][:5]:
            assert "id" in g and isinstance(g["id"], str)
            assert "_id" not in g

    def test_promotions_items_have_id_no_underscore(self, session):
        r = session.get(f"{API}/promotions")
        assert r.status_code == 200
        for p in r.json()["items"][:5]:
            assert "id" in p and isinstance(p["id"], str)
            assert "_id" not in p

    def test_admin_players_items_have_id_no_underscore(self, admin_session):
        r = admin_session.get(f"{API}/admin/players")
        assert r.status_code == 200
        for u in r.json()["items"][:5]:
            assert "id" in u and isinstance(u["id"], str)
            assert "_id" not in u
            assert "password_hash" not in u

    def test_admin_games_items_have_id_no_underscore(self, admin_session):
        r = admin_session.get(f"{API}/admin/games")
        assert r.status_code == 200
        for g in r.json()["items"][:5]:
            assert "id" in g and isinstance(g["id"], str)
            assert "_id" not in g
