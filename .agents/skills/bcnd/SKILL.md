---
name: bcnd
description: >-
  Backend-only execution mode for Sofons. Activate immediately when
  the user invokes /bcnd or requests changes scoped exclusively to the backend API.
---

# Backend-Only Execution Skill (`/bcnd`)

Execute the user's request strictly within `backend/`, preserving complete deployment independence from `frontend/`.

## Scope Guardrails

1. **Backend Files Only:** Create, edit, and delete files ONLY inside `backend/` (and `docs/` only if explicitly asked to update docs). Do **not** modify any files in `frontend/`.
2. **Zero Frontend Coupling:** Never import from `../frontend`. Keep request/response Zod schemas, error codes, and DTOs self-contained inside `backend/src/contracts/` (and module schemas), aligned with `docs/BACKEND_API_SPEC.md`, and allow cross-origin frontend deployments via `CORS_ORIGIN`.
3. **Architecture Alignment:** Follow the Modular Monolith structure and rules in `docs/ARCHITECTURE.md`:
   - `backend/src/config/` — Zod-validated env, Pino logger with secret redaction
   - `backend/src/db/` — Drizzle pool, schema, and versioned migrations (`drizzle-kit`)
   - `backend/src/contracts/` — API contracts & RFC 7807 `ProblemDetails`
   - `backend/src/modules/<module>/` — Cohesive module boundaries (routes → service → repository → policies)

## Security & Engineering Rules

- Validate all inputs (`params`, `query`, `body`) with Zod and throw `AppError` for structured RFC 7807 `application/problem+json` responses.
- Enforce server-derived tenant isolation (`orgId` from verified auth/membership context) and RBAC role checks on every protected route.
- Never log secrets, passwords, OTPs, or tokens; never commit `.env` files.
- Use explicit Drizzle migrations for any database schema changes.

## Verification & Living Instructions (Required Before Finishing)

1. **Update `backend/AGENTS.md`:** Read `backend/AGENTS.md` before starting, and add or update any new backend rules, schemas, API/security policies, or feature instructions introduced by the prompt (plus a concise Changelog entry).
2. **Run Backend Checks:** Run all checks independently inside `backend/`:

```bash
cd backend && npm run typecheck && npm run lint && npm run build
```
