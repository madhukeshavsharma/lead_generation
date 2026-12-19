---
description: Living Backend instructions, security/API rules, and prompt-driven updates for Sofons.
---

# Backend (`backend/`) Living Instructions — Sofons

> **Maintenance Rule:** Whenever a user prompt adds or changes backend requirements, schemas, endpoints, security policies, or rules, **add or update the corresponding instruction here** and append a concise entry to the Changelog at the bottom. Never leave stale or contradictory rules.

## 1. Deployment & Project Boundaries
- `backend/` is a standalone Node.js + TypeScript + Fastify 5 + Drizzle ORM + Zod API (`backend/package.json`, `backend/Dockerfile`, `backend/docker-compose.yml`).
- **Zero Frontend Coupling:** Never import from `../frontend`. Request/response contracts, error codes, and shared constants live in `backend/src/contracts/`.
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
