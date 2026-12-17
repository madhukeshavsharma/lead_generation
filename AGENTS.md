---
description: Root instructions for the Sofons (zcel India LLP) dual-project repository and living instruction maintenance.
---

# Repository Instructions (`Sofons` / `lead_generation`)

## Product & Company Baseline
- **Product:** Sofons (`sofons.tech`)
- **Company:** zcel India LLP — Bengaluru, India
- **Contacts:** `+91 9522990120` | `info@sofons.tech` | `sales@sofons.tech`

## Project Topology
- `frontend/` and `backend/` are **completely independent, separately deployable projects**. Never introduce root `package.json` workspaces or cross-folder imports between `frontend/` and `backend/`.
- Master architecture, security, Liquid Glass theme, and 10-version roadmap live in `docs/ARCHITECTURE.md`.

## Living Instruction Maintenance Rule (Mandatory)
Whenever a user prompt introduces, modifies, or clarifies a requirement, rule, convention, design token, API contract, or workflow:
1. **UI changes / instructions** → Add or update the relevant section and changelog entry in `frontend/AGENTS.md`.
2. **Backend changes / instructions** → Add or update the relevant section and changelog entry in `backend/AGENTS.md`.
3. **Full-stack changes (`/both`)** → Update **both** `frontend/AGENTS.md` and `backend/AGENTS.md` (keeping their shared API contracts in sync).
4. Keep entries concise and non-redundant: update an existing bullet if a rule changes rather than leaving stale/contradictory instructions.
