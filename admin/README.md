# Sofons Admin Portal (`admin/`)

Standalone React 19 + TypeScript + Vite Operations & Compliance Console for Sofons (`sofons.tech`), running on **port 3000**.

## Local Development

```bash
cd admin
npm install
npm run dev       # Starts on http://localhost:3000
```

## Verification & Build

```bash
cd admin
npm run typecheck
npm run lint
npm run build
```

## Environment Variables

Copy `.env.example` to `.env`:
- `VITE_APP_NAME=Sofons Admin`
- `VITE_API_BASE_URL=http://localhost:4000/api/v1` (or `https://api.sofons.com/api/v1` in production)
- `VITE_USE_MOCK_API=false` (`true` enables offline mock mode with demo admin `admin@sofons.tech` / `Password123`)
