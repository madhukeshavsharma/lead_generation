---
description: Root instructions for the Sofons (zcel India LLP) dual-project repository and living instruction maintenance.
---

# Repository Instructions (`Sofons` / `lead_generation`)

## Product & Company Baseline
- **Product:** Sofons (`sofons.tech`)
- **Company:** zcel India LLP — Bengaluru, India
- **Contacts:** `+91 9522990120` | `info@sofons.tech` | `sales@sofons.tech`

## Project Topology
- `client/`, `admin/`, and `backend/` are **completely independent, separately deployable projects**. Never introduce root `package.json` workspaces or cross-folder imports between them.
- Master architecture, security, Liquid Glass theme, and 5-version roadmap live in `docs/ARCHITECTURE.md`.
- Complete backend API endpoints, Zod request/response payloads, business rules, and DB entity blueprint required by the client portal live in `docs/BACKEND_API_SPEC.md`.
- Standalone React Admin Portal blueprint & endpoints live in `docs/ADMIN_PANEL_SPEC.md`.

## Living Instruction Maintenance Rule (Mandatory)
Whenever a user prompt introduces, modifies, or clarifies a requirement, rule, convention, design token, API contract, or workflow:
1. **Client UI changes / instructions** → Add or update the relevant section and changelog entry in `client/AGENTS.md`. If the client change adds or modifies functionality requiring backend support (new/updated endpoints, request/response fields, validation, or business rules), **also update both the corresponding feature section and the Changelog in `docs/BACKEND_API_SPEC.md`**.
2. **Admin UI changes / instructions** → Add or update `admin/AGENTS.md`.
3. **Backend changes / instructions** → Add or update the relevant section and changelog entry in `backend/AGENTS.md`.
4. **Full-stack changes (`/both`)** → Update **`client/AGENTS.md`**, **`backend/AGENTS.md`**, and **`docs/BACKEND_API_SPEC.md`** (keeping their shared API contracts in sync).
5. Keep entries concise and non-redundant: update an existing bullet if a rule changes rather than leaving stale/contradictory instructions.
