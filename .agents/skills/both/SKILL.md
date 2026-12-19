---
name: both
description: >-
  Full-stack execution mode for both frontend and backend in Sofons.
  Activate immediately when the user invokes /both or requests an end-to-end feature
  spanning UI and API while keeping both projects independently deployable.
---

# Full-Stack Execution Skill (`/both`)

Implement an aligned end-to-end vertical slice across `backend/` and `frontend/`, strictly preserving their independent build and deployment boundaries.

## Architecture & Contract Rules

1. **Maintain Independent Deployability:**
   - Never introduce root workspace dependencies or cross-folder imports between `frontend/` and `backend/`.
   - Keep `backend/src/contracts/` and `frontend/src/shared/contracts/` strictly synchronized for all DTOs, Zod validation rules, enums, pagination envelopes, and RFC 7807 error codes.
   - Ensure cross-origin compatibility (`CORS_ORIGIN`, `credentials: 'include'` on cookie auth endpoints, `VITE_API_BASE_URL`).
2. **Recommended Implementation Order:**
   1. **Backend (`backend/`):** Schema/migrations → Zod contracts & validation → service/repository with tenant & RBAC enforcement → Fastify routes → verify `backend/` checks.
   2. **Frontend (`frontend/`):** Synchronized contracts → typed API client hooks → feature UI using Liquid Glass `--lg-*` Light/Dark tokens → verify `frontend/` checks.
   3. **End-to-End Verification:** Confirm API and UI work together cleanly with Light & Dark mode states checked.

## Quality & Security Gates

- Follow all security, modular monolith, and Liquid Glass theme standards in `docs/ARCHITECTURE.md`.
- Zero `any` in TypeScript; strict error handling (`ProblemDetails`); no leaked secrets or unmasked internal fields.

## Verification & Living Instructions (Required Before Finishing)

1. **Update `frontend/AGENTS.md`, `backend/AGENTS.md`, and `docs/BACKEND_API_SPEC.md`:** Read both `AGENTS.md` files before starting, and add or update any new UI/backend rules, contracts, or feature instructions introduced by the prompt across `frontend/AGENTS.md`, `backend/AGENTS.md`, and `docs/BACKEND_API_SPEC.md` (including feature section + Changelog).
2. **Run Both Project Checks:** Run verification independently in **both** projects:

```bash
cd backend && npm run typecheck && npm run lint && npm run build
cd frontend && npm run typecheck && npm run lint && npm run build
```
