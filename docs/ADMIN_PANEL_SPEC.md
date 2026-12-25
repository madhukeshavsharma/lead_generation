# Sofons — Admin Portal Blueprint (`admin/`)

> **Status:** Implemented Baseline v1.1 (`admin/` running on Vite port `3000` + `/api/v1/admin/*` live in `backend/`)  
> **Scope:** Independent React 19 + TypeScript + Vite Admin Portal (`admin/`) separated cleanly from `client/` and `backend/`  
> **Primary Users:** Internal Sofons Operations, Compliance (KYC), Trust & Safety, and Subscription Support Administrators (`users.role = 'ADMIN'`)

---

## 1. Independent Topology & Separation Rules

The Sofons repository follows a strict **multi-project, independently deployable** architecture:

```
lead_generation/
├── backend/    # Fastify 5 + Drizzle + PostgreSQL API (https://api.sofons.com)
├── client/     # Customer & Partner Trade Portal (https://sofons.com)
├── admin/      # Standalone Internal Admin Portal (https://admin.sofons.com)  <-- THIS DOC
└── docs/       # Shared architecture & API specifications
```

```mermaid
flowchart LR
  Customer["client/ (sofons.com)"] -->|"HTTPS + Bearer JWT + Cookie"| API["backend/ (api.sofons.com)"]
  AdminSPA["admin/ (admin.sofons.com)"] -->|"HTTPS + Admin Bearer JWT + Cookie"| API
  API --> PG[("PostgreSQL 16 (companies, users, subscriptions, kyc, tickets, audit_logs)")]
```

### Boundary Rules
1. **Zero Workspace Coupling:** Never introduce root `package.json` workspaces, shared symlinks, or cross-folder TypeScript imports between `admin/`, `client/`, and `backend/`.
2. **Independent Build & Deploy:** `admin/` maintains its own `package.json`, `tsconfig.json`, `vite.config.ts`, `.env.example`, and `dist/` static build output so it can be deployed on its own subdomain (`admin.sofons.com`) without rebuilding or exposing customer `client/` code.
3. **API-Only Communication:** `admin/` communicates exclusively with `backend/` over `/api/v1/...` endpoints authenticated by a verified `ADMIN` session and protected by `CORS_ORIGIN`.

---

## 2. Tech Stack & Visual Parity with `client/`

`admin/` replicates the exact client stack, code quality standards, and **Liquid Glass** visual language used in `client/`:

| Layer | Choice (Exact Match to `client/`) | Notes |
| :--- | :--- | :--- |
| **Runtime / Bundler** | React `^19.3.1`, React DOM `^19.3.1`, Vite `^8.4.3` | Static SPA deployed via Nginx / CDN |
| **Language & Validation** | TypeScript `~6.0.3` (`strict`), Zod `^3.24.2` | Zero `any`; mirrored DTO contracts in `admin/src/shared/contracts/` |
| **Styling & Design System** | Tailwind CSS `^4.1.3` (`@tailwindcss/vite`), `clsx`, `tailwind-merge` | Shared `--lg-*` CSS variables supporting Light, Dark, and System themes (dropdown selector) |
| **Icons** | `lucide-react` | Full-color gradient icon containers matching `WorkspaceShell` |
| **UI Interaction Rules** | Liquid Glass primitives (`GlassCard`, `GlassButton`, `GlassBadge`, `GlassInput`) | Tooltip confirmation (`Yes` / `No`) before destructive or irreversible moderation/verification actions |
| **Trade Categories** | Strictly `Chemical`, `APIs`, `Pharma` | Matches backend/client enum enforcement |

---

## 3. Authentication & Admin RBAC Security

1. **Admin Bootstrap & Single-Admin Rule (`POST /api/v1/admin/create`, `GET /api/v1/admin/exists`):**
   - `GET /api/v1/admin/exists` returns `{ exists: boolean }` indicating whether the platform administrator already exists.
   - `POST /api/v1/admin/create` creates the single allowed `ADMIN` user (`{ email, password, fullName?, companyName?, phone? }`) inside an advisory-locked transaction; if any `ADMIN` already exists, returns `409 CONFLICT` (**maximum 1 admin allowed**).
2. **Admin Password Change (`POST /api/v1/admin/change-password`):**
   - Allows the authenticated admin to rotate their password in Settings (`/settings` Security & Password card), revoking older refresh sessions and recording `ADMIN_PASSWORD_CHANGED`.
3. **No Public Multi-Admin Signup or Guest Access:** Once the single admin account exists, `admin/` has no signup form and every route requires a verified `ADMIN` session (`role === 'ADMIN'`).
2. **Login Flow (`POST /api/v1/auth/login`):**
   - Admin submits email & password over HTTPS (`credentials: 'include'`).
   - Backend sets `HttpOnly` refresh cookie (`sofons_refresh_token`) and returns `{ accessToken, user }`.
   - `admin/` immediately verifies admin privileges (either returned `role` on admin session check or a probe against `GET /api/v1/admin/overview` / `GET /api/v1/admin/kyc/queue`); if `403 FORBIDDEN`, clears in-memory access token and displays `"Administrator access required"`.
3. **Token Storage:** `accessToken` lives **only in memory** inside `httpClient.ts` (never `localStorage`), automatically refreshed via single-flight `POST /api/v1/auth/refresh`.
4. **Canonical Identifiers:** All company/user tables, filters, and mutations act on canonical `companyId` (`cmp_...`) and `userId` (`usr_...`) rather than mutable display names.

---

## 4. Core Admin Portal Pages & Workflows

### Sidebar Navigation (`AdminShell.tsx`)
- **Primary Group:**
  1. `Overview` (`/`) — Platform metrics & quick action queues
  2. `Account Approvals` (`/approvals`) — Pending signup verification hold queue (`PENDING_VERIFICATION`) & KYC dossier review
  3. `Companies & Subscriptions` (`/companies`) — All registered organizations, tier upgrades, quota adjustments & account status
  4. `Catalog Moderation` (`/listings`) — Supplier Products (`supplier_products`) & Buyer RFQs (`buyer_requirements`) review
  5. `Trust & Moderation` (`/moderation`) — Reported chats (`isReported = true`) & blocked inquiry audits
  6. `Support Desk` (`/support`) — Partner support tickets & official responses
  7. `Audit Logs` (`/audit-logs`) — Immutable compliance & subscription billing ledger
- **Footer Group:**
  - `Settings` (`/settings`) — Theme mode dropdown (`Light | Dark | System`) + current admin session info
  - `Sign Out` — Calls `POST /api/v1/auth/logout`

---

### Page Specifications

#### A. Account Approvals & KYC Verification (`/approvals`)
Solves the onboarding hold rule: *all newly created accounts are placed in `PENDING_VERIFICATION` until approved by Sofons admin.*

- **Queue Filters:** `Pending Hold` (`PENDING_VERIFICATION`), `KYC Submitted` (`PENDING_REVIEW`), `Verified` (`VERIFIED`), `Rejected` (`REJECTED`).
- **Row Columns:** Company ID (`cmp_...`), Company Name, Contact Person & Email, Country, Created Timestamp, Uploaded Document Count, Status Badge.
- **Inspection Drawer / Detail View:**
  - Organization business profile: GST/VAT, CIN, IEC Code, D-U-N-S, Drug License No, CDSCO/REACH No, Plant Address, `Chemical | APIs | Pharma` segments.
  - Compliance document cards (`WHO-GMP`, `COA`, `MSDS`, `ISO`, `DMF`, `IEC/GST`): download/preview `dataUrl` or file metadata + **Approve Document (`VERIFIED`)** / **Reject Document (`REJECTED`)** with reviewer notes (`PATCH /api/v1/admin/kyc/documents/:companyId/:docId`).
- **Primary Actions (Tooltip Confirmation Required):**
  - **Verify & Activate Free Tier:** Marks `verified = true`, `accountStatus = 'ACTIVE'`, `kycStatus = 'VERIFIED'`, and automatically provisions **Free Tier defaults** (`10` Buyer Leads, `1` Supplier Lead, `1` Company Contact, `0` Company Views).
  - **Verify with Initial Paid Plan (Optional Override):** Verify account directly into `STARTER`, `GROWTH`, or `ENTERPRISE` with custom quotas via `PATCH /api/v1/admin/subscriptions/:companyId`.
  - **Reject Verification Hold:** Sets `verified = false`, `kycStatus = 'REJECTED'` with mandatory admin notes.

#### B. Companies & Subscription Quotas (`/companies`)
- **Search & Filter:** Search by `companyId`, company name, user email, or GST/Drug License; filter by `subscriptionTier` (`PENDING | FREE | STARTER | GROWTH | ENTERPRISE`) and `accountStatus` (`PENDING_VERIFICATION | ACTIVE | SUSPENDED`).
- **Quota Usage Bars per Organization:**
  - Buyer Leads (`remaining / limit`)
  - Supplier Leads (`remaining / limit`)
  - Company Contacts (`remaining / limit`)
  - Company Views / Unlocks (`remaining / limit`)
- **Quota & Status Controls:**
  - **Assign / Upgrade Plan:** Quick presets (`FREE`, `STARTER`, `GROWTH`, `ENTERPRISE`) or exact custom integer overrides for `buyerLeads`, `supplierLeads`, `companyContacts`, and `companyViews`.
  - **Suspend / Reactivate Organization:** Sets `accountStatus = 'SUSPENDED'` or `'ACTIVE'` with tooltip confirmation (`No` / `Yes, Confirm`).

#### C. Catalog & RFQ Moderation (`/listings`)
- Toggle between **Supplier Products** and **Buyer Requirements (RFQs)**.
- Filter by `Chemical | APIs | Pharma` and listing status (`PUBLISHED | DRAFT | PAUSED | ARCHIVED` / `OPEN | DRAFT | IN_REVIEW | AWARDED | CLOSED`).
- Pause/archive policy-violating listings (e.g., prohibited compounds or spam RFQs) with audit logging.

#### D. Trust & Safety Moderation (`/moderation`)
- Lists inquiries flagged via `POST /api/v1/inquiries/:id/report` (`SPAM`, `FAKE_DOCUMENTATION`, `ABUSIVE_BEHAVIOR`, `OTHER`) or `isBlocked = true`.
- Shows inquiry subject, CAS number, category, reporter company, reported company, message count, and report timestamp.
- Actions: **Dismiss Report**, **Close Inquiry**, or **Suspend Offending Organization** (with confirmation tooltip).

#### E. Partner Support Tickets (`/support`)
- Dual-tab console showing **Partner Support Tickets** (`support_tickets` created by logged-in users) and **Public Contact Requests** (`public_contact_submissions` created via `/contact`), filterable by `OPEN`, `IN_REVIEW`, `RESOLVED`, priority (`URGENT`, `HIGH`, `NORMAL`), category, topic, and text search (`q`).
- Displays full creator (`userName`, `userEmail`, `userPhone`, `userId`) & organization (`companyName`, `companyId`) metadata alongside timestamps and reference IDs.
- Allows admin to post `latestResponse` (triggers partner notification) and update status (`OPEN | IN_REVIEW | RESOLVED`).

#### F. Platform Audit Logs (`/audit-logs`)
- Chronological read-only stream of sensitive actions (`KYC_SUBMITTED`, `KYC_DOCUMENT_REVIEWED`, `COMPANY_KYC_VERIFIED`, `SUBSCRIPTION_UPGRADED`, `ADMIN_SUBSCRIPTION_UPDATED`, `CONTACT_UNLOCKED`) filterable by `companyId` and action type.

---

## 5. Backend API Mapping

### 5.1 Already Implemented in `backend/` (`requireAdmin`)
These endpoints are already live in `backend/` and ready for `admin/` to consume immediately:

| Action | Method & Path | Payload / Response | Source Module |
| :--- | :--- | :--- | :--- |
| Admin Sign In | `POST /api/v1/auth/login` | `{ email, password }` -> `{ accessToken, user }` | `modules/auth/` |
| Refresh Session | `POST /api/v1/auth/refresh` | Cookie `sofons_refresh_token` -> `{ accessToken, user }` | `modules/auth/` |
| Sign Out | `POST /api/v1/auth/logout` | Clears refresh cookie (`204`) | `modules/auth/` |
| List KYC Queue | `GET /api/v1/admin/kyc/queue` | `{ data: AdminKycQueueItem[] }` | `modules/kyc/` |
| Review Document | `PATCH /api/v1/admin/kyc/documents/:companyId/:docId` | `{ status: 'VERIFIED' \| 'REJECTED', notes }` | `modules/kyc/` |
| Verify Company | `PATCH /api/v1/admin/kyc/companies/:companyId/verify` | `{ verified, notes }` -> auto-grants Free Tier if pending | `modules/kyc/` |
| Set Plan / Quotas | `PATCH /api/v1/admin/subscriptions/:companyId` | `{ verified?, tier?, buyerLeads?, supplierLeads?, companyContacts?, companyViews?, notes? }` | `modules/subscription/` |
| Plan Definitions | `GET /api/v1/subscription/plans` | `{ plans: SubscriptionPlanSpec[] }` | `modules/subscription/` |

### 5.2 New Admin Backend Endpoints to Add in `backend/` Before Building `admin/`
When scaffolding `admin/`, add a dedicated `backend/src/modules/admin/` module (all guarded by `requireAdmin`) for full platform visibility beyond pending KYC submissions:

1. **Expose `role` on `UserProfile` (`contracts/auth.ts` + `auth.repository.ts`):**
   - Return `role: 'MEMBER' | 'ADMIN'` on `UserProfile` so `admin/` can reject non-admin logins cleanly client-side as well as server-side.
2. **Overview KPIs:**
   - `GET /api/v1/admin/overview` -> `{ pendingApprovalsCount, activeCompaniesCount, suspendedCompaniesCount, freeTierCount, paidTierCount, openSupportTicketsCount, reportedInquiriesCount, publishedProductsCount, openRequirementsCount }`
3. **Accounts Directory & Dossier (Includes Newly Registered `PENDING_VERIFICATION` Companies):**
   - `GET /api/v1/admin/accounts?accountStatus=ALL|PENDING_VERIFICATION|ACTIVE|SUSPENDED&tier=ALL|PENDING|FREE|STARTER|GROWTH|ENTERPRISE&q=&page=1&pageSize=20`
   - `GET /api/v1/admin/accounts/:companyId` -> Full company record, users, uploaded `companyDocuments` (with `dataUrl`), current `SubscriptionSummary`, and recent counts.
   - `PATCH /api/v1/admin/accounts/:companyId/status` -> Body: `{ accountStatus: 'ACTIVE' | 'SUSPENDED' | 'PENDING_VERIFICATION', reason: string }` (auto-activates Free Tier if transitioning to `ACTIVE` from `PENDING`).
4. **Catalog & Listing Moderation:**
   - `GET /api/v1/admin/listings?kind=ALL|PRODUCT|REQUIREMENT&category=ALL|Chemical|APIs|Pharma&q=&page=1&pageSize=20`
   - `PATCH /api/v1/admin/listings/:kind/:id/status` -> `{ status, reason }`
5. **Reported Inquiries Queue:**
   - `GET /api/v1/admin/moderation/reports?status=OPEN|REVIEWED`
   - `PATCH /api/v1/admin/moderation/reports/:inquiryId` -> `{ action: 'DISMISS' | 'CLOSE_DEAL' | 'SUSPEND_TARGET', notes }`
6. **Platform Support Tickets & Public Contact Requests:**
   - `GET /api/v1/admin/support/tickets?status=ALL|OPEN|IN_REVIEW|RESOLVED&priority=ALL|NORMAL|HIGH|URGENT&category=ALL|...&q=`
   - `POST /api/v1/admin/support/tickets` -> `{ companyId?, category, priority, status?, subject, description, referenceCode? }` (logs creator name as `Admin` via `createdByAdmin = true`)
   - `PATCH /api/v1/admin/support/tickets/:id` -> `{ status: 'OPEN' | 'IN_REVIEW' | 'RESOLVED', latestResponse: string }`
   - `GET /api/v1/admin/support/contacts?topic=ALL|SALES|SUPPORT|PARTNERSHIP|GENERAL&q=`
7. **Platform-Wide Audit Logs:**
   - `GET /api/v1/admin/audit-logs?companyId=&action=&page=1&pageSize=50`

> **Note:** Remember to register any new `/admin/*` endpoints in `docs/BACKEND_API_SPEC.md`, `backend/AGENTS.md`, and `backend/postman/sofons-api.postman_collection.json`, and configure `backend/.env` `CORS_ORIGIN` to allow both `https://sofons.com` and `https://admin.sofons.com`.

---

## 6. Recommended `admin/` Folder Structure

Mirror `client/` feature-sliced organization so engineers can switch projects effortlessly:

```
admin/
├── .env.example                  # VITE_APP_NAME=Sofons Admin, VITE_API_BASE_URL, VITE_USE_MOCK_API
├── index.html
├── package.json                  # Independent React 19 + Vite 8 + Tailwind v4 manifest
├── tsconfig.json
├── vite.config.ts
├── AGENTS.md                     # Living rules & changelog for admin/
└── src/
    ├── main.tsx
    ├── App.tsx                   # Admin auth gate + route switcher
    ├── design-system/
    │   ├── theme/                # Shared Liquid Glass tokens.css + ThemeProvider
    │   └── primitives/           # GlassCard, GlassButton, GlassBadge, GlassInput, ThemeToggle
    ├── shared/
    │   ├── config/env.ts
    │   ├── contracts/            # Synchronized DTOs from docs/BACKEND_API_SPEC.md & ADMIN_PANEL_SPEC.md
    │   ├── api/                  # httpClient.ts, httpAdminClient.ts, adminGateway.ts, mocks/
    │   └── components/           # AdminShell.tsx, ConfirmTooltipButton.tsx, DataTablePagination.tsx
    └── features/
        ├── auth/                 # AdminLoginPage.tsx, AuthProvider.tsx, useAuth.ts
        ├── overview/             # AdminOverviewPage.tsx
        ├── approvals/            # AccountApprovalsPage.tsx, CompanyDossierDrawer.tsx
        ├── companies/            # CompaniesSubscriptionsPage.tsx, QuotaOverrideModal.tsx
        ├── listings/             # CatalogModerationPage.tsx
        ├── moderation/           # ReportedInquiriesPage.tsx
        ├── support/              # SupportDeskPage.tsx
        ├── audit/                # AuditLogsPage.tsx
        └── settings/             # AdminSettingsPage.tsx
```

---

## 7. Local Development & VPS Deployment Blueprint

### Environment Variables (`admin/.env.example`)
```env
VITE_APP_NAME=Sofons Admin
VITE_API_BASE_URL=https://api.sofons.com/api/v1
VITE_USE_MOCK_API=false
```

### Independent Build & Verification
```bash
cd admin
npm install
npm run typecheck && npm run lint && npm run build
```

### Separate Nginx Static Host (`admin.sofons.com`)
1. Copy built `admin/dist/` to `/var/www/sofons-admin/` (or serve `/var/www/lead_generation/admin/dist`).
2. Add `https://admin.sofons.com` to `CORS_ORIGIN` in `/var/www/lead_generation/backend/.env` and restart `sofons-api`.
3. Configure Nginx site for `admin.sofons.com`:
   ```nginx
   server {
       listen 80;
       server_name admin.sofons.com;

       root /var/www/lead_generation/admin/dist;
       index index.html;

       location / {
           try_files $uri $uri/ /index.html;
       }
   }
   ```
4. Enable HTTPS with `sudo certbot --nginx -d admin.sofons.com`.
5. **(Recommended Production Hardening):** Restrict `admin.sofons.com` access via Cloudflare Access / VPN / Nginx `allow <office-ip>; deny all;` in addition to `ADMIN` JWT RBAC.
