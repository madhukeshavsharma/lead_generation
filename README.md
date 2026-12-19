# Sofons (`sofons.tech`) — B2B Chemical, API & Pharma Lead Generation Portal

> **Company:** zcel India LLP — Bengaluru, India  
> **Contacts:** `+91 9522990120` | `info@sofons.tech` | `sales@sofons.tech`

---

## 1. Project Overview

**Sofons** is a B2B trade marketplace and lead-generation platform built exclusively for the **Chemical**, **APIs (Active Pharmaceutical Ingredients)**, and **Pharma** industries. Every registered organization operates seamlessly as both a **Buyer** and a **Supplier**—no account-type split is needed.

### Core Platform Capabilities
- **Public Marketplace & Contact Desk:**
  - Product showcase landing page (`/`), live Trade Leads explorer (`/leads`), public Contact Us desk (`/contact`), and Terms/Privacy pages (`/terms`, `/privacy`).
  - Guest activity notifications and timed signup prompt (`GuestExploreModal`) without gating public discovery.
- **Identity, Account Security & Pharma/Chemical Onboarding:**
  - Authentication via modal workflows (Sign In, Sign Up, Forgot Password, Reset Password) backed by `scrypt` password hashing, short-lived Bearer JWTs, and `HttpOnly` refresh-cookie rotation with reuse detection.
  - Account Profile (`/profile`) with personal/company identity, `Security & Password`, and full **Pharma & Chemical Business Details** (GSTIN/VAT, CIN, IEC/EORI, D-U-N-S, Drug Manufacturing License, CDSCO/REACH/TSCA No., Business Categories strictly scoped to `Chemical`, `APIs`, `Pharma`, regulatory certifications, pharmacopeia grades, Incoterms, packaging/cold-chain, CAS numbers, and categorized compliance document uploads such as `WHO-GMP`, `COA`, `MSDS/SDS`, `USDMF/CEP`).
- **Catalogs, Compatibility Matching & Deal Negotiation:**
  - **Supplier Catalog (`/catalog`)** and **Buyer Catalog (`/buyer-catalog`)** with full lifecycle state management (`DRAFT`, `PUBLISHED`, `PAUSED`, `OPEN`, `IN_REVIEW`, `AWARDED`, `CLOSED`).
  - **Smart Matches (`/matches`)** pairing buyer needs and supplier products with compatibility scoring and factor breakdowns.
  - **Inquiries (`/inquiries`)** with `Connect` -> animated `Sent` confirmation, split grid + 1-second loaded chat panel, automatic communication states (`SENT`, `REPLIED`, `NEGOTIATING`), reply gating until partner responds, first-time response triage (`Accept`, `Hold`, `Decline`), moderation (`Report` / `Block`), irreversible deal closing (`DEAL_CLOSED`, `DEAL_DECLINED`), and subscription-gated **Contact Unlock**.
- **Viewed Companies Directory & Dynamic Partner Profiles (`/companies`, `/companies/:companyId`):**
  - **Viewed Companies (`/companies`)** displays all partners unlocked in chat in a searchable, filterable List View identified strictly by canonical `companyId`.
  - **Dynamic Company Profile (`/companies/:companyId`)** generates a privacy-safe capability dossier (zero private sales/deal counts) with 1-click **Excel (`.xlsx`)** and **PDF (`.pdf`)** downloads.
- **Support & Theming:**
  - Protected **Support (`/support`)** ticket modal and Liquid Glass UI across **Light Mode**, **Dark Mode**, and **System** (`ThemeToggle`).

### Repository Structure & Topology
`frontend/` and `backend/` are **completely independent, separately deployable projects** with zero root workspace coupling:

```text
lead_generation/
├── frontend/                 # Standalone React 19 + TypeScript + Vite 8 + Tailwind v4 SPA
├── backend/                  # Standalone Node.js + Fastify 5 + Drizzle ORM + PostgreSQL API
├── docs/
│   ├── ARCHITECTURE.md       # System design, Liquid Glass tokens, security & 5-version roadmap
│   └── BACKEND_API_SPEC.md   # Complete endpoint contracts, Zod schemas, DB entities & V1–V5 plan
├── AGENTS.md                 # Repository rules & living documentation standards
└── README.md                 # This project overview, startup & deployment guide
```

---

## 2. Prerequisites

- **Node.js:** `v22+` (verified on `v23.10.0`) & **npm**
- **PostgreSQL:** `v16+` running locally (or via Docker using `backend/docker-compose.yml`)
- **Docker** *(optional, for `backend/` local services or containerized backend deployment — `frontend/` does **not** use Docker)*

---

## 3. Starting the Project Locally

You can run the frontend alone in mock mode (`VITE_USE_MOCK_API=true`) or connect both `backend/` and `frontend/` against PostgreSQL.

### Step A — Database Setup (PostgreSQL)

Choose **Option 1 (Local PostgreSQL — Recommended, No Docker needed)** or **Option 2 (Docker Compose)**:

- **Option 1 — Local PostgreSQL (`localhost:5432`):**
  - Start your local PostgreSQL service and ensure a database named `lead_generation` and user `portal` exist (or set `DATABASE_URL` in `backend/.env` to match your local Postgres connection string).
  - Skip `docker compose up -d` completely and proceed straight to **Step B**.
- **Option 2 — Docker Compose *(optional, if Docker Desktop is installed)*:**
  ```bash
  cd backend
  docker compose up -d
  ```

### Step B — Start Backend API (`http://localhost:4000`)

```bash
cd backend
npm install
cp -n .env.example .env   # skips if backend/.env already exists
npm run db:migrate
npm run dev
```

Verify backend health in another terminal:
- `GET http://localhost:4000/api/v1/health` → `{ "status": "ok", "service": "sofons-api", ... }`
- `GET http://localhost:4000/api/v1/ready` → `{ "status": "ready", "checks": { "database": "up" } }`

> **Note:** All **V1–V5** backend API endpoints are implemented and tested in `backend/` (see [docs/BACKEND_API_SPEC.md](docs/BACKEND_API_SPEC.md) for full contracts and `backend/postman/sofons-api.postman_collection.json` for Postman import).

### Step C — Start Frontend SPA (`http://localhost:5173`)

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

Vite serves the app on `http://localhost:5173` and automatically proxies `/api/*` requests to `http://localhost:4000` (configured in `frontend/vite.config.ts`).

- **Mock Mode (Default in `.env.example`):** `VITE_USE_MOCK_API=true` runs every feature (including V2–V5 UI screens) using browser `localStorage` mocks.
- **Live Backend Mode (V1 APIs):** Set `VITE_USE_MOCK_API=false` in `frontend/.env` to send `/api/v1/*` requests to the running Fastify backend.

---

## 4. Verification & Test Commands

Run checks independently inside each project:

### Backend Verification
```bash
cd backend
npm run typecheck
npm run lint
npm run build
npm test
```

### Frontend Verification
```bash
cd frontend
npm run typecheck
npm run lint
npm run build
```

---

## 5. Production Deployment Process

Because `frontend/` and `backend/` have no cross-project runtime dependencies, deploy each independently.  
See the complete step-by-step production runbook (PM2, systemd, Nginx + SSE proxy, Vercel/Netlify/Cloudflare Pages, HTTPS cookies, and smoke checks) in **[DEPLOYMENT.md](DEPLOYMENT.md)**.

### A. Deploying `frontend/` (Standard Static Deployment — No Docker)

1. Configure build-time environment variables for your hosting provider (`Vercel`, `Netlify`, `Cloudflare Pages`, `AWS S3 + CloudFront`, or `Nginx`):
   ```env
   VITE_APP_NAME=Sofons
   VITE_API_BASE_URL=https://api.sofons.tech/api/v1
   VITE_USE_MOCK_API=false
   ```
2. Install dependencies, verify, and generate the static production bundle in `frontend/dist/`:
   ```bash
   cd frontend
   npm ci
   npm run typecheck
   npm run lint
   npm run build
   ```
3. Upload the contents of `frontend/dist/` to your static web host or CDN.
4. Configure **SPA fallback routing** so unknown paths rewrite to `/index.html` (allowing client-side routes like `/leads`, `/inquiries`, `/companies`, and `/companies/:companyId` to load directly on refresh).
5. You can preview the built bundle locally before deploying via `npm run preview`.

### B. Deploying `backend/` (Fastify API + PostgreSQL)

1. Provision production **PostgreSQL** (`>= 16`) and configure production secrets in environment variables (`backend/.env` or your host secret manager):
   ```env
   NODE_ENV=production
   PORT=4000
   LOG_LEVEL=info
   CORS_ORIGIN=https://sofons.tech
   DATABASE_URL=postgresql://<user>:<password>@<db-host>:5432/lead_generation
   JWT_ACCESS_SECRET=<random-cryptographic-secret-min-32-chars>
   JWT_REFRESH_SECRET=<different-random-cryptographic-secret-min-32-chars>
   COOKIE_SECURE=true
   ```
   > `backend/src/config/env.ts` blocks startup in `NODE_ENV=production` if development default JWT secrets are left active.

2. **Standard Node.js Deployment (PM2 / Systemd / PaaS):**
   ```bash
   cd backend
   npm ci
   npm run build
   npm run db:migrate
   npm run start
   ```
   *(For CI/VM processes, run `npm run db:migrate` during release deployment before starting `node dist/server.js`.)*

3. **Containerized Backend Deployment (Optional — uses `backend/Dockerfile`):**
   ```bash
   cd backend
   npm run db:migrate
   docker build -t sofons-api:latest .
   docker run -d --name sofons-api -p 4000:4000 --env-file .env sofons-api:latest
   ```

---

## 6. Further Documentation
- **[Production Deployment Guide](DEPLOYMENT.md):** Step-by-step backend (PM2, systemd, optional Docker), PostgreSQL migrations, frontend static build (no Docker), Nginx/SSE proxy, and smoke checks.
- **[Architecture & Design System](docs/ARCHITECTURE.md):** System topology, Liquid Glass tokens, security architecture, and the 5-version product roadmap.
- **[Backend API Specification](docs/BACKEND_API_SPEC.md):** Detailed request/response payloads, validation rules, error codes, privacy rules, and V1–V5 endpoint status.
- **[Frontend Living Instructions](frontend/AGENTS.md)** & **[Frontend Guide](frontend/README.md)**
- **[Backend Living Instructions](backend/AGENTS.md)**
