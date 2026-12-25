---
description: Rules, design standards, and living changelog for the standalone Sofons Admin Portal (`admin/`).
---

# Sofons Admin Portal Rules (`admin/`)

- Completely standalone React 19 + TypeScript + Vite 8 + Tailwind CSS v4 project running on **port `3000`**.
- Never import from `../client` or `../backend`. All backend calls go strictly over HTTPS/HTTP to `/api/v1/...` (`adminEnv.apiBaseUrl`).
- Strictly preserve Light & Dark **Liquid Glass** `--lg-*` design tokens and `ThemeToggle` dropdown selector.
- Require confirmation tooltips (`ConfirmTooltipButton`) before destructive or irreversible moderation/verification actions.

## Changelog
- **v1.0 (2026-12-25 — Initial Standalone Admin Portal):** Created `admin/` on port `3000` implementing Overview, Account Approvals & KYC Dossier Review (releasing `PENDING_VERIFICATION` accounts to Free Tier), Companies & Subscription Quota Manager, Catalog Moderation, Trust & Reported Inquiries Queue, Support Desk, Audit Logs, and Admin Settings, backed by `/api/v1/admin/*` and `mockAdminClient.ts`.
- **v1.1 (2026-12-25 — All User Support Tickets, Admin Creation & Public Contact Inbox):** Upgraded `/support` (`SupportDeskPage.tsx` / "Support Tickets") with Partner Support Tickets + Public Contact Requests tabs, `+ Create Ticket` modal for admins (displaying creator name `"Admin"`), search/status/priority/category/topic filters, creator/company metadata, explicit error alerts + refresh, and response feedback.
- **v1.2 (2026-12-25 — Environment-Aware API Base URL Defaults):** Updated `shared/config/env.ts` so local dev defaults to `http://localhost:4000/api/v1` (`.env`) and production builds (`import.meta.env.PROD` / `.env.production`) default to `https://api.sofons.com/api/v1`.
- **v1.3 (2026-12-25 — Single-Row Companies & Plans Layout):** Updated `CompaniesSubscriptionsPage.tsx` (`/companies`) to render 1 organization per row in a horizontal responsive layout with quota counters and `Edit Quotas` action.
- **v1.4 (2026-12-25 — Hash Routing):** Switched `App.tsx` and `AdminShell.tsx` from History `pushState` paths to hash routing (`#/...` + `hashchange`) so deep routes work seamlessly on static deployments without server rewrite rules.
- **v1.5 (2026-12-25 — Admin Password Change & Single-Admin Setup):** Added a `Security & Password` card in `AdminSettingsPage.tsx` calling `POST /api/v1/admin/change-password`, and conditional one-time admin bootstrap support in `AdminLoginPage.tsx` via `GET /api/v1/admin/exists` and `POST /api/v1/admin/create`.
- **v1.1 (2026-12-25 — All User Support Tickets, Admin Creation & Public Contact Inbox):** Upgraded `/support` (`SupportDeskPage.tsx` / "Support Tickets") with Partner Support Tickets + Public Contact Requests tabs, `+ Create Ticket` modal for admins (displaying creator name `"Admin"`), search/status/priority/category/topic filters, creator/company metadata, explicit error alerts + refresh, and response feedback.
- **v1.2 (2026-12-25 — Environment-Aware API Base URL Defaults):** Updated `shared/config/env.ts` so local dev defaults to `http://localhost:4000/api/v1` (`.env`) and production builds (`import.meta.env.PROD` / `.env.production`) default to `https://api.sofons.com/api/v1`.
- **v1.3 (2026-12-25 — Single-Row Companies & Plans Layout):** Updated `CompaniesSubscriptionsPage.tsx` (`/companies`) to render 1 organization per row in a horizontal responsive layout with quota counters and `Edit Quotas` action.
- **v1.4 (2026-12-25 — Hash Routing):** Switched `App.tsx` and `AdminShell.tsx` from History `pushState` paths to hash routing (`#/...` + `hashchange`) so deep routes work seamlessly on static deployments without server rewrite rules.
- **v1.5 (2026-12-25 — Admin Password Change & Single-Admin Setup):** Added a `Security & Password` card in `AdminSettingsPage.tsx` calling `POST /api/v1/admin/change-password`, and conditional one-time admin bootstrap support in `AdminLoginPage.tsx` via `GET /api/v1/admin/exists` and `POST /api/v1/admin/create`.
