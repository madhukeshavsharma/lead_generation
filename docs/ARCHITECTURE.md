# Sofons — B2B Buyer & Supplier Portal: Architecture, Design, Theme & Engineering Rules

> **Status:** Active Blueprint v1.3 (Unified 5-Version Delivery Plan)  
> **Delivery Model:** 5 Iterative Production-Ready Versions (Vertical Slices)  
> **Workspace Baseline:** Standalone `frontend/` (React `^19.3.1`, TypeScript `~6.0.3`, Vite `^8.4.3`, Tailwind v4) + Standalone `backend/` (Fastify, TypeScript, Drizzle ORM, Zod) — zero shared workspace runtime coupling so each deploys independently.

---

## 0. Product & Company Identity

| Attribute | Value |
| :--- | :--- |
| **Product Name** | Sofons |
| **Primary Domain** | `sofons.tech` |
| **Company / Legal Entity** | zcel India LLP |
| **Location** | Bengaluru, India |
| **Contact Mobile** | `+91 9522990120` |
| **General Email** | `info@sofons.tech` |
| **Sales Email** | `sales@sofons.tech` |

---

## 1. Product Vision & Core Domain

A high-trust B2B Lead & RFQ (Request for Quote) Marketplace where **Suppliers** register structured product catalogs and **Buyers** register their purchasing requirements ("Need to Buy" / RFQs). The platform bridges supply and demand through automated spec-aware matching, structured quote comparison, and organization-grade security—wrapped in a **Liquid Glass** dashboard supporting seamless **Light and Dark** themes.

### Core Domain Principles
1. **Organization-First Multi-Tenancy:** Every user belongs to one or more Company/Organization entities. Every account and organization inherently supports both **Buyer** and **Supplier** workflows—no role selection is asked or required.
2. **Symmetric Marketplace Entities:**
   - **Supplier Side:** Product Catalog (SKU, category, dynamic technical specifications, MOQ, tiered unit pricing, lead times, certifications, media/datasheets).
   - **Buyer Side:** Buy Requirements / RFQs (target category, required specs, quantity, target budget range, delivery location/Incoterms, deadline, urgency).
3. **Automated Matching Engine:** Continuously evaluates compatibility between published Supplier Products and open Buyer Needs using weighted scoring across category, structured specs, MOQ/quantity fit, geography, and organization verification tier.
4. **Structured Lead-to-Quote Lifecycle:** Matches convert into actionable inquiries and formal Quotes, tracked through an auditable state machine.

---

## 2. System Architecture & Scale Design

### 2.1 High-Level Topology (Modular Monolith + Async Workers)
We adopt a **Modular Monolith** in `backend/` paired with a **Redis-backed BullMQ Worker** layer. This maximizes development velocity across 5 versions, preserves strict transactional ACID guarantees, avoids premature distributed-systems tax, and establishes clean module interfaces so any hot path (e.g., Matching Engine) can be extracted into a standalone service later without rewriting domain logic.

```mermaid
flowchart TB
  subgraph Client["Frontend SPA (React 19 + Vite + Liquid Glass UI)"]
    UI["Dashboard & Marketplace Views"]
    Query["TanStack Query + In-Memory Auth Token"]
  end

  subgraph Edge["Edge / Reverse Proxy"]
    Proxy["TLS Termination, Rate Limit, Static CDN"]
  end

  subgraph Backend["Backend Modular Monolith (Node.js + Fastify + TypeScript)"]
    API["Fastify HTTP + Zod Validation + OpenAPI"]
    AuthMod["Auth & Session Module"]
    OrgMod["Organization & RBAC Module"]
    CatMod["Catalog & Taxonomy Module"]
    ReqMod["Buyer Requirements (RFQ) Module"]
    MatchMod["Matching Engine Module"]
    QuoteMod["Quotes & Inquiry Module"]
    AdminMod["KYC, Moderation & Audit Module"]
    Bus["In-Process Typed Domain Event Bus"]
  end

  subgraph Async["Background Workers (BullMQ)"]
    MatchWorker["Match Scoring Worker"]
    NotifyWorker["Email / OTP / Alert Worker"]
    MediaWorker["Image Optimization & Scan Worker"]
  end

  subgraph Infra["Data & Storage Infrastructure"]
    PG[("PostgreSQL 16+ (ACID + FTS + pg_trgm + JSONB)")]
    Redis[("Redis 7+ (Cache, Sessions, Queues, Rate Limits)")]
    S3[("MinIO / S3 Object Storage (Media & KYC Docs)")]
  end

  Client -->|HTTPS + HttpOnly Cookie| Edge
  Edge --> API
  API --> AuthMod & OrgMod & CatMod & ReqMod & MatchMod & QuoteMod & AdminMod
  AuthMod & OrgMod & CatMod & ReqMod & MatchMod & QuoteMod & AdminMod --> Bus
  Bus --> Redis
  Redis --> MatchWorker & NotifyWorker & MediaWorker
  Backend --> PG
  Backend --> Redis
  Backend --> S3
  MatchWorker --> PG
  MediaWorker --> S3
  Client -.->|Direct Presigned Upload/Download| S3
```

### 2.2 Independent Dual-Project Structure (Separate Deployment Ready)
`frontend/` and `backend/` are completely self-contained Node/TypeScript projects with independent `package.json`, `package-lock.json`, `tsconfig.json`, and `.env.example` definitions so each can be built, scaled, and deployed to separate hosts (`frontend/` as a standard static Vite build to Vercel/Cloudflare Pages/CDN/Nginx/Node, and `backend/` to Railway/Render/ECS/VPS):

```text
lead_generation/
├── docs/
│   └── ARCHITECTURE.md          # Master blueprint (this document)
├── frontend/                    # Standalone React 19 + Vite 8 + Tailwind v4 + Liquid Glass SPA
│   ├── dist/                    # Standard static production bundle (`npm run build`)
│   ├── .env.example             # VITE_API_BASE_URL pointing to deployed backend
│   └── src/shared/contracts/    # Frontend API & validation contracts
├── backend/                     # Standalone Fastify + Drizzle ORM + Zod + BullMQ + Pino API
│   ├── Dockerfile               # Multi-stage Node 22 production container
│   ├── docker-compose.yml       # Local dev infrastructure (Postgres 16, Redis 7, MinIO, Mailpit)
│   ├── .env.example             # PORT, CORS_ORIGIN, DATABASE_URL, REDIS_URL, S3_*
│   └── src/contracts/           # Backend API & Zod request/response contracts
```

### 2.3 Backend Module Boundaries (`backend/src/modules/`)
Each module owns its **routes**, **service**, **repository**, **events**, and **policies** (no cross-module direct table imports—modules communicate via typed service interfaces or domain events):
- `auth`: Registration, login, Argon2id hashing, JWT minting, refresh token rotation, Google OAuth2 PKCE, OTP lifecycle.
- `organizations`: Company profiles, Buyer/Supplier capability flags, team memberships, invites, RBAC enforcement.
- `taxonomy`: Hierarchical categories and dynamic attribute definitions (JSON Schema / Zod specs per category).
- `products`: Supplier product listings, pricing tiers, MOQs, stock/lead-time metadata, lifecycle states (`DRAFT`, `PUBLISHED`, `PAUSED`, `ARCHIVED`).
- `requirements`: Buyer "Need to Buy" / RFQ postings, target specs, quantities, delivery deadlines, lifecycle states (`DRAFT`, `OPEN`, `MATCHED`, `AWARDED`, `CLOSED`, `EXPIRED`).
- `matching`: Weighted compatibility scoring, explainable match reasons, BullMQ background re-indexing when products or requirements change.
- `quotes`: Supplier quote submissions against buyer requirements, comparison views, status transitions (`SUBMITTED`, `SHORTLISTED`, `ACCEPTED`, `REJECTED`, `WITHDRAWN`), and inquiry message threads.
- `media`: Presigned S3/MinIO upload orchestration, MIME magic-byte verification, asset metadata tracking.
- `notifications`: In-app notification feed, SSE real-time stream, transactional email dispatch.
- `audit`: Append-only security and compliance audit trail + admin moderation endpoints.

### 2.4 Core Data Model (ER Overview)

```mermaid
erDiagram
  ORGANIZATIONS ||--o{ ORG_MEMBERSHIPS : has
  USERS ||--o{ ORG_MEMBERSHIPS : belongs_to
  USERS ||--o{ SESSIONS : holds
  ORGANIZATIONS ||--o{ SUPPLIER_PRODUCTS : lists
  ORGANIZATIONS ||--o{ BUYER_REQUIREMENTS : posts
  CATEGORIES ||--o{ SUPPLIER_PRODUCTS : classifies
  CATEGORIES ||--o{ BUYER_REQUIREMENTS : classifies
  SUPPLIER_PRODUCTS ||--o{ MATCHES : participates_in
  BUYER_REQUIREMENTS ||--o{ MATCHES : receives
  BUYER_REQUIREMENTS ||--o{ QUOTES : solicits
  ORGANIZATIONS ||--o{ QUOTES : submits
  QUOTES ||--o{ INQUIRY_MESSAGES : contains
  ORGANIZATIONS ||--o{ AUDIT_LOGS : audited_in

  ORGANIZATIONS {
    uuid id PK
    string name
    string slug UK
    enum kyc_status "UNVERIFIED | PENDING | VERIFIED | REJECTED"
    string country_code
    jsonb profile_meta
    timestamp created_at
  }

  USERS {
    uuid id PK
    string email UK
    string password_hash
    string full_name
    boolean email_verified
    string google_sub UK
    timestamp created_at
  }

  ORG_MEMBERSHIPS {
    uuid id PK
    uuid org_id FK
    uuid user_id FK
    enum role "OWNER | ADMIN | MANAGER | MEMBER"
    enum status "ACTIVE | INVITED | SUSPENDED"
  }

  SUPPLIER_PRODUCTS {
    uuid id PK
    uuid supplier_org_id FK
    uuid category_id FK
    string title
    string sku
    text description
    int moq
    string unit
    decimal min_unit_price
    decimal max_unit_price
    string currency
    int lead_time_days
    jsonb specs
    tsvector search_vector
    enum status "DRAFT | PUBLISHED | PAUSED | ARCHIVED"
  }

  BUYER_REQUIREMENTS {
    uuid id PK
    uuid buyer_org_id FK
    uuid category_id FK
    string title
    text description
    int required_qty
    string unit
    decimal target_unit_price
    string currency
    date needed_by
    string delivery_country
    jsonb required_specs
    tsvector search_vector
    enum status "DRAFT | OPEN | IN_REVIEW | AWARDED | CLOSED"
  }

  MATCHES {
    uuid id PK
    uuid requirement_id FK
    uuid product_id FK
    numeric score
    jsonb score_breakdown
    enum status "NEW | VIEWED | CONTACTED | DISMISSED"
    timestamp computed_at
  }

  QUOTES {
    uuid id PK
    uuid requirement_id FK
    uuid supplier_org_id FK
    uuid product_id FK
    decimal quoted_unit_price
    int moq
    int lead_time_days
    date valid_until
    text notes
    enum status "SUBMITTED | SHORTLISTED | ACCEPTED | REJECTED | WITHDRAWN"
  }
```

### 2.5 Scalability & Performance Strategy
1. **Indexing & Search:**
   - Composite B-tree indexes on `(status, category_id, created_at DESC)` and `(org_id, status)`.
   - PostgreSQL `tsvector` + GIN indexes for full-text search across titles/descriptions, plus `pg_trgm` trigram indexes for fuzzy SKU/product matching and GIN indexes on JSONB `specs`.
   - Cursor/keyset pagination (`cursor`, `limit`) on all feeds and catalog endpoints instead of deep `OFFSET` queries.
2. **Caching (Redis):**
   - Cache category trees, dynamic spec schemas, and public featured counts with event-driven invalidation.
   - Cache user session/permission snapshots with short TTLs and instant invalidation on role changes or revocations.
3. **Asynchronous Matching & Heavy Work:**
   - Publishing/updating a Product or Requirement emits a domain event -> enqueues a BullMQ job -> scores candidate matches in batches -> writes idempotent `MATCHES` rows (`ON CONFLICT (requirement_id, product_id) DO UPDATE`).
4. **Stateless API Nodes:**
   - Zero in-memory session storage on Fastify instances; all ephemeral coordination lives in Redis so multiple API replicas scale horizontally behind a load balancer.
5. **Observability:**
   - Structured JSON logging via **Pino** with `requestId`, `userId`, `orgId`, and latency fields (PII fields redacted).
   - **OpenTelemetry** instrumentation hooks for HTTP spans, Drizzle SQL timings, and BullMQ job latency.

---

## 3. Security Architecture (Defense-in-Depth)

### 3.1 Authentication & Token Lifecycle
- **Access Tokens:** Short-lived JWT (`15m`, signed with asymmetric `EdDSA`/`RS256` or rotated `HS256` secrets), stored **only in React memory** (never `localStorage` or `sessionStorage`, mitigating XSS token exfiltration).
- **Refresh Tokens:** High-entropy opaque token stored in a **`HttpOnly`, `Secure`, `Path=/api/v1/auth` cookie** (`SameSite=Lax` when frontend and backend share an apex domain like `app.domain.com` + `api.domain.com`; configurable `SameSite=None; Secure` when deployed on distinct cross-site domains), persisted as a SHA-256 hash in `sessions` (with `family_id`, `user_agent`, `ip_hash`, `expires_at`).
- **Refresh Token Rotation & Reuse Detection:** Every `/auth/refresh` call rotates the refresh token. If an already-rotated token is presented again (indicative of theft), the **entire session family is immediately revoked** and an alert event is logged.
- **Password & OTP Security:**
  - Passwords hashed with **Argon2id** (tuned memory/time/parallelism parameters).
  - 6-digit OTPs hashed with HMAC-SHA256, 10-minute TTL, max 5 verification attempts per token, and cooldown between resends.
- **Google OAuth2:** Authorization Code Flow with **PKCE** + server-verified `state` and `nonce` cookies to prevent CSRF and login-injection attacks.

### 3.2 Authorization & Tenant Isolation
- **Context Derivation:** Active `orgId` and `membershipRole` are resolved server-side from verified tokens and membership checks—never trusted from client payloads.
- **Mandatory Tenant Scoping:** Repository methods for org-owned data require `orgId` as an explicit parameter. Cross-tenant access attempts return `404` or `403` consistently without leaking existence.
- **RBAC Permission Matrix:**
  - `OWNER`: Full org control, billing/KYC, member management, delete org.
  - `ADMIN`: Manage members, publish/approve listings & RFQs, manage org profile.
  - `MANAGER`: Create/edit products, RFQs, and submit/manage quotes.
  - `MEMBER`: Read-only dashboard, draft creation, inquiry participation.
- **Unified Buyer & Supplier Capability:** Every active organization/account can publish supplier products and post buyer requirements; authorization enforces ownership/membership (`orgId`) and RBAC permissions (`OWNER`/`ADMIN`/`MANAGER`/`MEMBER`) rather than restricting buyer vs. supplier roles.

### 3.3 API, Input, Transport & File Security
- **Validation & Output Filtering:** Every request (`params`, `query`, `body`) is validated via **Zod** schemas in `backend/src/contracts/` (and module schemas). Every response passes through explicit DTO serializers so internal fields (`password_hash`, internal notes, private contact data before match/unlock) never leak.
- **Rate Limiting (Redis):**
  - Strict limits on `/auth/login`, `/auth/register`, `/auth/otp/*` (per IP + per identifier).
  - Standard API rate limits per authenticated `orgId` / IP.
- **HTTP Hardening:** `@fastify/helmet` with strict Content Security Policy (CSP), `HSTS`, `X-Content-Type-Options: nosniff`, `Referrer-Policy: strict-origin-when-cross-origin`, and strict origin-checked CORS (`credentials: true`).
- **CSRF Protection:** Cookie-authenticated endpoints (`/auth/refresh`, `/auth/logout`) validate `Origin`/`Referer` headers and require a custom header or CSRF token.
- **Media & KYC Document Security:**
  - Clients upload directly to MinIO/S3 via short-lived **presigned PUT URLs** (`<= 5 min`) with strict `Content-Type` and `Content-Length` bounds.
  - Backend/worker verifies file **magic bytes** (rejecting spoofed extensions) and blocks active content (`SVG` with scripts, `HTML`).
  - Public product images served via public/CDN bucket; sensitive **KYC/compliance docs** live in a private bucket accessible only via short-lived signed GET URLs for authorized org owners & admins.

### 3.4 Auditability
- Immutable `audit_logs` records all security-critical and business-critical mutations (`USER_LOGIN`, `REFRESH_REUSE_DETECTED`, `ORG_MEMBER_ROLE_CHANGED`, `PRODUCT_PUBLISHED`, `RFQ_AWARDED`, `QUOTE_ACCEPTED`, `KYC_STATUS_UPDATED`).

---

## 4. Frontend Architecture (`frontend/`)

### 4.1 Directory Structure (`frontend/src/`)
Feature-sliced architecture that scales cleanly across 5 versions:

```text
frontend/src/
├── app/                         # App shell, router, providers (QueryClient, ThemeProvider, AuthProvider)
├── assets/                      # Static icons, noise textures, subtle mesh SVGs
├── design-system/               # Liquid Glass primitives & CSS design tokens
│   ├── tokens.css               # Light/Dark CSS custom properties (--lg-*)
│   ├── glass.css                # Backdrop blur, specular borders, refraction layers
│   └── primitives/              # GlassCard, GlassModal, GlassSidebar, GlassTable, ThemeToggle, Badge
├── shared/
│   ├── api/                     # Typed fetch client, single-flight 401 refresh queue, error mapper
│   ├── hooks/                   # useTheme, useDebounce, usePagination, useRealtimeEvents
│   └── utils/                   # Formatters (currency, MOQ, dates), cn() helper
└── features/
    ├── auth/                    # Login, Register, OTP verification, Google OAuth callback
    ├── onboarding/              # Company setup (Buyer / Supplier / Both)
    ├── dashboard/               # Role-adaptive Bento KPI dashboard
    ├── catalog/                 # Supplier Product management & detail views
    ├── requirements/            # Buyer "Need to Buy" (RFQ) management & detail views
    ├── marketplace/             # Unified search, filters, discovery Explorer
    ├── matching/                # Automated Match feed + score breakdown inspector
    ├── quotes/                  # Quote builder, side-by-side comparison, inquiry thread
    ├── organization/            # Team RBAC, KYC verification uploads, org switcher
    └── admin/                   # Admin moderation & audit log viewer
```

### 4.2 State, Data & Resiliency Rules
- **Server State:** `@tanstack/react-query` with structured query keys (`['products', orgId, filters]`) and optimistic updates only on safe, reversible UI actions.
- **Auth State:** Access token kept exclusively in memory; on page load, app performs one silent `/auth/refresh` before rendering protected routes. Concurrent `401` responses share a single in-flight refresh promise so only one refresh request fires.
- **Forms:** `react-hook-form` + `@hookform/resolvers/zod` consuming typed Zod schemas in `frontend/src/shared/contracts/` aligned with the backend OpenAPI/Zod contracts.
- **Code Splitting:** Route-level `React.lazy` + `Suspense` with glass skeleton loaders so initial bundle stays lean.
- **Accessibility:** Built on **Radix UI** headless primitives for full keyboard navigation, focus trapping, and ARIA compliance.

---

## 5. Liquid Glass Design System & Light/Dark Theme Specification

### 5.1 Visual Philosophy ("Clarity Over Blur")
Our Liquid Glass aesthetic combines **optical translucency**, **specular edge highlights**, **layered depth**, and **tactile micro-interactions** while preserving B2B data readability (tables, prices, MOQs, and specs must maintain WCAG AA contrast in both modes).

### 5.2 Four-Layer Depth Model
1. **Layer 0 — Ambient Canvas:** Subtle, low-saturation radial mesh backdrop (cool alabaster/ice-blue tint in Light mode; deep obsidian-indigo/slate in Dark mode) + ultra-subtle 2% noise texture to prevent gradient banding and make glass refraction visible.
2. **Layer 1 — Structural Chrome (Sidebar & Topbar):** Frosted translucent panels (`backdrop-filter: blur(24px) saturate(160%)`) separating navigation from content.
3. **Layer 2 — Elevated Glass Surfaces (Cards, Bento Tiles, Tables):** Crisp semi-translucent containers with a **1px specular rim** (brighter top/left edge via inset highlight) and soft ambient drop shadows.
4. **Layer 3 — Floating Overlays (Modals, Drawers, Popovers, Command Palette):** High-blur (`32px`), higher-opacity scrim backing so overlaid text never clashes with underlying dashboard data.

### 5.3 Design Tokens (`frontend/src/design-system/tokens.css`)

```css
:root {
  /* Typography */
  --lg-font-sans: "Inter", -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
  --lg-font-mono: "JetBrains Mono", ui-monospace, SFMono-Regular, monospace;

  /* Radii & Spacing */
  --lg-radius-sm: 10px;
  --lg-radius-md: 16px;
  --lg-radius-lg: 22px;
  --lg-radius-pill: 9999px;

  /* Blur & Optical Effects */
  --lg-blur-sm: blur(12px) saturate(140%);
  --lg-blur-md: blur(22px) saturate(165%);
  --lg-blur-lg: blur(34px) saturate(180%);

  /* Motion */
  --lg-ease-spring: cubic-bezier(0.22, 1, 0.36, 1);
  --lg-duration-fast: 150ms;
  --lg-duration-base: 240ms;
}

/* ================= LIGHT MODE (Frosted Alabaster & Glacier) ================= */
:root[data-theme="light"] {
  --lg-canvas-bg: #eef2f8;
  --lg-canvas-mesh-1: rgba(59, 130, 246, 0.14);
  --lg-canvas-mesh-2: rgba(16, 185, 129, 0.10);
  --lg-canvas-mesh-3: rgba(139, 92, 246, 0.09);

  --lg-surface-chrome: rgba(255, 255, 255, 0.62);
  --lg-surface-card: rgba(255, 255, 255, 0.68);
  --lg-surface-card-hover: rgba(255, 255, 255, 0.82);
  --lg-surface-elevated: rgba(255, 255, 255, 0.86);
  --lg-surface-input: rgba(255, 255, 255, 0.55);

  --lg-border-glass: rgba(255, 255, 255, 0.72);
  --lg-border-subtle: rgba(15, 23, 42, 0.08);
  --lg-specular-highlight: inset 0 1px 0 0 rgba(255, 255, 255, 0.92);

  --lg-shadow-sm: 0 4px 16px rgba(15, 23, 42, 0.05);
  --lg-shadow-md: 0 12px 32px rgba(15, 23, 42, 0.08);
  --lg-shadow-lg: 0 24px 56px rgba(15, 23, 42, 0.14);

  --lg-text-primary: #0f172a;
  --lg-text-secondary: #475569;
  --lg-text-muted: #64748b;

  /* Brand & Role Accents */
  --lg-accent-primary: #2563eb;       /* Portal Core Blue */
  --lg-accent-buyer: #0891b2;         /* Buyer Cyan-Teal */
  --lg-accent-supplier: #4f46e5;      /* Supplier Indigo */
  --lg-status-success: #059669;
  --lg-status-warning: #d97706;
  --lg-status-danger: #dc2626;
}

/* ================= DARK MODE (Obsidian Smoked Glass) ================= */
:root[data-theme="dark"] {
  --lg-canvas-bg: #070b14;
  --lg-canvas-mesh-1: rgba(56, 189, 248, 0.14);
  --lg-canvas-mesh-2: rgba(99, 102, 241, 0.16);
  --lg-canvas-mesh-3: rgba(16, 185, 129, 0.09);

  --lg-surface-chrome: rgba(15, 23, 42, 0.56);
  --lg-surface-card: rgba(17, 25, 40, 0.62);
  --lg-surface-card-hover: rgba(23, 33, 52, 0.74);
  --lg-surface-elevated: rgba(19, 28, 46, 0.84);
  --lg-surface-input: rgba(15, 23, 42, 0.50);

  --lg-border-glass: rgba(255, 255, 255, 0.13);
  --lg-border-subtle: rgba(255, 255, 255, 0.07);
  --lg-specular-highlight: inset 0 1px 0 0 rgba(255, 255, 255, 0.18);

  --lg-shadow-sm: 0 4px 16px rgba(0, 0, 0, 0.30);
  --lg-shadow-md: 0 14px 36px rgba(0, 0, 0, 0.45);
  --lg-shadow-lg: 0 28px 64px rgba(0, 0, 0, 0.65);

  --lg-text-primary: #f8fafc;
  --lg-text-secondary: #cbd5e1;
  --lg-text-muted: #94a3b8;

  /* Brand & Role Accents */
  --lg-accent-primary: #3b82f6;
  --lg-accent-buyer: #22d3ee;
  --lg-accent-supplier: #818cf8;
  --lg-status-success: #34d399;
  --lg-status-warning: #fbbf24;
  --lg-status-danger: #f87171;
}
```

### 5.4 Theme & Accessibility Guardrails
- **Zero-FOUT Switching:** A tiny inline script in `frontend/index.html` reads `localStorage.getItem('theme')` (or OS `prefers-color-scheme`) and sets `data-theme` on `<html>` before React mounts.
- **Reduced Transparency / Motion Support:**
  - Under `@media (prefers-reduced-transparency: reduce)`, glass surfaces smoothly fall back to solid elevated surfaces (`opacity: 0.96`, `backdrop-filter: none`).
  - Under `@media (prefers-reduced-motion: reduce)`, hover lifts and spring transitions are disabled.
- **Data-Dense Readability:** Numeric tables (pricing tiers, MOQs, match scores) use `font-variant-numeric: tabular-nums` inside clean semi-opaque rows so numbers align vertically and remain crisp.

---

## 6. Engineering Rules & Standards

### 6.1 TypeScript & Code Quality Rules
1. **Strict TypeScript Everywhere:** `strict: true`, `noUncheckedIndexedAccess: true`, `noImplicitOverride: true`. Zero `any` in application code (use `unknown` + Zod narrowing).
2. **Decoupled Contract Discipline:** `frontend/` and `backend/` maintain zero cross-folder source imports so each deploys independently. Shared API contracts (DTOs, error codes, enums) are kept strictly aligned via versioned contract files (`backend/src/contracts/` ↔ `frontend/src/shared/contracts/`) and validated at runtime with Zod.
3. **File & Function Discipline:**
   - Keep modules cohesive and functions small with early returns.
   - No direct SQL/DB access inside HTTP route handlers; routes only parse input, call services, and serialize output.
   - Preserve modularity: one backend module must never import another module's Drizzle table directly for writes.

### 6.2 API & Error Contract Rules
- **Versioned API Prefix:** All endpoints mounted under `/api/v1/...`.
- **Standard Error Format (RFC 7807 Problem Details):**
  ```json
  {
    "type": "https://api.sofons.tech/errors/VALIDATION_ERROR",
    "title": "Validation Failed",
    "status": 400,
    "detail": "One or more fields failed validation.",
    "code": "VALIDATION_ERROR",
    "requestId": "req_01J...",
    "errors": [{ "field": "moq", "message": "Must be a positive integer" }]
  }
  ```
- **Standard List Envelope:** `{ data: T[], pageInfo: { nextCursor: string | null, hasMore: boolean } }`.

### 6.3 Database & Migration Rules
- All schema changes must go through versioned **Drizzle migrations** (never manual DB edits or `push` in production).
- Every table uses UUIDv7/UUIDv4 primary keys, `created_at` and `updated_at` UTC timestamps, and soft-delete or explicit `status` lifecycles where auditability matters.
- Foreign keys must have explicit `ON DELETE` policies (`RESTRICT` for financial/quote/audit history, `CASCADE` only for owned child metadata).

### 6.4 Security & Secret Rules
- Zero secrets committed to Git (`.env` files gitignored; `.env.example` kept updated and validated at startup with Zod).
- Every PR/version must pass: `typecheck`, `lint`, unit tests, and API integration tests against a real PostgreSQL + Redis instance.
- Never log passwords, OTPs, JWTs, OAuth tokens, or full authorization headers.

### 6.5 Version Gate Rule (Definition of Done per Version)
Each of the 5 versions is considered **Done** only when:
1. Shared schemas, backend API + migrations, and frontend UI are wired end-to-end.
2. Security checks (auth, tenant isolation, input validation, rate limits) are tested for all new endpoints.
3. Both **Light Mode** and **Dark Mode** Liquid Glass states are verified visually with no contrast regressions.
4. Automated tests + `npm run build` + `npm run lint` pass cleanly.

---

## 7. 5-Version Product Roadmap (Vertical Production Slices)

| Version | Milestone Name | Backend & Infra Deliverables | Frontend (Liquid Glass) Deliverables | Security & Verification Gate |
| :--- | :--- | :--- | :--- | :--- |
| **v1** | **Foundation, Auth, Identity, Profile & Public Desk** | Standalone `backend/` setup (Fastify, Drizzle, Pino, Zod env, `Dockerfile`, `docker-compose.yml`, `/health` & `/ready`), `companies`, `users`, `refresh_sessions`, `password_reset_tokens`, `company_documents`, `public_contact_submissions`; Signup, Login (Argon2id + JWT/Refresh rotation), Forgot/Reset Password, Profile (`GET`/`PATCH` incl. Pharma & Chemical `businessDetails` + documents), Change Password, and Public Contact (`/contact`) APIs. | Liquid Glass Light/Dark UI: **Welcome**, **Auth Modals** (`Login`, `Signup`, `Forgot/Reset Password`, 15s `GuestExploreModal`), **Contact Us** (`/contact`), **Terms & Privacy**, **Settings**, and **Profile** (`Account & Company Profile`, `Security & Password`, `Pharma & Chemical Business Details` + compliance document upload). | Env Zod validation, Helmet, CORS (`credentials: true`), auth rate limiting, canonical `usr_*`/`cmp_*` IDs, RFC 7807 errors, Light & Dark contrast + `tsc` + `lint` + build green. |
| **v2** | **Supplier Catalog, Buyer RFQs & Trade Leads** | `supplier_products`, `buyer_requirements` migrations + Postgres `tsvector` & `pg_trgm` indexes; CRUD & lifecycle status APIs for `/products` and `/requirements`, plus unified `/leads` & `/activity-feed` endpoints. | **Supplier Catalog** (`/catalog`), **Buyer Catalog** (`/buyer-catalog` RFQs), **Trade Leads Directory** (`/leads` with search gate & Connect workflow), and anonymous guest activity toast notifications. | Strict `'Chemical' | 'APIs' | 'Pharma'` categories, tenant ownership checks, price/MOQ bounds, SQL filter sanitization. |
| **v3** | **Smart Compatibility Matching & Inquiry Negotiation** | `trade_matches`, `inquiries`, `inquiry_messages` migrations; compatibility scoring engine (`GET /matches`, `PATCH /matches/:id/status`), Inquiry connect creation (`POST /inquiries`), replies, read state, triage (`ACCEPTED`/`ON_HOLD`/`DECLINED`), block/report, and irreversible deal status (`DEAL_CLOSED`/`DEAL_DECLINED`). | **Smart Matches** (`/matches` score rings & weighted factor breakdown + Connect button with animated Sent lock) and **Inquiries** (`/inquiries` Grid list + 1s-loaded right conversation panel, reply-lock gating, status lock, moderation controls). | State-machine transition guards, reply-lock enforcement until partner responds, strict participant-only message access. |
| **v4** | **Contact Unlock Billing, Viewed Companies & Support** | `contact_unlocks`, `support_tickets` migrations; `POST /inquiries/:id/unlock-contact` with subscription credit deduction, server-side partner aggregation (`GET /companies/unlocked`, `GET /companies/:companyId`), Support ticket endpoints (`/support/tickets`), and multipart `POST /profile/documents` (MinIO/S3). | **Viewed Companies** (`/companies` striped List View), **Dynamic Partner Company Profile** (`/companies/:companyId` privacy-safe multicolor dossier + `.xlsx` Excel & `.pdf` PDF downloads), and **Support** (`/support` ticket modal & help desk). | Atomic/idempotent credit billing, zero private metrics leakage on `/companies/:companyId`, contact masking until unlocked, private bucket presigned URLs. |
| **v5** | **Real-Time Events, KYC Governance & Scale** | Redis Pub/Sub SSE live notifications (`/events`), transactional email dispatcher (OTP, match alerts, reply alerts), admin compliance document verification (`WHO-GMP`, `USDMF`, `COA`, `MSDS`, `Drug License`) + immutable `audit_logs`, OTEL tracing & CI load tests. | Live notification bell/tray & real-time badge updates across Inquiries, Matches & Support, verified compliance badges, bundle splitting & Playwright Light/Dark regression suite. | Authenticated SSE channel isolation, RBAC privilege tests, OWASP Top 10 & load-test SLA sign-off. |

---

## 8. V1 Functional Specification & Backend API Contract

This section defines the exact **V1** functional scope implemented in `frontend/` and the matching API contract to build in `backend/`.

> **Frontend API Switch:** `frontend/src/shared/api/authGateway.ts` routes calls to `httpAuthClient` when `VITE_USE_MOCK_API=false` and `mockAuthClient` when `VITE_USE_MOCK_API=true`. Once backend V1 endpoints are live, set `VITE_USE_MOCK_API=false` in `frontend/.env` and delete `frontend/src/shared/api/mocks/`.

### 8.1 V1 Pages & User Flows (`frontend/`)
1. **Welcome Page (`/`):** Sofons product introduction, Buyer & Supplier value propositions, V1–V5 roadmap preview, system health/theme status, and CTAs to **Sign Up** or **Log In** (or jump to Dashboard/Profile when authenticated).
2. **Signup (`/signup`):** Full name, work email, company name, optional mobile phone, password & confirm password with inline Zod validation (every account inherently supports both buying and supplying).
3. **Login (`/login`):** Email + password authentication, show/hide password toggle, link to Forgot Password, redirects authenticated users to `/profile`.
4. **Forgot Password (`/forgot-password`):** Email submission triggering a password reset token; always shows a non-enumerating confirmation state.
5. **Reset Password (`/reset-password?token=...`):** Reads reset token from URL query (or manual input fallback), validates new password + confirmation, and redirects to `/login` on success.
6. **Profile Page (`/profile` — Protected):** Authenticated workspace view to inspect and update personal/company profile fields (`fullName`, `phone`, `companyName`, `city`, `country`, `bio`) and change password.
7. **Settings Page (`/settings` — Protected):** Workspace settings view for appearance/theme mode, password security, and API environment status, reachable from the header user menu dropdown.
8. **Leads Explorer (`/leads` — Public Preview):** Public preview of Buyer Needs (Imports) and Supplier Offers (Exports) with filter tabs and search, inviting visitors to sign up for full V3–V4 catalog/RFQ functionality.
9. **Contact Us (`/contact` — Public):** Open to all visitors without login; displays zcel India LLP direct contact info (`Bengaluru, India`, `+91 9522990120`, `info@sofons.tech`, `sales@sofons.tech`) with 1-click copy, operating hours, interactive map, FAQs, and a topic-categorized inquiry form.
10. **Terms & Conditions (`/terms`) & Privacy Policy (`/privacy` — Public):** Open legal compliance views linked from all public footers.

### 8.2 V1 Backend Endpoint Contract (`/api/v1`)

| Method & Path | Auth | Request Body / Params | Success Response | Security & Behavior Notes |
| :--- | :--- | :--- | :--- | :--- |
| `POST /api/v1/auth/signup` | Public | `{ fullName, email, password, companyName, phone? }` | `201`: `{ accessToken, user }` | Hash password with Argon2id; set `HttpOnly` refresh cookie; `409 CONFLICT` on duplicate email. |
| `POST /api/v1/auth/login` | Public | `{ email, password }` | `200`: `{ accessToken, user }` | Verify Argon2id; rate-limit per IP/email; set `HttpOnly` refresh cookie; `401` on invalid credentials. |
| `POST /api/v1/auth/refresh` | Cookie | `HttpOnly` refresh cookie | `200`: `{ accessToken, user }` | Rotate refresh token and detect reuse (revoke family on reuse). |
| `POST /api/v1/auth/logout` | Cookie | `HttpOnly` refresh cookie | `204` | Revoke session row and clear refresh cookie. |
| `POST /api/v1/auth/forgot-password` | Public | `{ email }` | `200`: `{ message }` | Always return generic `200` to prevent email enumeration; hash & store short-lived reset token (e.g. 30m TTL) and send email. |
| `POST /api/v1/auth/reset-password` | Public | `{ token, newPassword }` | `200`: `{ message }` | Verify hashed single-use token, update password hash, revoke active sessions. |
| `GET /api/v1/profile` | Bearer JWT | — | `200`: `{ user }` | Return sanitized `UserProfile` for `req.user.id`. |
| `PATCH /api/v1/profile` | Bearer JWT | `{ fullName?, phone?, companyName?, city?, country?, bio? }` | `200`: `{ user }` | Whitelisted Zod fields only; return updated `UserProfile`. |
| `POST /api/v1/profile/change-password` | Bearer JWT | `{ currentPassword, newPassword }` | `200`: `{ message }` | Verify `currentPassword`, hash `newPassword`, rotate/revoke other sessions. |
| `POST /api/v1/contact` | Public | `{ fullName, email, companyName?, phone?, topic, message }` | `201`: `{ referenceId, message }` | Open to everyone without login; rate-limit per IP, validate with Zod, and route/dispatch notification. |
| `GET /api/v1/products` | Bearer JWT | — | `200`: `{ data: SupplierProduct[] }` | Returns supplier products scoped to the authenticated user/organization. |
| `POST /api/v1/products` | Bearer JWT | `UpsertProductPayload` | `201`: `{ product }` | Validates SKU uniqueness, MOQ/price bounds, and specs array via Zod. |
| `PATCH /api/v1/products/:id` | Bearer JWT | `UpsertProductPayload` | `200`: `{ product }` | Enforces ownership before updating product fields. |
| `PATCH /api/v1/products/:id/status` | Bearer JWT | `{ status }` | `200`: `{ product }` | Transitions lifecycle (`DRAFT`, `PUBLISHED`, `PAUSED`, `ARCHIVED`). |
| `DELETE /api/v1/products/:id` | Bearer JWT | — | `204` | Deletes/archives owned product. |
| `GET /api/v1/requirements` | Bearer JWT | — | `200`: `{ data: BuyerRequirement[] }` | Returns buyer buying requirements ("Need to Buy") scoped to the authenticated user/organization. |
| `POST /api/v1/requirements` | Bearer JWT | `UpsertRequirementPayload` | `201`: `{ requirement }` | Validates RFQ reference uniqueness, quantity, target price, Incoterms, urgency, and required specs. |
| `PATCH /api/v1/requirements/:id` | Bearer JWT | `UpsertRequirementPayload` | `200`: `{ requirement }` | Enforces ownership before updating requirement fields. |
| `PATCH /api/v1/requirements/:id/status` | Bearer JWT | `{ status }` | `200`: `{ requirement }` | Transitions lifecycle (`DRAFT`, `OPEN`, `IN_REVIEW`, `AWARDED`, `CLOSED`). |
| `DELETE /api/v1/requirements/:id` | Bearer JWT | — | `204` | Deletes/closes owned buying requirement. |
| `GET /api/v1/matches` | Bearer JWT | — | `200`: `{ data: TradeMatch[] }` | Returns compatibility matches for the user's buying needs and supplier products with weighted factor breakdown. |
| `PATCH /api/v1/matches/:id/status` | Bearer JWT | `{ status }` | `200`: `{ match }` | Updates match lifecycle (`NEW`, `VIEWED`, `CONTACTED`, `DISMISSED`). |

### 8.3 Shared `UserProfile` DTO Shape
```ts
interface UserProfile {
  id: string;
  fullName: string;
  email: string;
  phone: string | null;
  companyName: string;
  city: string | null;
  country: string | null;
  bio: string | null;
  emailVerified: boolean;
  createdAt: string;
  updatedAt: string;
}
```

Once you confirm, we will begin **Version 1 (Foundation & Liquid Glass Shell)** step by step.
