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
- All endpoints live under `/api/v1/...` and validate `params`, `query`, and `body` via Zod.
- Errors must return RFC 7807 `application/problem+json` via `AppError` / global error handler—never leak stack traces or internal DB errors in responses.
- Security middleware: `@fastify/helmet` CSP headers and strict `CORS_ORIGIN` allowlist with `credentials: true` for independent frontend origins.
- Enforce server-derived tenant isolation (`orgId` from verified auth/membership context) and RBAC checks on all protected domain queries/mutations (v2+). Every account/organization inherently supports both Buyer and Supplier workflows—do not require or gate on an account-level `BUYER`/`SUPPLIER` role flag.
- All database schema updates must use versioned Drizzle migrations (`npm run db:generate` / `npm run db:migrate`).
- Never log passwords, OTPs, JWTs, or auth headers; never commit `.env` files.

## 4. Code Quality & Verification
- Strict TypeScript (`strict`, `noUncheckedIndexedAccess`, `noImplicitOverride`, `NodeNext` `.js` relative imports) — zero `any`.
- Required checks before completing any `/bcnd` or `/both` task:
  ```bash
  cd backend && npm run typecheck && npm run lint && npm run build
  ```

## 5. Product & Brand Metadata (`backend/src/contracts/common.ts`)
- **Product Name:** `Sofons` (`sofons-api`) | **Domain:** `sofons.tech` | **Error Type URI Base:** `https://api.sofons.tech/errors`
- **Company:** `zcel India LLP`, Bengaluru, India
- **Contacts:** `+91 9522990120`, `info@sofons.tech`, `sales@sofons.tech`

## 6. Instruction Changelog
- **v1 (Setup):** Initialized standalone `backend/` with Fastify 5, Drizzle `pg` pool, Zod env validation, Pino redaction, Helmet/CORS, RFC 7807 error handler, `/api/v1/health` + `/api/v1/ready`, `Dockerfile`, and `backend/docker-compose.yml`.
- **v1.1 (Brand):** Configured Sofons (`sofons.tech`) & zcel India LLP identity in `contracts/common.ts`, `errors.ts`, `routes/health.ts`, and `.env.example`.
- **v1.2 (Unified Accounts):** Updated V1 contracts & domain rules so every account/organization natively supports both Buyer and Supplier workflows without an `accountRole` / `role_type` field.
