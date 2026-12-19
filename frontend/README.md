# Sofons Frontend (`sofons.tech`)

Standalone React 19 + TypeScript + Vite 8 + Tailwind CSS v4 Single-Page Application for the **Sofons** Chemical, API & Pharma B2B Portal (zcel India LLP).

## Local Development

```bash
cd frontend
npm install
cp .env.example .env
npm run dev
```

## Production Build & Standard Deployment (No Docker)

Build the static bundle into `frontend/dist/`:

```bash
cd frontend
npm run typecheck
npm run lint
npm run build
```

Preview the production bundle locally:

```bash
cd frontend
npm run preview
```

Deploy `frontend/dist/` directly to any static host, CDN, Vercel, Netlify, Cloudflare Pages, or web server (configured with SPA fallback to `/index.html`), and set `VITE_API_BASE_URL` in your build environment to point to the separate backend URL.
