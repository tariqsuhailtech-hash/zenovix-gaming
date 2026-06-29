# Zenovix Core Platform — PRD & Roadmap

## Original Problem Statement
Build the production-grade **Zenovix Core Platform Foundation** — the core that will eventually power 100+ games, millions of users, multiple APIs, white-label deployments. Constitution: 4 supplied documents (Gaming Master Blueprint × 21 vols, Zenovix Design Language × 10 vols, Kimi Master Design Prompt × 12 vols, Kimi Design ZIP).

> Foundation only — NO games, NO RNG, NO bet logic, NO real-money calcs until the platform is locked.

## Stack
- **Frontend:** React 19 (CRA + craco), Tailwind, lucide-react, shadcn/ui, sonner, BrowserRouter
- **Backend:** FastAPI, Motor (Mongo), Pydantic v2, PyJWT, bcrypt, pyotp, websockets, python-dotenv
- **DB:** MongoDB (single instance, foundation-grade)
- **Auth:** Custom JWT (HS256), httpOnly + Secure + SameSite=None cookies, RBAC (user / admin / super_admin), brute-force lockout (5 / 15 min email-keyed)
- **Design:** Zenovix Design Language v1 (Cormorant Garamond + Inter + JetBrains Mono, obsidian/amber palette)

## Phase 1 — DONE (2026-06-29)
Identity + RBAC + Wallet (basic) + Games/Promotions/Notifications catalogue + Admin console + Full Zenovix design system port.

## Phase 2 — DONE (2026-06-29)
### Modules shipped (`/app/backend/app/`)
| Module | Purpose |
|---|---|
| `ledger/` | Double-entry ledger, multi-wallet (main/bonus/reward + house), transaction state machine, rollback compensation, balanced posting enforcement, insufficient-funds prevention |
| `engine/` | `GameProviderAdapter` ABC, `GameRegistry`, `GameSessionManager`, async `EventBus` (in-process + Mongo-persisted), `GameLifecycleManager`, `InternalStubAdapter` |
| `security_ext/` | `TwoFactorService` (TOTP enroll/activate/disable), `KycService` (state-machine with validated transitions), `DeviceService`, `SessionService`, `RateLimiter` (Mongo fixed-window), `RiskService` (rule-based scoring), `IpIntelligenceService` (pluggable adapter) |
| `payments/` | `PaymentAdapter` ABC, `PaymentRegistry`, `StubPaymentAdapter`, `PaymentService` (intent + webhook normaliser) |
| `referral/` | `ReferralEngine` (codes + attribution), `CommissionEngine`, `VipEngine` (6 tiers with cashback + points → tier mapping), `AchievementEngine`, `PromotionRuleEngine` (declarative `match` + `reward`) |
| `notifications_ext/` | `NotificationChannel` ABC, `InApp/Email/Sms/Push` channels with adapter slots, template registry, `NotificationDispatcher` with persistent job queue |
| `realtime/` | `RealtimeManager` (WebSocket pub/sub) with per-topic subscriptions |
| `admin_ext/` | `PERMISSIONS` matrix + `has_permission()`, `FeatureFlagService` (7 default flags), `MaintenanceService` |

### Endpoints (new in Phase 2)
- **Ledger:** `GET /api/ledger/wallets`, `GET /api/ledger/transactions`, `POST /api/ledger/admin/adjust`
- **Engine:** `GET /api/engine/providers`, `POST /api/engine/sessions`, `DELETE /api/engine/sessions/{id}`, `GET /api/engine/sessions/me`
- **Security:** `POST /api/security/2fa/{enroll,activate,disable}` · `GET /api/security/2fa/status` · `POST /api/security/kyc/submit` · `GET /api/security/kyc/me|queue` · `POST /api/security/kyc/{user}/review` · `GET /api/security/devices,sessions` · `POST|DELETE /api/security/devices/{fp}/trust|revoke` · `GET /api/security/risk/{user}` · `POST /api/security/risk/{user}/{flag,clear}`
- **Payments:** `GET /api/payments/providers,intents/me` · `POST /api/payments/intents,webhook/{provider}`
- **Loyalty:** `GET /api/loyalty/{vip,referral,achievements,promotion-rules,commission/rules}/me` · `POST /api/loyalty/referral/attribute` · `POST /api/loyalty/{vip,achievements}/{user}/add-points|grant`
- **Admin:** `GET /api/admin/{permissions,feature-flags,maintenance}` · `PUT /api/admin/{feature-flags/{key},maintenance}`
- **WebSocket:** `wss://…/api/ws?token=…`

### Frontend additions
- `pages/Hub.jsx` — Player Hub composite (wallets · VIP progress · achievements · referral · 2FA enrol · KYC submit)
- `pages/admin/AdminFlags.jsx` — feature flag toggles
- `pages/admin/AdminMaintenance.jsx` — maintenance mode + banner message
- `pages/admin/AdminKyc.jsx` — KYC review queue
- `components/MaintenanceBanner.jsx` — site-wide banner polling /api/admin/maintenance

### Quality
- 27/27 new Phase 2 backend tests **passing** (`/app/backend/tests/test_zenovix_phase2.py`)
- 100% of new frontend flows verified by testing subagent (iteration 3)
- 36/37 Phase 1 regression tests still passing (1 known brute-force replica-IP edge case)
- WebSocket smoke test live: unauth → 4401 close, auth → ping/pong RT loop

## Phase 3 — Next Up
- **Wire 2FA into the login flow** (token-exchange protocol — currently only enrolled, not enforced)
- **Wallet financial flows** — connect payment intents → ledger postings on webhook success
- **Real payment adapters** — Stripe + crypto using the existing `PaymentAdapter` interface
- **Notification dispatchers** — Resend/SendGrid for email, Twilio for SMS, FCM for push
- **Background workers** — retry queue for failed `notification_jobs`, KYC OCR pipeline
- **Object storage adapter** — for KYC document uploads (currently metadata only)
- **WebSocket client** — frontend hook to subscribe to `user.<id>` topics
- **Developer portal & SDK foundation**

## Phase 4 — Game Layer (first real games)
- Implement first internal RNG provider via the existing `GameProviderAdapter`
- Wire game events → wallet bet/win postings (the engine and ledger are ready)
- Player session HUD, real-time game stream

## Phase 5 — Enterprise
- Analytics warehouse + executive dashboards
- AI personalisation & fraud detection
- Multi-region deploy, Redis cache, read replicas
- Certification (eCOGRA / GLI-19 / MGA / UKGC)

## Backlog (post-Phase-2)
**P0:** background notification retry worker; ingress rule for /api/ws documented; x-forwarded-for in audit/brute-force; KYC document upload + object storage; ledger transaction Mongo session for true atomicity.
**P1:** 2FA enforced login; payment adapters (Stripe, USDT); referral commission auto-payout; achievement triggers wired to engine events; ws frontend hook.
**P2:** i18n; theme switcher; soft-delete + GDPR export; A/B framework; admin segment tags.
