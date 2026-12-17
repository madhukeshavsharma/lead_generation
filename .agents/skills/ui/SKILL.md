---
name: ui
description: >-
  Frontend-only execution mode for Sofons. Activate immediately when
  the user invokes /ui or requests changes scoped exclusively to the frontend UI.
---

# Frontend-Only Execution Skill (`/ui`)

Execute the user's request strictly within `frontend/`, preserving complete deployment independence from `backend/`.

## Scope Guardrails

1. **Frontend Files Only:** Create, edit, and delete files ONLY inside `frontend/` (and `docs/` only if explicitly asked to update docs). Do **not** modify any files in `backend/`.
2. **Zero Backend Coupling:** Never import from `../backend`. Keep API types, Zod schemas, and DTOs self-contained inside `frontend/src/shared/contracts/` and API base URLs configurable via `VITE_API_BASE_URL`.
3. **Architecture Alignment:** Follow the feature-sliced structure and rules defined in `docs/ARCHITECTURE.md`:
   - `frontend/src/app/` — App shell, providers, router
   - `frontend/src/design-system/` — `--lg-*` tokens (`tokens.css`), optical glass layers (`glass.css`), and reusable primitives
   - `frontend/src/shared/` — API client, contracts, hooks, utilities
   - `frontend/src/features/<feature>/` — Domain UI modules

## Liquid Glass & Theme Rules

- Always use `--lg-*` CSS custom properties and `.lg-glass-*` layer classes rather than hardcoded hex colors so both **Light Mode** and **Dark Mode** stay consistent.
- Ensure WCAG AA contrast on translucent surfaces, tabular numbers (`lg-tabular`) for prices/MOQs/scores, and support `prefers-reduced-transparency` and `prefers-reduced-motion`.
- If backend endpoints for the requested UI do not exist yet, keep API calls cleanly typed behind `frontend/src/shared/api/` and clearly report what backend contract is expected.

## Verification & Living Instructions (Required Before Finishing)

1. **Update `frontend/AGENTS.md`:** Read `frontend/AGENTS.md` before starting, and add or update any new UI rules, conventions, design tokens, or feature instructions introduced by the prompt (plus a concise Changelog entry).
2. **Run Frontend Checks:** Run all checks independently inside `frontend/`:

```bash
cd frontend && npm run typecheck && npm run lint && npm run build
```
