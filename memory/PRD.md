# Zenovix Core Platform — PRD & Roadmap

## Original Problem Statement
Build the production-grade **Zenovix Core Platform Foundation** — the core that will eventually power 100+ games, millions of users, multiple APIs, white-label deployments. Constitution: 4 supplied documents (Gaming Master Blueprint × 21 vols, Zenovix Design Language × 10 vols, Kimi Master Design Prompt × 12 vols, Kimi Design ZIP). Phase 1 builds the foundation — **no games, no betting logic, no RNG, no financial calculations**.

## Stack
- **Frontend:** React 19 (CRA + craco), Tailwind, lucide-react, shadcn/ui, sonner, BrowserRouter
- **Backend:** FastAPI, Motor (Mongo), Pydantic v2, PyJWT, bcrypt, python-dotenv
- **DB:** MongoDB (single instance, foundation-grade)
- **Auth:** Custom JWT (HS256), httpOnly + Secure + SameSite=None cookies, RBAC (user / admin / super_admin), brute-force lockout (email-keyed, 5 attempts / 15 min)
- **Design:** Zenovix Design Language v1 (Cormorant Garamond display + Inter body + JetBrains Mono numerics, obsidian #050505 + amber #D4A853, glass-card pattern, shimmer dividers, drifting glow orbs)

## Phase 1 — DONE (2026-06-29)
**Frontend pages:** Home, Games, GameDetail, Promotions, VIP, Support, Login, Register, ForgotPassword, Dashboard, Wallet, Profile, Notifications, AdminLayout, AdminDashboard, AdminPlayers, AdminGames, AdminAudit.

**Backend modules:** `app/config.py` (env), `app/db.py` (Mongo + index + seed), `app/security.py` (bcrypt + JWT + cookies + RBAC deps), `app/models.py` (BaseDocument + PyObjectId), `app/routes/{health, auth, users, wallet, games, promotions, notifications, admin}.py`.

**Endpoints:**
- `GET /api/health`
- `POST /api/auth/{register,login,logout,refresh,forgot-password,reset-password}` · `GET /api/auth/me`
- `GET|PATCH /api/users/me`
- `GET /api/wallet` · `GET /api/wallet/transactions`
- `GET /api/games` · `GET /api/games/{slug}`
- `GET /api/promotions`
- `GET /api/notifications` · `POST /api/notifications/{id}/read` · `POST /api/notifications/read-all`
- `GET /api/admin/{stats,players,games,audit}`

**Security:** bcrypt (12 rounds default), JWT HS256 access (15 min) + refresh (7 days), httpOnly Secure SameSite=None cookies, brute-force lock (email-keyed), CORS regex for emergent preview, error envelope `{ok:false, detail:string}`.

**Seed data:** super-admin (admin@zenovix.com), 12 demo games, 3 demo promotions.

## Phase 2 — Next Up
- Game Engine foundation (RNG service, session orchestration, provider adapter interface)
- Wallet financial flows (deposits, withdrawals, transactions, wager limits, KYC gate)
- Real money flows + payment integration (Stripe/crypto adapters)
- Promotion engine (bonus calc, wagering tracker)
- 2FA (TOTP) + KYC document upload
- Real-time notifications (WebSocket)

## Phase 3 — Platform Layer
- Developer Portal (API keys, SDK docs, sandbox)
- Public SDK (JS / TS / Python)
- White-label brand provisioning
- Provider integration marketplace
- Multi-currency + FX

## Phase 4 — Enterprise
- Analytics warehouse + executive dashboards
- AI-powered personalisation, fraud detection
- Cloud scale (Redis cache, read replicas, multi-region)
- Certification (eCOGRA, GLI-19, MGA, UKGC)

## P0 / P1 / P2 Backlog (post-Phase-1)
**P0:**
- TTL index on `login_attempts` (auto-clear after 15 min)
- X-Forwarded-For audit logging for login
- Real notification creation hooks (registration → welcome notification)
- Game thumbnails (asset pipeline)
- E2E tests for admin moderation actions

**P1:**
- 2FA TOTP enrolment + recovery codes
- KYC document upload + verification queue (admin)
- Notification preferences (email / sms / push toggles)
- Audit log filter / search / export
- i18n hook (English baseline)

**P2:**
- Theme switcher (light theme accessibility)
- A/B experiment framework
- Player segmentation tags
- Soft-delete + GDPR data export
