# Sofons (`sofons.tech`) — Production Deployment Guide

> **Company:** zcel India LLP — Bengaluru, India  
> **Contacts:** `+91 9522990120` | `info@sofons.tech` | `sales@sofons.tech`

This guide covers everything required to deploy **Sofons** (`backend/` and `client/`) cleanly to staging or production.

`client/` and `backend/` are **completely independent, separately deployable projects** (zero root workspace coupling):
- **`client/`**: Standard static Vite + React 19 + TypeScript SPA build (`client/dist/`). **No Docker** is used for client deployment.
- **`backend/`**: Standalone Node.js 22+ + Fastify 5 + Drizzle ORM + PostgreSQL 16+ API server listening on port `4000` (`0.0.0.0`). Can be deployed via standard Node.js (**PM2 / systemd / PaaS — recommended**) or optionally via `backend/Dockerfile`.

---

## 1. Pre-Deployment Checklist

Before deploying any release, run verification checks independently in both projects:

### Backend Checks
```bash
cd backend
npm ci
npm run typecheck
npm run lint
npm run build
npm test
```

### Client Checks
```bash
cd client
npm ci
npm run typecheck
npm run lint
npm run build
```

---

## 2. Database Provisioning & Migrations (`PostgreSQL >= 16`)

1. Provision a managed or self-hosted **PostgreSQL 16+** database (e.g., RDS, Cloud SQL, Supabase, Neon, or local server Postgres).
2. Create a dedicated database and least-privilege user:
   ```sql
   CREATE USER sofons_app WITH PASSWORD '<strong-db-password>';
   CREATE DATABASE lead_generation OWNER sofons_app;
   ```
3. Set `DATABASE_URL` in your deployment environment:
   ```env
   DATABASE_URL=postgresql://sofons_app:<strong-db-password>@<db-host>:5432/lead_generation
   ```
4. Apply Drizzle SQL migrations from `backend/drizzle/` before starting the new backend release:
   ```bash
   cd backend
   npm run db:migrate
   ```
   *(Uses `backend/drizzle.config.ts`, schema `backend/src/db/schema.ts`, and migration files in `backend/drizzle/`.)*

---

## 3. Backend Deployment (`backend/`)

### 3.1 Production Environment Variables

Configure these in your host secret manager or `backend/.env` (never commit `.env` to Git):

```env
NODE_ENV=production
PORT=4000
LOG_LEVEL=info
CORS_ORIGIN=https://sofons.tech

# PostgreSQL
DATABASE_URL=postgresql://sofons_app:<strong-db-password>@<db-host>:5432/lead_generation

# Security Secrets (MUST be >= 32 chars and different from dev defaults)
JWT_ACCESS_SECRET=<openssl-rand-base64-48-output>
JWT_REFRESH_SECRET=<different-openssl-rand-base64-48-output>

# Token TTLs & Cookie Security (defaults: 900s access, 30d refresh)
ACCESS_TOKEN_TTL_SECONDS=900
REFRESH_TOKEN_TTL_DAYS=30
COOKIE_SECURE=true
```

Generate two distinct cryptographic secrets with:
```bash
openssl rand -base64 48
openssl rand -base64 48
```

> **Startup Safety Rules (`backend/src/config/env.ts`):**
> - When `NODE_ENV=production`, the server **refuses to start** if `JWT_ACCESS_SECRET` or `JWT_REFRESH_SECRET` still match the development defaults or are shorter than 32 characters.
> - `env.isCookieSecure` automatically enables the `Secure` cookie flag whenever `NODE_ENV=production` or `COOKIE_SECURE=true`.
> - `CORS_ORIGIN` accepts a comma-separated list of allowed origins (e.g. `https://sofons.tech,https://www.sofons.tech`).

---

### 3.2 Option A — Standard Node.js Deployment (Recommended: PM2 or systemd)

#### Build & Migrate
```bash
cd backend
npm ci
npm run build
npm run db:migrate
```

#### Run with PM2
```bash
npm install -g pm2
cd backend
pm2 start dist/server.js --name sofons-api --time
pm2 save
pm2 startup
```

To deploy an update later:
```bash
cd backend
git pull
npm ci
npm run build
npm run db:migrate
pm2 reload sofons-api
```

#### Alternative: Run with `systemd` (Ubuntu/Debian/RHEL VM)
Create `/etc/systemd/system/sofons-api.service`:
```ini
[Unit]
Description=Sofons Backend API (Fastify)
After=network.target postgresql.service

[Service]
Type=simple
User=www-data
WorkingDirectory=/var/www/sofons/backend
EnvironmentFile=/var/www/sofons/backend/.env
ExecStart=/usr/bin/node /var/www/sofons/backend/dist/server.js
Restart=on-failure
RestartSec=5

[Install]
WantedBy=multi-user.target
```

Enable and start:
```bash
sudo systemctl daemon-reload
sudo systemctl enable sofons-api
sudo systemctl start sofons-api
sudo systemctl status sofons-api
```

---

### 3.3 Option B — VPS Docker Deployment (Dedicated Folder in `/var/www/sofons`)

If your VPS already hosts another project subfolder such as `/var/www/bizdiving_backend`, place Sofons in its own subfolder (`/var/www/sofons`), on its own Docker network (`sofons_net`), and verify which host port is free (`ss -tulpn | grep -E ':(4000|5432)\s'`):

```bash
# 1. Create dedicated folder alongside existing projects & private Docker network
sudo mkdir -p /var/www/sofons && sudo chown -R "$USER":"$USER" /var/www/sofons
git clone <PUBLIC_GIT_REPO_HTTPS_URL> /var/www/sofons
docker network create sofons_net

# 2. Start PostgreSQL inside sofons_net (not exposed publicly on 5432)
docker run -d \
  --name sofons-postgres \
  --network sofons_net \
  --restart unless-stopped \
  -e POSTGRES_USER=sofons_app \
  -e POSTGRES_PASSWORD='<STRONG_DB_PASSWORD>' \
  -e POSTGRES_DB=lead_generation \
  -v sofons_pg_data:/var/lib/postgresql/data \
  postgres:16-alpine

# 3. Create /var/www/sofons/backend/.env (with DATABASE_URL host=sofons-postgres) and run Drizzle migrations
# Note: --include=dev is required because NODE_ENV=production in .env makes npm ci skip devDependencies (drizzle-kit)
cd /var/www/sofons/backend
docker run --rm \
  --network sofons_net \
  --env-file /var/www/sofons/backend/.env \
  -v /var/www/sofons/backend:/app \
  -w /app \
  node:22-alpine \
  sh -c "npm ci --include=dev && npm run db:migrate"

# 4. Build & start API on a free localhost port (e.g. 4000, or 4010 if 4000 is taken)
docker build -t sofons-api:latest .
docker run -d \
  --name sofons-api \
  --network sofons_net \
  --restart unless-stopped \
  -p 127.0.0.1:4000:4000 \
  --env-file /var/www/sofons/backend/.env \
  sofons-api:latest
```

> If port `4000` is already used by `/var/www/bizdiving_backend`, map another free host port such as `-p 127.0.0.1:4010:4000` and update Nginx `proxy_pass http://127.0.0.1:4010;` accordingly.

---

## 4. Client Deployment (`client/` — Normal Static Build, No Docker)

The client compiles into static assets in `client/dist/`. Do **not** containerize it; deploy `client/dist/` directly to your CDN, static host, or web server.

### 4.1 Production Environment Variables (`client/.env.production`)

Create `client/.env.production` (or inject these in your hosting dashboard before `npm run build`):

```env
VITE_APP_NAME=Sofons
VITE_API_BASE_URL=https://api.sofons.com/api/v1
VITE_USE_MOCK_API=false
```

> **Tip (Same-Origin Proxy):** If your Nginx/CDN serves both the SPA and proxies `/api/v1/*` on `https://sofons.tech`, set `VITE_API_BASE_URL=/api/v1`.  
> **Important:** Make sure `VITE_USE_MOCK_API=false` in production so all requests go to the live Fastify backend rather than browser `localStorage` mocks.

### 4.2 Build Static Bundle
```bash
cd client
npm ci
npm run typecheck
npm run lint
npm run build
```

This generates the production bundle in `client/dist/`.  
*(Optional local check before upload: `npm run preview`.)*

### 4.3 Hosting Targets & Required SPA Fallback Routing

Because Sofons uses client-side history routing (`/leads`, `/catalog`, `/buyer-catalog`, `/matches`, `/inquiries`, `/companies`, `/companies/:companyId`, `/support`, `/profile`, `/settings`, `/contact`), **all non-file routes must rewrite to `/index.html`**.

#### Option 1 — Nginx (VM / Self-Hosted)
Upload `client/dist/*` to `/var/www/sofons/client/dist` and add a separate Nginx virtual host:
```nginx
server {
    listen 80;
    server_name sofons.tech www.sofons.tech;
    return 301 https://$host$request_uri;
}

server {
    listen 443 ssl http2;
    server_name sofons.tech www.sofons.tech;

    # TLS certificates (Certbot / Let's Encrypt / Managed TLS)
    ssl_certificate     /etc/letsencrypt/live/sofons.tech/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/sofons.tech/privkey.pem;

    root /var/www/sofons/client/dist;
    index index.html;

    # Immutable cache for hashed Vite assets
    location /assets/ {
        expires 1y;
        add_header Cache-Control "public, immutable";
        try_files $uri =404;
    }

    # Optional: proxy /api/* on the same domain to Fastify backend
    location /api/ {
        proxy_pass http://127.0.0.1:4000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;

        # Required for V5 SSE real-time stream (GET /api/v1/events)
        proxy_buffering off;
        proxy_cache off;
        proxy_read_timeout 3600s;
    }

    # SPA fallback so refreshing /companies/:id or /leads loads index.html
    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

#### Option 2 — Vercel / Netlify / Cloudflare Pages
- **Root directory:** `client`
- **Build command:** `npm ci && npm run build`
- **Output directory:** `dist`
- **Environment variables:** `VITE_APP_NAME=Sofons`, `VITE_API_BASE_URL=https://api.sofons.com/api/v1`, `VITE_USE_MOCK_API=false`
- **SPA Rewrite:**
  - **Vercel (`client/vercel.json`):** `{ "rewrites": [{ "source": "/(.*)", "destination": "/index.html" }] }`
  - **Netlify (`client/public/_redirects`):** `/* /index.html 200`
  - **Cloudflare Pages:** Automatically serves `/index.html` for unknown routes when no `404.html` exists.

---

## 5. Reverse Proxy, HTTPS Cookie & SSE Notes

1. **HTTPS & `HttpOnly` Refresh Cookies:**
   - `backend/src/shared/cookies.ts` issues the refresh token cookie with `HttpOnly`, `SameSite=Lax`, `Path=/api/v1/auth`, and `Secure` (in production).
   - Deploy `client` and `backend` on the same site/domain family (for example `https://sofons.tech` and `https://api.sofons.tech`, or both behind `https://sofons.tech` with `/api/` proxied) so `SameSite=Lax` cookies are sent on `/api/v1/auth/refresh` and `/api/v1/auth/logout`.
   - Always terminate HTTPS in front of both client and backend in production (`COOKIE_SECURE=true`).
2. **Nginx Subdomain Proxy for `api.sofons.com` (if using a separate API subdomain):**
   ```nginx
   server {
       listen 443 ssl http2;
       server_name api.sofons.com;

       ssl_certificate     /etc/letsencrypt/live/api.sofons.com/fullchain.pem;
       ssl_certificate_key /etc/letsencrypt/live/api.sofons.com/privkey.pem;

       location / {
           proxy_pass http://127.0.0.1:4000;
           proxy_http_version 1.1;
           proxy_set_header Host $host;
           proxy_set_header X-Real-IP $remote_addr;
           proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
           proxy_set_header X-Forwarded-Proto $scheme;

           # Keep V5 Server-Sent Events (/api/v1/events) unbuffered
           proxy_buffering off;
           proxy_cache off;
           proxy_read_timeout 3600s;
       }
   }
   ```
3. **Database TLS (Managed Postgres):** If your managed PostgreSQL provider requires SSL, append `?sslmode=require` to `DATABASE_URL`.

---

## 6. Post-Deployment Verification

Run these checks immediately after deploying:

1. **Backend Liveness & Database Readiness:**
   ```bash
   curl -fsS https://api.sofons.com/api/v1/health
   curl -fsS https://api.sofons.com/api/v1/ready
   ```
   Confirm `/ready` returns `"status": "ready"` and `"database": "up"`.
2. **Frontend SPA Routing Check:**
   - Open `https://sofons.tech` and hard-refresh `https://sofons.tech/leads` and `https://sofons.tech/contact` (verifies SPA rewrite works).
   - Confirm no mock-mode banner or browser storage fallback is active (`VITE_USE_MOCK_API=false`).
3. **End-to-End API Smoke Test (Postman):**
   - Import [sofons-api.postman_collection.json](backend/postman/sofons-api.postman_collection.json) into Postman.
   - Set collection variable `baseUrl` to `https://api.sofons.com/api/v1` and verify Sign Up / Sign In, Profile, Catalog, Leads, Smart Matches, Inquiries, Viewed Companies, Notifications/SSE, and KYC routes.
