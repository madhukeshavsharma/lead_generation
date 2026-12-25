---
name: ui
description: >-
  Client-only execution mode for Sofons. Activate immediately when
  the user invokes /ui or requests changes scoped exclusively to the client UI.
---

# Client-Only Execution Skill (`/ui`)

Execute the user's request strictly within `client/`, preserving complete deployment independence from `backend/`.

## Scope Guardrails

1. **Client Files Only:** Create, edit, and delete files ONLY inside `client/` (and `docs/BACKEND_API_SPEC.md` whenever the UI change adds or updates backend API requirements, plus `docs/` if explicitly asked). Do **not** modify any files in `backend/`.
2. **Zero Backend Coupling:** Never import from `../backend`. Keep API types, Zod schemas, and DTOs self-contained inside `client/src/shared/contracts/` and API base URLs configurable via `VITE_API_BASE_URL`.
3. **Architecture Alignment:** Follow the feature-sliced structure and rules defined in `docs/ARCHITECTURE.md`:
   - `client/src/app/` — App shell, providers, router
   - `client/src/design-system/` — `--lg-*` tokens (`tokens.css`), optical glass layers (`glass.css`), and reusable primitives
   - `client/src/shared/` — API client, contracts, hooks, utilities
   - `client/src/features/<feature>/` — Domain UI modules

## Liquid Glass & Theme Rules

- Always use `--lg-*` CSS custom properties and `.lg-glass-*` layer classes rather than hardcoded hex colors so both **Light Mode** and **Dark Mode** stay consistent.
- Ensure WCAG AA contrast on translucent surfaces, tabular numbers (`lg-tabular`) for prices/MOQs/scores, and support `prefers-reduced-transparency` and `prefers-reduced-motion`.
- If backend endpoints for the requested UI do not exist yet, keep API calls cleanly typed behind `client/src/shared/api/` and clearly document the expected contract/endpoints in `docs/BACKEND_API_SPEC.md` (both feature section and Changelog).

## Verification & Living Instructions (Required Before Finishing)

1. **Update `client/AGENTS.md` (and `docs/BACKEND_API_SPEC.md` when needed):** Read `client/AGENTS.md` before starting, add or update any new UI rules, conventions, design tokens, or feature instructions introduced by the prompt (plus a concise Changelog entry), and update `docs/BACKEND_API_SPEC.md` whenever the change introduces or alters backend API requirements.
2. **Run Client Checks:** Run all checks independently inside `client/`:

```bash
cd client && npm run typecheck && npm run lint && npm run build
```
