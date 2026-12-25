---
description: Living Backend instructions, security/API rules, and prompt-driven updates for Sofons.
---

# Backend (`backend/`) Living Instructions — Sofons

> **Maintenance Rule:** Whenever a user prompt adds or changes backend requirements, schemas, endpoints, security policies, or rules, **add or update the corresponding instruction here** and append a concise entry to the Changelog at the bottom. Never leave stale or contradictory rules.

## 1. Deployment & Project Boundaries
- `backend/` is a standalone Node.js + TypeScript + Fastify 5 + Drizzle ORM + Zod API (`backend/package.json`, `backend/Dockerfile`, `backend/docker-compose.yml`).
- **Zero Client Coupling:** Never import from `../client`. Request/response contracts, error codes, and shared constants live in `backend/src/contracts/`.
- Local infrastructure (`postgres`, `redis`, `minio`, `mailpit`) is managed inside `backend/docker-compose.yml`.

## 2. Directory Conventions (`backend/src/`)
- `config/` — `env.ts` (Zod-validated `backend/.env`), `logger.ts` (Pino with secret redaction).
- `contracts/` — API DTOs, Zod schemas, `ERROR_CODES`, `ProblemDetails` types.
- `db/` — `index.ts` (`pg` Pool + Drizzle instance + `checkDatabaseHealth`), `schema.ts`, and versioned Drizzle migrations in `backend/drizzle/`.
- `shared/` — `errors.ts` (`AppError`, RFC 7807 `application/problem+json` error handler).
- `routes/` & `modules/` — Route handlers and modular monolith domain boundaries (routes → service → repository → policies).

## 3. Security, API & Database Rules
- All endpoints live under `/api/v1/...` and validate `params`, `query`, and `body` via Zod. Implement endpoints and payloads to match `docs/BACKEND_API_SPEC.md`.
- Errors must return RFC 7807 `application/problem+json` via `AppError` / global error handler—never leak stack traces or internal DB errors in responses.
- Security middleware: `@fastify/helmet` CSP headers and strict `CORS_ORIGIN` allowlist with `credentials: true` for independent frontend origins.
- Enforce server-derived tenant isolation (`orgId` from verified auth/membership context) and RBAC checks on all protected domain queries/mutations (v2+). Every account/organization inherently supports both Buyer and Supplier workflows—do not require or gate on an account-level `BUYER`/`SUPPLIER` role flag.
- All database schema updates must use versioned Drizzle migrations (`npm run db:generate` / `npm run db:migrate`).
- Never log passwords, OTPs, JWTs, or auth headers; never commit `.env` files.

## 4. Code Quality & Verification
- Strict TypeScript (`strict`, `noUncheckedIndexedAccess`, `noImplicitOverride`, `NodeNext` `.js` relative imports) — zero `any`.
- Required checks before completing any `/bcnd` or `/both` task:
  ```bash
  cd backend && npm run typecheck && npm run lint && npm run build && npm test
  ```

## 5. Product & Brand Metadata (`backend/src/contracts/common.ts`)
- **Product Name:** `Sofons` (`sofons-api`) | **Domain:** `sofons.tech` | **Error Type URI Base:** `https://api.sofons.tech/errors`
- **Company:** `zcel India LLP`, Bengaluru, India
- **Contacts:** `+91 9522990120`, `info@sofons.tech`, `sales@sofons.tech`

## 6. Instruction Changelog
- **v1 (Setup):** Initialized standalone `backend/` with Fastify 5, Drizzle `pg` pool, Zod env validation, Pino redaction, Helmet/CORS, RFC 7807 error handler, `/api/v1/health` + `/api/v1/ready`, `Dockerfile`, and `backend/docker-compose.yml`.
- **v1.1 (Brand):** Configured Sofons (`sofons.tech`) & zcel India LLP identity in `contracts/common.ts`, `errors.ts`, `routes/health.ts`, and `.env.example`.
- **v1.2 (Unified Accounts):** Updated V1 contracts & domain rules so every account/organization natively supports both Buyer and Supplier workflows without an `accountRole` / `role_type` field.
- **v1.3 (API Blueprint Sync):** Linked `docs/BACKEND_API_SPEC.md` as the comprehensive request/response contract specification aligned with all frontend modules.
- **v1.4 (Version V1 Implementation):** Implemented V1 Modular Monolith routes (`auth`, `profile`, `contact`), Drizzle PostgreSQL schema & initial migration (`0000_vengeful_slipstream.sql`: `companies`, `users`, `company_documents`, `refresh_sessions`, `password_reset_tokens`, `public_contact_submissions`), `scrypt` password hashing, HS256 JWT + `HttpOnly` refresh token rotation with family reuse detection, rate limiters, strict 3-category validation (`Chemical | APIs | Pharma`), and V1 integration tests (`npm test`).
- **v1.5 (Version V2 Implementation):** Added V2 Drizzle tables (`supplier_products`, `buyer_requirements`), synchronized Zod contracts (`contracts/catalog.ts`, `contracts/buyerCatalog.ts`, `contracts/leads.ts`), tenant-isolated CRUD/status endpoints (`/products/*`, `/requirements/*`) with duplicate SKU/RFQ `409 CONFLICT` handling, public `GET /leads` (`?q=&kind=&category=`) and anonymized `GET /activity-feed` backed by PostgreSQL, plus V2 integration tests (`src/tests/v2.test.ts`).
- **v1.6 (Version V3 Implementation):** Added V3 Drizzle tables (`trade_matches`, `inquiries`, `inquiry_messages`), synchronized `contracts/matches.ts` & `contracts/inquiries.ts`, dynamic compatibility matching engine (`GET /matches`, `PATCH /matches/:id/status`), and full two-sided Inquiry negotiation routes (`/inquiries/*`: Connect idempotency, reply-lock gating until counterparty responds, triage `ACCEPTED|ON_HOLD|DECLINED`, block/report moderation, irreversible `DEAL_CLOSED|DEAL_DECLINED`, and strict masking of locked contacts), plus `alreadyConnected` hydration in `GET /leads` and `src/tests/v3.test.ts`.
- **v1.7 (Version V4 Implementation):** Added V4 Drizzle tables (`contact_unlocks`, `support_tickets`), synchronized `contracts/company.ts` & `contracts/support.ts`, atomic subscription-billed `POST /inquiries/:id/unlock-contact` with idempotent credit deduction, privacy-safe `GET /companies/unlocked` & `GET /companies/:companyId`, `POST /profile/documents` + `DELETE /profile/documents/:docId`, and `/support/tickets/*`, plus `src/tests/v4.test.ts`.
- **v1.8 (Version V5 Implementation):** Added V5 Drizzle tables (`notifications`, `audit_logs`), document review columns (`verification_status`, `review_notes`, `reviewed_at`), user RBAC role (`MEMBER | ADMIN`) with `requireAdmin` guard, real-time tenant-scoped SSE streaming (`GET /events`) backed by `platformEventBus`, `/notifications/*`, `/kyc/status`, `/kyc/submit`, `/admin/kyc/*`, `/audit-logs`, and `src/tests/v5.test.ts` (cleared Fastify `disableRequestLogging` deprecation notice).
- **v1.9 (10-Minute `/events` JSON Polling Support):** Extended `GET /api/v1/events` with `Accept: application/json` content negotiation returning `{ data, unreadCount, serverTime, pollIntervalMs: 600000 }` (`EVENTS_POLL_INTERVAL_MS = 10 * 60 * 1000` in `contracts/v5.ts`) for 10-minute client polling while preserving `text/event-stream` SSE behavior.
- **v1.10 (Sample Database Seeder):** Added idempotent `backend/src/db/seed.ts` (`npm run db:seed`) seeding 5 Chemical/APIs/Pharma accounts (`companies`, `users`, `company_documents`) with full regulatory & corporate profiles alongside `10` `PUBLISHED` supplier products and `10` `OPEN` CAS-aligned buyer requirements, plus `3` supplier products & `3` buyer requirements for `madhukeshavsharma@gmail.com` (preserving existing credentials/profile if already signed up).
- **v1.11 (Pre-Unlock Inquiry Identity Masking):** Updated `mapInquiryRow` in `modules/inquiries/inquiries.service.ts` to mask `counterpartyCompany`, `counterpartyContact`, city location, and counterparty chat `senderName` with stars (`*`) whenever `contactUnlocked === false`, revealing full identity fields only after `POST /inquiries/:id/unlock-contact`.
- **v1.12 (Saved Favorites & Own-Listing Exclusion):** Added `favorite_leads` Drizzle table + migration `0006_huge_zarek.sql`, `contracts/favorites.ts`, and `modules/favorites/*` (`GET /api/v1/favorites`, `POST /api/v1/favorites`, `DELETE /api/v1/favorites/:id` accepting favorite ID or raw `itemId`, rejecting own-company listings with `400`); excluded authenticated `viewerCompanyId`'s own products & buyer RFQs from `GET /api/v1/leads` (`leads.service.ts`) and own `counterpartyCompanyId` from `GET /api/v1/matches` (`matches.service.ts`).
- **v1.13 (Account Verification Hold & Tiered Subscription Quotas):** Added Drizzle migration `0007_windy_kylun.sql` (`account_status`, `subscription_tier`, `buyer_lead_limit/remaining`, `supplier_lead_limit/remaining`, `company_contact_limit/remaining`, `company_view_limit`, `subscription_unlock_credits` defaulting to `0`), `contracts/subscription.ts`, `db:verify-all` (`src/db/verifyAllAccounts.ts`), and `modules/subscription/*` (`GET /api/v1/subscription/plans`, `GET /api/v1/subscription`, `POST /api/v1/subscription/upgrade`, `PATCH /api/v1/admin/subscriptions/:companyId`); new signups stay in `PENDING_VERIFICATION` hold without tokens (`403 ACCOUNT_PENDING_VERIFICATION` on login) until admin verifies, auto-activating Free Tier (`10` buyer leads, `1` supplier lead, `1` company contact, `0` company views); enforced atomic deduction + `403 QUOTA_EXCEEDED` across `POST /requirements`, `POST /products`, `POST /inquiries`, and `POST /inquiries/:id/unlock-contact`.
- **v1.14 (Admin Portal Operations API & Port 3000 CORS):** Added `contracts/admin.ts` and `modules/admin/*` (`GET /api/v1/admin/overview`, `GET/PATCH /api/v1/admin/accounts/*`, `GET/PATCH /api/v1/admin/listings/*`, `GET/PATCH /api/v1/admin/moderation/reports/*`, `GET/PATCH /api/v1/admin/support/tickets/*`, `GET /api/v1/admin/audit-logs`), exposed `role` on `UserProfile` (`auth.repository.ts`), and added `http://localhost:3000` to default `CORS_ORIGIN` (`config/env.ts`, `.env.example`) for the standalone `admin/` console.
- **v1.15 (Admin Support Tickets, Creation & Public Contacts Inbox):** Enriched `GET /api/v1/admin/support/tickets` (`userName`, `userPhone`, `createdByAdmin`, `priority`/`category`/`q` filtering), added `POST /api/v1/admin/support/tickets` (sets `createdByAdmin = true` so creator name resolves as `"Admin"` via `0008_eager_arachne.sql`), added `GET /api/v1/admin/support/contacts`, added `publicContactsCount` to `/admin/overview`, and guarded `PATCH /api/v1/admin/accounts/:companyId/status` against locking/suspending the admin's own organization.
- **v1.16 (Single-Admin Creation API & Admin Password Change):** Added `GET /api/v1/admin/exists`, `POST /api/v1/admin/create` (advisory-locked single-admin enforcement returning `409 CONFLICT` if an admin already exists), and `POST /api/v1/admin/change-password` (`requireAdmin`); kept `admin@sofons.com` as the sole `ADMIN` account in `db/seed.ts`.
