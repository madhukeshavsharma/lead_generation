# Sofons Backend API & Functional Specification

> **Purpose:** Complete backend implementation blueprint derived directly from all `client/` contracts (`client/src/shared/contracts/*`), HTTP gateways (`client/src/shared/api/http*Client.ts`), mock adapters, and UI workflows.
>
> **Maintenance Rule:** Whenever a client feature is added or updated and requires backend support (new endpoints, request/response fields, validation rules, error codes, or business logic), **update both the relevant feature section and the Changelog in this document**.

---

## 1. Global Architecture & Cross-Cutting Rules

- **Base URL Prefix:** `/api/v1` (configured via `VITE_API_BASE_URL` or `APP_CONFIG.API_PREFIX`)
- **Service Identity:** `sofons-api` | Domain: `sofons.tech` | Company: `zcel India LLP`, Bengaluru, India
- **Authentication Transport:**
  - Short-lived JWT Access Token returned in JSON (`accessToken`) and stored in client memory; sent on protected calls via `Authorization: Bearer <accessToken>`.
  - Refresh token persisted in an `HttpOnly`, `SameSite`, `Secure` (in production) cookie; browser requests send `credentials: 'include'`.
  - CORS must enable `credentials: true` and allowlist client origin(s) via `CORS_ORIGIN`.
- **Canonical Entity Identification (Strict Rule):**
  - Every user (`id`, `counterpartyUserId`, `senderId`, `contactUserId`) and every company (`companyId`, `counterpartyCompanyId`) **must** be identified, persisted, queried, and linked by immutable unique ID — **never** by mutable company names, person names, or URL slugs.
- **Unified Dual-Side Accounts:**
  - Every authenticated account/company supports both **Buyer** and **Supplier** workflows (`Supplier Catalog`, `Buyer Catalog`, `Smart Matches`, `Leads`, `Inquiries`) without a restrictive account-level role flag.
- **Strict Allowed Business & Product Categories (3 Only):**
  - `'Chemical'` | `'APIs'` | `'Pharma'`
- **Standard Error Format (`application/problem+json` — RFC 7807):**

```json
{
  "type": "https://api.sofons.tech/errors/VALIDATION_ERROR",
  "title": "Validation Failed",
  "status": 400,
  "detail": "One or more fields are invalid.",
  "code": "VALIDATION_ERROR",
  "requestId": "req_01J...",
  "errors": [
    { "field": "email", "message": "Enter a valid work email" }
  ]
}
```

**Standard `ERROR_CODES`:** `VALIDATION_ERROR` (`400`), `UNAUTHORIZED` (`401`), `FORBIDDEN` (`403`), `NOT_FOUND` (`404`), `CONFLICT` (`409`), `RATE_LIMITED` (`429`), `INTERNAL_ERROR` (`500`), `SERVICE_UNAVAILABLE` (`503`).

---

## 2. 5-Version Backend Delivery Roadmap (V1 – V5)

All client requirements are organized into **5 progressive vertical backend releases** so you can ship and connect `backend/` incrementally while keeping existing `client/` gateways (`VITE_USE_MOCK_API`) green at each stage:

| Version | Milestone Name | API Endpoints & Backend Deliverables | Core PostgreSQL Tables | Verification Gate |
| :--- | :--- | :--- | :--- | :--- |
| **V1** | **Core Auth, Identity, Profile & Public Desk** | `GET /health`, `GET /ready`, `POST /auth/signup`, `POST /auth/login`, `POST /auth/refresh`, `POST /auth/logout`, `POST /auth/forgot-password`, `POST /auth/reset-password`, `GET /profile`, `PATCH /profile` (with Pharma/Chemical `businessDetails` & `documents[]`), `POST /profile/change-password`, `POST /contact` | `companies`, `users`, `refresh_sessions`, `password_reset_tokens`, `company_documents`, `public_contact_submissions` | Argon2id + JWT/HttpOnly cookie rotation, RFC 7807 errors, canonical `usr_*`/`cmp_*` IDs, Helmet/CORS + rate limits. |
| **V2** | **Supplier Catalog, Buyer RFQs & Public Leads** | `GET/POST /products`, `PATCH /products/:id`, `PATCH /products/:id/status`, `DELETE /products/:id`, `GET/POST /requirements`, `PATCH /requirements/:id`, `PATCH /requirements/:id/status`, `DELETE /requirements/:id`, `GET /leads`, `GET /activity-feed` | `supplier_products`, `buyer_requirements` (with `tsvector`/`pg_trgm` indexes & `alreadyConnected` resolution) | Strict `'Chemical' | 'APIs' | 'Pharma'` categories, tenant ownership checks, price/MOQ bounds. |
| **V3** | **Smart Compatibility Matching & Inquiry Chat** | `GET /matches`, `PATCH /matches/:id/status`, `GET/POST /inquiries`, `POST /inquiries/:id/replies`, `PATCH /inquiries/:id/read`, `PATCH /inquiries/:id/deal-status`, `PATCH /inquiries/:id/decision`, `PATCH /inquiries/:id/block`, `POST /inquiries/:id/report` | `trade_matches`, `inquiries`, `inquiry_messages` | Reply-lock gating (`SENT` until counterparty replies), first-message triage, block/report enforcement, irreversible `DEAL_CLOSED`/`DEAL_DECLINED`. |
| **V4** | **Contact Unlock Billing, Viewed Companies & Support** | `POST /inquiries/:id/unlock-contact`, `GET /companies/unlocked`, `GET /companies/:companyId`, `GET/POST /support/tickets`, `PATCH /support/tickets/:id/resolve`, plus multipart `POST /profile/documents` (S3/MinIO object storage) | `contact_unlocks`, `support_tickets` | Atomic subscription credit deduction & idempotent unlock, privacy-gated `counterpartyEmail`/`counterpartyPhone`, zero internal sales/deal metrics on `/companies/:companyId`. |
| **V5** | **Real-Time Events, Document KYC Verification & Scale** | Live SSE / Redis Pub-Sub events for chat replies, Smart Matches, and tickets; transactional emails (OTP/reset/inquiry alerts); admin KYC verification workflow for GMP/USDMF/COA/MSDS/Drug License uploads; OTEL tracing, pooling & CI load tests. | `notifications`, `audit_logs` | Authenticated SSE tenant scoping, signed document URLs, OWASP & load-test SLA verification. |

---

## 2A. Endpoint Summary Index

| Version | Module | Method & Path | Auth | Implemented In `backend/`? | Client Integration |
|---|---|---|---|---|---|
| **V1** | Health | `GET /api/v1/health` | Public | Yes | `health.ts` |
| **V1** | Readiness | `GET /api/v1/ready` | Public | Yes | - |
| **V1** | Auth | `POST /api/v1/auth/signup` | Public | Yes | `httpAuthClient.ts` |
| **V1** | Auth | `POST /api/v1/auth/login` | Public | Yes | `httpAuthClient.ts` |
| **V1** | Auth | `POST /api/v1/auth/refresh` | Cookie | Yes | `httpAuthClient.ts` |
| **V1** | Auth | `POST /api/v1/auth/logout` | Public/Cookie | Yes | `httpAuthClient.ts` |
| **V1** | Auth | `POST /api/v1/auth/forgot-password` | Public | Yes | `httpAuthClient.ts` |
| **V1** | Auth | `POST /api/v1/auth/reset-password` | Public | Yes | `httpAuthClient.ts` |
| **V1** | Profile | `GET /api/v1/profile` | Bearer | Yes | `httpAuthClient.ts` |
| **V1** | Profile | `PATCH /api/v1/profile` | Bearer | Yes | `httpAuthClient.ts` |
| **V1** | Profile | `POST /api/v1/profile/change-password` | Bearer | Yes | `httpAuthClient.ts` |
| **V1** | Contact | `POST /api/v1/contact` | Public | Yes | `httpContactClient.ts` |
| **V2** | Supplier Catalog | `GET /api/v1/products` | Bearer | Yes | `httpCatalogClient.ts` |
| **V2** | Supplier Catalog | `POST /api/v1/products` | Bearer | Yes | `httpCatalogClient.ts` |
| **V2** | Supplier Catalog | `PATCH /api/v1/products/:id` | Bearer | Yes | `httpCatalogClient.ts` |
| **V2** | Supplier Catalog | `PATCH /api/v1/products/:id/status` | Bearer | Yes | `httpCatalogClient.ts` |
| **V2** | Supplier Catalog | `DELETE /api/v1/products/:id` | Bearer | Yes | `httpCatalogClient.ts` |
| **V2** | Buyer Catalog | `GET /api/v1/requirements` | Bearer | Yes | `httpBuyerCatalogClient.ts` |
| **V2** | Buyer Catalog | `POST /api/v1/requirements` | Bearer | Yes | `httpBuyerCatalogClient.ts` |
| **V2** | Buyer Catalog | `PATCH /api/v1/requirements/:id` | Bearer | Yes | `httpBuyerCatalogClient.ts` |
| **V2** | Buyer Catalog | `PATCH /api/v1/requirements/:id/status` | Bearer | Yes | `httpBuyerCatalogClient.ts` |
| **V2** | Buyer Catalog | `DELETE /api/v1/requirements/:id` | Bearer | Yes | `httpBuyerCatalogClient.ts` |
| **V2** | Trade Leads | `GET /api/v1/leads` | Public (Optional Bearer) | Yes | Local `LeadsPage.tsx` (V2 live API ready) |
| **V2** | Activity Ticker | `GET /api/v1/activity-feed` | Public | Yes | Local `GuestActivityToast.tsx` (V2 live API ready) |
| **V3** | Smart Matches | `GET /api/v1/matches` | Bearer | Yes | `httpMatchesClient.ts` |
| **V3** | Smart Matches | `PATCH /api/v1/matches/:id/status` | Bearer | Yes | `httpMatchesClient.ts` |
| **V3** | Inquiries | `GET /api/v1/inquiries` | Bearer | Yes | `httpInquiriesClient.ts` |
| **V3** | Inquiries | `POST /api/v1/inquiries` | Bearer | Yes | `httpInquiriesClient.ts` |
| **V3** | Inquiries | `POST /api/v1/inquiries/:id/replies` | Bearer | Yes | `httpInquiriesClient.ts` |
| **V3** | Inquiries | `PATCH /api/v1/inquiries/:id/read` | Bearer | Yes | `httpInquiriesClient.ts` |
| **V3** | Inquiries | `PATCH /api/v1/inquiries/:id/deal-status` | Bearer | Yes | `httpInquiriesClient.ts` |
| **V3** | Inquiries | `PATCH /api/v1/inquiries/:id/decision` | Bearer | Yes | `httpInquiriesClient.ts` |
| **V3** | Inquiries | `PATCH /api/v1/inquiries/:id/block` | Bearer | Yes | `httpInquiriesClient.ts` |
| **V3** | Inquiries | `POST /api/v1/inquiries/:id/report` | Bearer | Yes | `httpInquiriesClient.ts` |
| **V4** | Inquiries Unlock | `POST /api/v1/inquiries/:id/unlock-contact` | Bearer | Yes | `httpInquiriesClient.ts` |
| **V4** | Companies | `GET /api/v1/companies/unlocked` & `GET /api/v1/companies/:companyId` | Bearer | Yes | `companyProfileService.ts` (V4 live API ready) |
| **V4** | Profile Docs | `POST /api/v1/profile/documents` & `DELETE /api/v1/profile/documents/:docId` | Bearer | Yes | Extends `BusinessDetailsSection.tsx` |
| **V4** | Support | `GET /api/v1/support/tickets` | Bearer | Yes | `httpSupportClient.ts` |
| **V4** | Support | `POST /api/v1/support/tickets` | Bearer | Yes | `httpSupportClient.ts` |
| **V4** | Support | `PATCH /api/v1/support/tickets/:id/resolve` | Bearer | Yes | `httpSupportClient.ts` |
| **V5** | Real-Time Events | `GET /api/v1/events`, `GET /api/v1/notifications`, `PATCH /api/v1/notifications/:id/read`, `PATCH /api/v1/notifications/read-all` | Bearer | Yes | Notification tray (10-minute `/events` poll + SSE) |
| **V5** | KYC & Audit | `GET /api/v1/kyc/status`, `POST /api/v1/kyc/submit`, `GET /api/v1/audit-logs`, Admin `/admin/kyc/*` | Bearer / Admin | Yes | Verified partner & compliance badges |
| **V5+** | Saved Favorites | `GET /api/v1/favorites`, `POST /api/v1/favorites`, `DELETE /api/v1/favorites/:id` | Bearer | Yes | `httpFavoritesClient.ts`, `FavoritesPage.tsx` |
| **V5+** | Subscriptions & Hold | `GET /api/v1/subscription`, `GET /api/v1/subscription/plans`, `POST /api/v1/subscription/upgrade`, `PATCH /api/v1/admin/subscriptions/:companyId` | Bearer / Admin | Yes | `httpSubscriptionClient.ts`, `UpgradeSubscriptionModal.tsx` |
| **V5+** | Admin Portal | `GET /api/v1/admin/overview`, `/admin/accounts*`, `/admin/listings*`, `/admin/moderation/reports*`, `/admin/support/tickets*`, `/admin/audit-logs` | Admin (`role = ADMIN`) | Yes | Standalone `admin/` React console (`:3000`) |

---

## 3. Shared Data Structures (`UserProfile` & `BusinessDetails`)

### `UserProfile`
Used by Auth (`signup`, `login`, `refresh`) and Profile (`GET /profile`, `PATCH /profile`):

```json
{
  "id": "usr_demo_01",
  "companyId": "cmp_aurosynth_01",
  "fullName": "Aarav Mehta",
  "email": "demo@sofons.tech",
  "phone": "+91 9876543210",
  "companyName": "AuroSynth Chemicals & APIs Pvt Ltd",
  "city": "Bengaluru",
  "country": "India",
  "bio": "WHO-GMP & ISO 9001 certified API buyer & supplier.",
  "emailVerified": true,
  "businessDetails": {
    "tradeRole": "Manufacturer & Exporter",
    "legalEntityType": "Private Limited",
    "yearEstablished": "2016",
    "website": "https://aurosynth.sofons.tech",
    "gstVatNumber": "29AABCA1234F1Z5",
    "cinRegistrationNo": "U24230KA2016PTC091234",
    "iecCode": "AAACA1234F",
    "dunsNumber": "65-042-8190",
    "drugLicenseNo": "Form 25 / KA-API-1048",
    "cdscoReachNumber": "CDSCO-API-2026-0881",
    "plantAddress": "Plot 42, Peenya Industrial Area Phase II, Bengaluru, Karnataka 560058, India",
    "businessSegments": ["Chemical", "APIs", "Pharma"],
    "certifications": ["WHO-GMP", "ISO 9001:2015", "USDMF", "REACH Registered"],
    "pharmacopeiaGrades": ["USP", "EP", "BP", "IP"],
    "incoterms": ["FOB", "CIF", "DDP"],
    "annualCapacity": "120 MT/year · Kg to Multi-Ton",
    "cleanroomStandard": "ISO Class 8 Cleanroom · SS316 & Glass-Lined Reactors",
    "packagingColdChain": "25 kg HDPE & Fiber Drums, Amber Glass, 2-8 C Cold-Chain",
    "primaryCasNumbers": "134523-03-8 (Atorvastatin Calcium), 1115-70-4 (Metformin HCl)",
    "documents": [
      {
        "id": "doc_seed_gmp",
        "docType": "GMP_CERTIFICATE",
        "fileName": "AuroSynth_WHO_GMP_Certificate.pdf",
        "mimeType": "application/pdf",
        "sizeBytes": 248320,
        "certificateNumber": "WHO-GMP/KA/2026/0419",
        "expiryDate": "2028-03-31",
        "uploadedAt": "2026-12-18T10:00:00.000Z",
        "dataUrl": "data:application/pdf;base64,..."
      }
    ]
  },
  "createdAt": "2026-12-18T10:00:00.000Z",
  "updatedAt": "2026-12-18T10:00:00.000Z"
}
```

**Allowed `documents[].docType` values in Pharma & Chemical onboarding:**
`GMP_CERTIFICATE`, `COA`, `MSDS`, `USDMF_CEP`, `DRUG_LICENSE`, `ISO_CERTIFICATE`, `IEC_GST_TAX`, `REACH_CDSCO`, `QUALITY_NDA`.

**Allowed `businessSegments[]` values:** Strictly `'Chemical'`, `'APIs'`, `'Pharma'`.

---

## 4. Detailed Module Specifications

### Module A — Health & Readiness
- **`GET /api/v1/health`** -> `200 OK`: `{ status: 'ok' | 'degraded', service, version, environment, timestamp, uptimeSeconds }`
- **`GET /api/v1/ready`** -> `200 OK` / `503 Service Unavailable`: `{ status: 'ready' | 'not_ready', checks: { database: 'up' | 'down' | 'unconfigured' }, timestamp }`

---

### Module B — Authentication (`/api/v1/auth/*`)

Password policy (`PasswordRuleSchema`): 8–128 chars, at least 1 uppercase letter, 1 lowercase letter, and 1 digit.

1. **`POST /api/v1/auth/signup`** (Public)
   - **Request Body:**
     ```json
     {
       "fullName": "Priya Nair",
       "email": "priya@chemtrade.in",
       "companyName": "ChemTrade Formulations Pvt Ltd",
       "phone": "+91 9820012345",
       "password": "Password123"
     }
     ```
     (`fullName`: 2–100, `email`: valid lowercase unique, `companyName`: 2–120, `phone`: optional <= 20)
   - **Behavior:** Create unique user `id` (`usr_...`) and company `companyId` (`cmp_...`), set HttpOnly refresh cookie. Duplicate email returns `409 CONFLICT`.
   - **Response (`201 Created`):**
     ```json
     { "accessToken": "eyJ...", "user": { /* UserProfile */ } }
     ```

2. **`POST /api/v1/auth/login`** (Public)
   - **Request Body:** `{ "email": "demo@sofons.tech", "password": "Password123" }`
   - **Behavior:** Verify credentials, set HttpOnly refresh cookie. Invalid credentials return `401 UNAUTHORIZED`.
   - **Response (`200 OK`):** `{ "accessToken": "eyJ...", "user": { /* UserProfile */ } }`

3. **`POST /api/v1/auth/refresh`** (Refresh Cookie)
   - **Request Body:** None (`credentials: 'include'`).
   - **Behavior:** Validate & rotate HttpOnly refresh token; return fresh short-lived `accessToken` + current `UserProfile`. Missing/expired cookie returns `401 UNAUTHORIZED`.
   - **Response (`200 OK`):** `{ "accessToken": "eyJ...", "user": { /* UserProfile */ } }`

4. **`POST /api/v1/auth/logout`** (Public / Cookie)
   - **Request Body:** None.
   - **Behavior:** Revoke refresh session and clear refresh cookie.
   - **Response (`204 No Content` / `200 OK`):** Empty body.

5. **`POST /api/v1/auth/forgot-password`** (Public)
   - **Request Body:** `{ "email": "demo@sofons.tech" }`
   - **Behavior:** Always respond identically whether email exists (prevent enumeration); generate time-limited reset token (30m) and send via email.
   - **Response (`200 OK`):** `{ "message": "If an account exists for that email, a password reset link has been sent." }`

6. **`POST /api/v1/auth/reset-password`** (Public)
   - **Request Body:** `{ "token": "rst_...", "newPassword": "Password123" }` (`token` >= 6 chars, `newPassword` satisfies password policy)
   - **Behavior:** Verify valid unexpired token, hash & replace password, invalidate token. Expired/invalid returns `400 VALIDATION_ERROR`.
   - **Response (`200 OK`):** `{ "message": "Your password has been reset. You can now sign in." }`

---

### Module C — Profile, Business Details & Security (`/api/v1/profile`)

1. **`GET /api/v1/profile`** (Bearer Auth Required)
   - **Response (`200 OK`):** `{ "user": { /* UserProfile */ } }`

2. **`PATCH /api/v1/profile`** (Bearer Auth Required)
   - **Request Body:**
     ```json
     {
       "fullName": "Aarav Mehta",
       "companyName": "AuroSynth Chemicals & APIs Pvt Ltd",
       "phone": "+91 9876543210",
       "city": "Bengaluru",
       "country": "India",
       "bio": "WHO-GMP certified API partner.",
       "businessDetails": { /* Optional full BusinessDetails object including documents[] */ }
     }
     ```
     (`fullName`: 2–100, `companyName`: 2–120, `phone`: nullable <= 20, `city`: nullable <= 80, `country`: nullable <= 80, `bio`: nullable <= 500, `documents[].dataUrl`: <= 520,000 chars or migrated to object storage S3/MinIO URLs in backend).
   - **Response (`200 OK`):** `{ "user": { /* Updated UserProfile */ } }`
   - *Backend Note:* For production file sizes (> 350 KB up to 5 MB), also implement `POST /api/v1/profile/documents` (multipart upload to MinIO/S3) returning a `BusinessDocument` record while preserving `PATCH /api/v1/profile` compatibility.

3. **`POST /api/v1/profile/change-password`** (Bearer Auth Required)
   - **Request Body:** `{ "currentPassword": "OldPassword1", "newPassword": "NewPassword2" }`
   - **Behavior:** Verify `currentPassword` (else `400 VALIDATION_ERROR`), validate `newPassword` rules, update password hash.
   - **Response (`200 OK`):** `{ "message": "Password updated successfully." }`

---

### Module D — Public Contact Us Desk (`/api/v1/contact`)

1. **`POST /api/v1/contact`** (Public — No Login Required)
   - **Request Body:**
     ```json
     {
       "fullName": "Dr. Kavita Rao",
       "email": "kavita@pharmasupply.com",
       "companyName": "PharmaSupply India",
       "phone": "+91 9811100000",
       "topic": "SALES",
       "message": "Interested in enterprise API supplier onboarding."
     }
     ```
     (`topic`: `'GENERAL' | 'SALES' | 'PARTNERSHIP' | 'SUPPORT'`, `message`: 10–1500 chars)
   - **Response (`201 Created`):**
     ```json
     {
       "referenceId": "CNT-2026-0142",
       "message": "Thank you for contacting Sofons. Our team will respond within 1 business day."
     }
     ```

---

### Module E — Supplier Catalog (`/api/v1/products`)

**Enums:**
- `status`: `'DRAFT' | 'PUBLISHED' | 'PAUSED' | 'ARCHIVED'` (default `'DRAFT'`)
- `currency`: `'INR' | 'USD' | 'EUR'`
- `unit`: `'kg' | 'tons' | 'liters' | 'drums' | 'units' | 'boxes'`
- `category`: `'Chemical' | 'APIs' | 'Pharma'`

1. **`GET /api/v1/products`** (Bearer Auth — Tenant Scoped to user's `companyId`)
   - **Response (`200 OK`):**
     ```json
     {
       "data": [
         {
           "id": "prd_01",
           "title": "Metformin Hydrochloride API (USP / EP Grade)",
           "sku": "API-MET-500",
           "category": "APIs",
           "description": "WHO-GMP and CEP-certified crystalline API...",
           "moq": 500,
           "unit": "kg",
           "minUnitPrice": 6.8,
           "maxUnitPrice": 8.4,
           "currency": "USD",
           "leadTimeDays": 14,
           "originCountry": "India",
           "hsCode": "2925.29",
           "specs": [{ "key": "CAS Number", "value": "1115-70-4" }],
           "status": "PUBLISHED",
           "createdAt": "2026-12-18T10:00:00.000Z",
           "updatedAt": "2026-12-18T10:00:00.000Z"
         }
       ]
     }
     ```

2. **`POST /api/v1/products`** (Bearer Auth)
   - **Request Body:** All product fields above except `id`, `createdAt`, `updatedAt`. Validates `maxUnitPrice >= minUnitPrice`, `moq >= 1`, `leadTimeDays` 1–365, `specs.length <= 12`.
   - **Response (`201 Created`):** `{ "product": { /* SupplierProduct */ } }`

3. **`PATCH /api/v1/products/:id`** (Bearer Auth + Tenant Ownership Check)
   - **Request Body:** Same upsert schema as `POST`.
   - **Response (`200 OK`):** `{ "product": { /* SupplierProduct */ } }`

4. **`PATCH /api/v1/products/:id/status`** (Bearer Auth)
   - **Request Body:** `{ "status": "PUBLISHED" }`
   - **Response (`200 OK`):** `{ "product": { /* SupplierProduct */ } }`

5. **`DELETE /api/v1/products/:id`** (Bearer Auth)
   - **Response (`204 No Content` / `200 OK`):** Empty body.

---

### Module F — Buyer Requirements / RFQ Catalog (`/api/v1/requirements`)

**Enums:**
- `status`: `'DRAFT' | 'OPEN' | 'IN_REVIEW' | 'AWARDED' | 'CLOSED'` (default `'OPEN'`)
- `urgency`: `'STANDARD' | 'PRIORITY' | 'URGENT'`
- `incoterms`: `'FOB' | 'CIF' | 'EXW' | 'DDP' | 'DAP'`
- `category`: `'Chemical' | 'APIs' | 'Pharma'`

1. **`GET /api/v1/requirements`** (Bearer Auth — Tenant Scoped to user's `companyId`)
   - **Response (`200 OK`):**
     ```json
     {
       "data": [
         {
           "id": "req_01",
           "title": "Atorvastatin Calcium Trihydrate API (EP / USDMF)",
           "referenceCode": "RFQ-2026-014",
           "category": "APIs",
           "description": "Quarterly supply contract...",
           "requiredQty": 1200,
           "unit": "kg",
           "targetUnitPrice": 112,
           "currency": "USD",
           "neededBy": "2027-01-25",
           "deliveryCountry": "Germany",
           "incoterms": "CIF",
           "urgency": "PRIORITY",
           "requiredSpecs": [{ "key": "CAS Number", "value": "344423-98-9" }],
           "status": "OPEN",
           "createdAt": "2026-12-18T10:00:00.000Z",
           "updatedAt": "2026-12-18T10:00:00.000Z"
         }
       ]
     }
     ```

2. **`POST /api/v1/requirements`** (Bearer Auth) -> **Response (`201 Created`):** `{ "requirement": { /* BuyerRequirement */ } }`
3. **`PATCH /api/v1/requirements/:id`** (Bearer Auth) -> **Response (`200 OK`):** `{ "requirement": { /* BuyerRequirement */ } }`
4. **`PATCH /api/v1/requirements/:id/status`** (Bearer Auth) -> **Request:** `{ "status": "OPEN" }` -> **Response (`200 OK`):** `{ "requirement": { /* BuyerRequirement */ } }`
5. **`DELETE /api/v1/requirements/:id`** (Bearer Auth) -> **Response (`204 No Content`)**

---

### Module G — Smart Compatibility Matches (`/api/v1/matches`)

**Enums:**
- `direction`: `'FOR_BUYER' | 'FOR_SUPPLIER'`
- `status`: `'NEW' | 'VIEWED' | 'CONTACTED' | 'DISMISSED'`

1. **`GET /api/v1/matches`** (Bearer Auth)
   - **Behavior:** Returns computed compatibility matches between the authenticated company's products/requirements and counterparty requirements/products. Must include `counterpartyUserId` and `counterpartyCompanyId`.
   - **Response (`200 OK`):**
     ```json
     {
       "data": [
         {
           "id": "mtc_01",
           "direction": "FOR_BUYER",
           "status": "NEW",
           "overallScore": 96,
           "category": "APIs",
           "counterpartyUserId": "usr_rheinpharm_02",
           "counterpartyCompanyId": "cmp_rheinpharm_02",
           "counterpartyCompany": "RheinPharm Synthesis GmbH",
           "counterpartyLocation": "Basel / Lorrach, Germany",
           "counterpartyVerified": true,
           "requirementTitle": "Atorvastatin Calcium Trihydrate API (EP / USDMF)",
           "requirementRef": "RFQ-2026-014",
           "requiredQty": 1200,
           "unit": "kg",
           "targetUnitPrice": 112,
           "currency": "USD",
           "neededBy": "2027-01-25",
           "productTitle": "Micronized Atorvastatin Calcium Trihydrate API (CEP)",
           "productSku": "RP-ATV-344",
           "productMoq": 250,
           "productMinPrice": 98,
           "productMaxPrice": 114,
           "leadTimeDays": 14,
           "factors": [
             {
               "label": "Purity & Regulatory Fit",
               "weight": 45,
               "score": 98,
               "detail": "Exact CAS 344423-98-9, valid CEP & EU-GMP audit status"
             }
           ],
           "computedAt": "2026-12-18T10:00:00.000Z"
         }
       ]
     }
     ```

2. **`PATCH /api/v1/matches/:id/status`** (Bearer Auth)
   - **Request Body:** `{ "status": "CONTACTED" }`
   - **Response (`200 OK`):** `{ "match": { /* TradeMatch */ } }`

---

### Module H — Inquiries, Chat, Reply Gating, Deal Status & Contact Unlock (`/api/v1/inquiries`)

**Critical Business Rules Enforced Server-Side:**
1. **`status` (`'SENT' | 'REPLIED' | 'NEGOTIATING'`) is system-derived only** — never directly editable by client.
   - `SENT`: Waiting on counterparty reply (`messages` only has `YOU`, or outgoing initial connect).
   - `REPLIED`: Partner replied (or incoming initial inquiry).
   - `NEGOTIATING`: Active back-and-forth after partner responded.
2. **Reply Lock Rule:** Client cannot post to `/replies` until at least one `COUNTERPARTY` message exists (`hasCounterpartyReply === true`), AND incoming inquiries must not be in `ON_HOLD` or `DECLINED` decision state.
3. **Block Check:** Blocked inquiries (`isBlocked: true`) cannot receive new replies (`403 FORBIDDEN`).
4. **Irreversible Deal Outcome (`dealStatus`):** Defaults to `'ACTIVE'`. Transitioning to `'DEAL_CLOSED'` or `'DEAL_DECLINED'` is **permanent** — reject further changes (`409 CONFLICT` or `400 VALIDATION_ERROR`) and reject new replies.
5. **Contact Visibility Privacy (`unlock-contact`):** `counterpartyEmail` and `counterpartyPhone` MUST NOT be returned in `GET /inquiries` (or omit/mask) until `contactUnlocked === true`. Calling `POST /unlock-contact` validates/deducts 1 contact unlock credit from the organization subscription (idempotent if already unlocked), sets `contactUnlocked = true`, and reveals `counterpartyEmail` + `counterpartyPhone`.

**Endpoints:**

1. **`GET /api/v1/inquiries`** (Bearer Auth)
   - **Response (`200 OK`):** `{ "data": TradeInquiry[] }`
   - **`TradeInquiry` shape:**
     ```json
     {
       "id": "inq_02",
       "referenceCode": "INQ-2026-044",
       "subject": "Atorvastatin Calcium Trihydrate API (EP / USDMF)",
       "casNumber": "344423-98-9",
       "category": "APIs",
       "counterpartyUserId": "usr_rheinpharm_02",
       "counterpartyCompanyId": "cmp_rheinpharm_02",
       "counterpartyCompany": "RheinPharm Synthesis GmbH",
       "counterpartyContact": "Dr. Lukas Weber",
       "counterpartyLocation": "Basel / Lorrach, Germany",
       "counterpartyEmail": "lukas.weber@rheinpharm.de",
       "counterpartyPhone": "+49 7621 550912",
       "contactUnlocked": true,
       "counterpartyVerified": true,
       "sourceType": "SMART_MATCH",
       "sourceLeadId": "mtc_01",
       "quantityLabel": "1,200 kg",
       "incoterms": "CIF",
       "status": "REPLIED",
       "dealStatus": "ACTIVE",
       "responseDecision": "ACCEPTED",
       "hasUnreadReply": false,
       "isBlocked": false,
       "isReported": false,
       "reportReason": null,
       "connectedAt": "2026-12-18T10:00:00.000Z",
       "lastActivityAt": "2026-12-18T10:05:00.000Z",
       "messages": [
         {
           "id": "msg_01",
           "sender": "YOU",
           "senderId": "usr_demo_01",
           "senderName": "Aarav Mehta",
           "body": "Requested EP & USDMF LoA details...",
           "sentAt": "2026-12-18T10:00:00.000Z"
         },
         {
           "id": "msg_02",
           "sender": "COUNTERPARTY",
           "senderId": "usr_rheinpharm_02",
           "senderName": "Dr. Lukas Weber",
           "body": "Yes, CEP and latest stability batch COA attached.",
           "sentAt": "2026-12-18T10:05:00.000Z"
         }
       ]
     }
     ```
     *(When `contactUnlocked` is `false` / omitted, `counterpartyEmail` and `counterpartyPhone` must be omitted from the JSON response!)*

2. **`POST /api/v1/inquiries`** (Bearer Auth — called on Leads / Smart Match **Connect**)
   - **Request Body (`CreateInquiryPayloadSchema`):**
     ```json
     {
       "leadId": "lead-1",
       "sourceType": "LEAD_DIRECTORY",
       "subject": "Atorvastatin Calcium Trihydrate API (EP / USDMF)",
       "casNumber": "344423-98-9",
       "category": "APIs",
       "counterpartyUserId": "usr_tobias_keller_01",
       "counterpartyCompanyId": "cmp_basel_pharma_01",
       "counterpartyCompany": "Basel Pharma AG",
       "counterpartyContact": "Dr. Tobias Keller",
       "counterpartyLocation": "Basel / Lorrach, Germany",
       "counterpartyVerified": true,
       "quantityLabel": "1,200 kg",
       "incoterms": "CIF",
       "initialMessage": "Connected via Sofons Trade Leads..."
     }
     ```
     (`sourceType`: `'SMART_MATCH' | 'LEAD_DIRECTORY' | 'DIRECT_RFQ' | 'INCOMING_INQUIRY'`)
   - **Behavior:** Idempotent per `(orgId, leadId)` or creates new `SENT` + `ACTIVE` thread with initial `YOU` message; contacts stay locked (`contactUnlocked: false`).
   - **Response (`201 Created`):** `{ "data": { /* TradeInquiry */ } }`

3. **`POST /api/v1/inquiries/:id/replies`** -> **Request:** `{ "body": "Confirmed, please share proforma invoice." }` (2–2000 chars) -> **Response (`200 OK`):** `{ "data": { /* TradeInquiry */ } }`
4. **`PATCH /api/v1/inquiries/:id/read`** -> **Request:** None -> **Response (`200 OK`):** `{ "data": { /* TradeInquiry with hasUnreadReply: false */ } }`
5. **`PATCH /api/v1/inquiries/:id/deal-status`** -> **Request:** `{ "dealStatus": "DEAL_CLOSED" | "DEAL_DECLINED" | "ACTIVE" }` -> **Response (`200 OK`):** `{ "data": { /* TradeInquiry */ } }` (returns `409 CONFLICT` if already finalized).
6. **`PATCH /api/v1/inquiries/:id/decision`** -> **Request:** `{ "decision": "ACCEPTED" | "ON_HOLD" | "DECLINED" }` -> **Response (`200 OK`):** `{ "data": { /* TradeInquiry */ } }`
7. **`PATCH /api/v1/inquiries/:id/block`** -> **Request:** `{ "blocked": true | false }` -> **Response (`200 OK`):** `{ "data": { /* TradeInquiry */ } }`
8. **`POST /api/v1/inquiries/:id/report`** -> **Request:** `{ "reason": "SPAM" | "FAKE_DOCUMENTATION" | "ABUSIVE_BEHAVIOR" | "OTHER" }` -> **Response (`200 OK`):** `{ "data": { /* TradeInquiry with isReported: true */ } }`
9. **`POST /api/v1/inquiries/:id/unlock-contact`** -> **Request:** None -> **Response (`200 OK`):** `{ "data": { /* TradeInquiry with contactUnlocked: true, counterpartyEmail, counterpartyPhone */ } }`

---

### Module I — Viewed Companies & Dynamic Partner Company Profile (`/companies`, `/companies/:companyId`)

Currently computed dynamically on the frontend in `companyProfileService.ts` by aggregating `/api/v1/inquiries` + `/api/v1/matches` strictly by `counterpartyCompanyId` (`loadUnlockedCompanies()` & `loadDynamicCompanyProfile(companyId)`), plus generating client-side Excel (`.xlsx`) & A4 PDF (`.pdf`) exports.

**When moving aggregation server-side (optional/recommended V2 endpoints):**
- `GET /api/v1/companies/unlocked` -> `{ "data": DynamicCompanyProfile[] }` (returns deduplicated partner companies where caller unlocked contact in Inquiries)
- `GET /api/v1/companies/:companyId` -> `{ "data": DynamicCompanyProfile }`

**Mandatory Privacy Rules on `DynamicCompanyProfile`:**
- NEVER expose `totalInquiries`, `activeDealsCount`, `closedDealsCount`, `averageMatchScore`, `INQ-*` reference codes, or internal pricing.
- Only include `contactUserId`, `contactPerson`, `contactEmail`, `contactPhone` when `contactUnlocked === true` for the requesting organization.

---

### Module J — Partner Support Tickets (`/api/v1/support/tickets`)

**Enums:**
- `category`: `'SUBSCRIPTION_CREDITS' | 'ACCOUNT_VERIFICATION' | 'PARTNER_COMPLIANCE' | 'CATALOG_LEADS' | 'TECHNICAL_ISSUE'`
- `priority`: `'NORMAL' | 'HIGH' | 'URGENT'`
- `status`: `'OPEN' | 'IN_REVIEW' | 'RESOLVED'`

1. **`GET /api/v1/support/tickets`** (Bearer Auth — User/Org Scoped)
   - **Response (`200 OK`):** `{ "data": SupportTicket[] }`
2. **`POST /api/v1/support/tickets`** (Bearer Auth)
   - **Request Body:**
     ```json
     {
       "category": "PARTNER_COMPLIANCE",
       "priority": "HIGH",
       "subject": "Need CEP audit verification for EU shipment",
       "description": "Please confirm audit document status for partner cmp_rheinpharm_02.",
       "referenceCode": "RFQ-2026-014"
     }
     ```
     (`subject`: 5–140 chars, `description`: 15–2000 chars, `referenceCode`: optional <= 40)
   - **Response (`201 Created`):** `{ "data": { /* SupportTicket */ } }`
3. **`PATCH /api/v1/support/tickets/:id/resolve`** (Bearer Auth)
   - **Response (`200 OK`):** `{ "data": { /* SupportTicket with status: 'RESOLVED' */ } }`

---

### Module K — Public Leads Directory & Guest Activity Feed *(Currently Local Seed Data Ready for Backend Endpoints)*

1. **`GET /api/v1/leads`** *(currently hardcoded in `LeadsPage.tsx` `sampleLeads` + `LEAD_PARTNER_META`)*
   - Query params: `?q=...&kind=ALL|BUYER_NEED|SUPPLIER_OFFER&category=ALL|Chemical|APIs|Pharma`
   - Must return `id`, `kind`, `title`, `category`, `casNumber`, `gradeOrFiling`, `quantityLabel`, `location`, `incoterms`, `timeline`, `verified`, `summary`, `highlights[]`, plus canonical partner metadata `{ partnerUserId, partnerCompanyId, partnerCompany, partnerContact }` and `alreadyConnected` boolean for authenticated callers so connecting persists server-side instead of relying solely on `localStorage` (`sofons_connected_leads_v1`).
   - **Own-Listing Exclusion Rule:** When an authenticated Bearer token is provided, the server MUST exclude supplier products and buyer requirements belonging to the viewer's own `companyId` from both `GET /api/v1/leads` and `GET /api/v1/matches` (`counterpartyCompanyId !== viewerCompanyId`).
2. **`GET /api/v1/activity-feed`** *(currently static in `GuestActivityToast.tsx`)*
   - Public anonymized ticker events (`{ id, kind: 'DEAL_CLOSED' | 'BUYER_LEAD' | 'SUPPLIER_LEAD', badge, title, detail, timeAgo, targetRoute }`) without leaking company/user PII.

---

### Module K2 — Saved Favorites (`/api/v1/favorites`)

1. **`GET /api/v1/favorites`** (Bearer Auth)
   - Returns `{ "data": FavoriteLeadItem[] }` ordered newest first, enriched dynamically with live `alreadyConnected` status against existing company inquiries.
2. **`POST /api/v1/favorites`** (Bearer Auth)
   - Body: `{ sourceType: 'LEAD_DIRECTORY' | 'SMART_MATCH', itemId, itemKind, title, category: 'Chemical' | 'APIs' | 'Pharma', casNumber?, gradeOrFiling?, quantityLabel?, location?, incoterms?, timeline?, verified, summary?, highlights?, partnerUserId, partnerCompanyId, partnerCompany, partnerContact, matchScore? }`
   - Rejects favoriting the caller's own `companyId` (`400 Bad Request`).
   - Idempotent per `(companyId, sourceType, itemId)`: returns `{ "data": FavoriteLeadItem }` (`201 Created` on insert, `200 OK` if already saved).
3. **`DELETE /api/v1/favorites/:id`** (Bearer Auth)
   - Removes a saved favorite scoped to `companyId`, accepting either canonical `fav_...` record ID or raw `itemId` (`prod_...`, `req_...`, `match_...`); returns `204 No Content` (`404` if not found).

---

### Module K3 — Account Verification Hold & Metered Subscriptions (`/api/v1/subscription`)

1. **Account Hold Until Verification:**
   - `POST /api/v1/auth/signup` creates the company in `PENDING_VERIFICATION` state (`verified: false`, `subscriptionTier: 'PENDING'`, all quotas `0`) and returns `201` with `{ pendingVerification: true, accountStatus: 'PENDING_VERIFICATION', message, user }` (no active JWT/refresh session issued).
   - `POST /api/v1/auth/login` rejects unverified accounts with `403 ACCOUNT_PENDING_VERIFICATION`. When an admin verifies the company (`verified = true` via future admin portal or `/admin/subscriptions/:companyId`), the **Free Tier** automatically activates (`10` Buyer Leads, `1` Supplier Lead, `1` Company Contact, `0` Company Views).
2. **`GET /api/v1/subscription` & `GET /api/v1/subscription/plans`**
   - Returns live `SubscriptionSummary` (`accountStatus`, `tier`, `planName`, `{ limit, remaining, used }` per meter) and available upgrade tiers (`FREE`, `STARTER`, `GROWTH`, `ENTERPRISE`).
3. **`POST /api/v1/subscription/upgrade`** (Bearer Auth)
   - Body: `{ "tier": "STARTER" | "GROWTH" | "ENTERPRISE" }` — Top-ups buyer lead, supplier lead, company contact, and company view allowances on the company record.
4. **`PATCH /api/v1/admin/subscriptions/:companyId`** (Admin Auth)
   - Verifies company accounts and/or assigns explicit tier & quota overrides for external Admin Portal workflows.
5. **Atomic Quota Deduction Rules (`403 QUOTA_EXCEEDED` + `quotaType`):**
   - `POST /api/v1/requirements` deducts `1` from `buyer_lead_remaining` (`quotaType: 'BUYER_LEAD'`).
   - `POST /api/v1/products` deducts `1` from `supplier_lead_remaining` (`quotaType: 'SUPPLIER_LEAD'`).
   - `POST /api/v1/inquiries` (new company contact) deducts `1` from `company_contact_remaining` (`quotaType: 'COMPANY_CONTACT'`).
   - `POST /api/v1/inquiries/:id/unlock-contact` (new company view) deducts `1` from `subscription_unlock_credits` (`quotaType: 'COMPANY_VIEW'`).

---

### Module L — Client-Only Features (No Backend Endpoints Needed)
- **Theme Mode Preference (`lg-theme-mode`):** `light | dark | system` stored locally (`ThemeProvider.tsx`, `ThemeToggle.tsx`).
- **Excel (`.xlsx`) & PDF (`.pdf`) Company Dossier Exports:** Generated cleanly in-browser (`shared/utils/companyExport.ts`) from `DynamicCompanyProfile`.
- **Guest 15s Explore Prompt State:** Session flag (`sofons_guest_signup_prompt_dismissed`) in `sessionStorage`.
- **Static Legal & Marketing Sections:** Terms & Conditions (`/terms`), Privacy Policy (`/privacy`), Testimonials, and Welcome showcase banners.

---

## 5. Recommended Core PostgreSQL Entities (`backend/src/db/schema.ts`)

1. `companies` (`id` `cmp_...`, `name`, `legal_entity_type`, `trade_role`, `city`, `country`, `year_established`, `website`, `gst_vat_number`, `cin_registration_no`, `iec_code`, `duns_number`, `drug_license_no`, `cdsco_reach_number`, `plant_address`, `business_segments` `text[]`, `certifications` `text[]`, `pharmacopeia_grades` `text[]`, `incoterms` `text[]`, `annual_capacity`, `cleanroom_standard`, `packaging_cold_chain`, `primary_cas_numbers`, `verified`, `subscription_unlock_credits`, timestamps)
2. `users` (`id` `usr_...`, `company_id` FK -> `companies.id`, `full_name`, `email` unique, `password_hash`, `phone`, `bio`, `email_verified`, timestamps)
3. `refresh_sessions` & `password_reset_tokens`
4. `company_documents` (`id`, `company_id` FK, `uploaded_by_user_id` FK, `doc_type`, `file_name`, `mime_type`, `size_bytes`, `certificate_number`, `expiry_date`, `storage_url`, `uploaded_at`)
5. `supplier_products` (`id`, `company_id` FK, `title`, `sku`, `category`, `description`, `moq`, `unit`, `min_unit_price`, `max_unit_price`, `currency`, `lead_time_days`, `origin_country`, `hs_code`, `specs` JSONB, `status`, timestamps)
6. `buyer_requirements` (`id`, `company_id` FK, `title`, `reference_code`, `category`, `description`, `required_qty`, `unit`, `target_unit_price`, `currency`, `needed_by`, `delivery_country`, `incoterms`, `urgency`, `required_specs` JSONB, `status`, timestamps)
7. `trade_matches` (`id`, `owner_company_id` FK, `counterparty_company_id` FK, `counterparty_user_id` FK, `direction`, `status`, `overall_score`, `category`, `factors` JSONB, refs, timestamps)
8. `inquiries` & `inquiry_messages` (`inquiries` keyed with `owner_company_id`, `counterparty_company_id`, `counterparty_user_id`, `source_type`, `source_lead_id`, `status`, `deal_status`, `response_decision`, `contact_unlocked`, `is_blocked`, `is_reported`, `report_reason`, `has_unread_reply`; `inquiry_messages` with `sender`, `sender_id`, `sender_name`, `body`, `sent_at`)
9. `contact_unlocks` (idempotency & subscription billing audit log keyed by `(viewer_company_id, inquiry_id, target_company_id)`)
10. `support_tickets` (`id`, `ticket_number`, `company_id` FK, `user_id` FK, `category`, `priority`, `status`, `subject`, `description`, `reference_code`, `latest_response`, timestamps)
11. `public_contact_submissions` (from `POST /api/v1/contact`)
12. `favorite_leads` (`id` `fav_...`, `company_id` FK, `user_id` FK, `source_type`, `item_id`, `item_kind`, `title`, `category`, partner metadata snapshots, unique index `(company_id, source_type, item_id)`, `created_at`)

---

## 6. Specification Changelog
- **v1.0 (2026-12-19 — Full Frontend API Baseline):** Audited all `frontend/` contracts, HTTP clients, mock adapters, and UI flows; documented every endpoint, request/response payload, validation rule, canonical `id`/`companyId` rule, strict 3-category rule (`Chemical`, `APIs`, `Pharma`), privacy gates, and PostgreSQL schema entities for backend development.
- **v1.1 (2026-12-19 — 5-Version Delivery Roadmap):** Consolidated all backend modules, endpoints, and schema migrations into **5 progressive versions (V1 – V5)** matching `docs/ARCHITECTURE.md`.
- **v1.2 (2026-12-19 — V1 Backend Implemented):** Implemented and verified all V1 routes (`/health`, `/ready`, `/auth/*`, `/profile/*`, `/contact`) with Drizzle PostgreSQL migrations in `backend/`.
- **v1.3 (2026-12-19 — V2 Backend Implemented):** Implemented and verified all V2 routes (`/products/*`, `/requirements/*`, `/leads`, `/activity-feed`) with `supplier_products` and `buyer_requirements` PostgreSQL tables, tenant isolation, and strict 3-category validation.
- **v1.4 (2026-12-19 — V3 Backend Implemented):** Implemented and verified all V3 routes (`/matches/*`, `/inquiries/*` excluding V4 contact unlock) with `trade_matches`, `inquiries`, and `inquiry_messages` PostgreSQL tables, weighted compatibility scoring, reply-lock gating, triage decisions, moderation, and irreversible deal status enforcement.
- **v1.5 (2026-12-19 — V4 Backend Implemented):** Implemented and verified all V4 routes (`POST /inquiries/:id/unlock-contact` with idempotent credit deduction, `GET /companies/unlocked`, `GET /companies/:companyId`, `POST/DELETE /profile/documents`, and `/support/tickets/*`) with `contact_unlocks` and `support_tickets` PostgreSQL tables.
- **v1.6 (2026-12-19 — V5 Backend Implemented):** Implemented and verified all V5 routes (`GET /events` SSE stream, `/notifications/*`, `/kyc/status`, `/kyc/submit`, Admin RBAC `/admin/kyc/*`, and `/audit-logs`) with `notifications`, `audit_logs`, document compliance review fields, and user `ADMIN | MEMBER` RBAC.
- **v1.7 (2026-12-19 — 10-Minute `/events` Polling):** Updated `GET /api/v1/events` to support `Accept: application/json` returning `{ data, unreadCount, serverTime, pollIntervalMs: 600000 }` (`EVENTS_POLL_INTERVAL_MS = 10 * 60 * 1000`) alongside `text/event-stream` SSE; updated frontend `NotificationsBell.tsx` + `eventsGateway` to poll `/events` every **10 minutes**.
- **v1.8 (2026-12-25 — Pre-Unlock Inquiry Identity Masking):** Updated `/api/v1/inquiries` mapping so `counterpartyCompany`, `counterpartyContact`, city location, and counterparty `senderName` are masked with stars (`*`) while `contactUnlocked === false` and revealed only after `POST /api/v1/inquiries/:id/unlock-contact`.
- **v1.9 (2026-12-25 — Saved Favorites & Own-Listing Exclusion):** Added `/api/v1/favorites` (`GET`, `POST`, `DELETE`) backed by `favorite_leads` PostgreSQL table (`0006_huge_zarek.sql`) with idempotent saving, `alreadyConnected` hydration, and rejection of own-company favorites; added mandatory own-listing exclusion (`companyId !== viewerCompanyId`) across both `GET /api/v1/leads` and `GET /api/v1/matches`.
- **v1.10 (2026-12-25 — Account Verification Hold & Subscription Quotas):** Added pre-verification account hold on `POST /api/v1/auth/signup` & `POST /api/v1/auth/login` (`403 ACCOUNT_PENDING_VERIFICATION`), Free Tier defaults upon verification (`10` Buyer Leads, `1` Supplier Lead, `1` Company Contact, `0` Company Views) via migration `0007_windy_kylun.sql`, `/api/v1/subscription*` + `/api/v1/admin/subscriptions/:companyId`, and atomic `403 QUOTA_EXCEEDED` enforcement across requirements, products, company contacts, and company contact/profile views.
- **v1.11 (2026-12-25 — Standalone Admin Portal & Admin Operations API):** Exposed `role` (`MEMBER | ADMIN`) on `UserProfile` and added `/api/v1/admin/overview`, `/accounts*`, `/listings*`, `/moderation/reports*`, `/support/tickets*`, and `/audit-logs` endpoints consumed by the standalone React Admin Console (`admin/`, port `3000`).
- **v1.12 (2026-12-25 — Admin Support Tickets Enrichment, Creation & Public Contact Requests):** Enriched `GET /api/v1/admin/support/tickets` with `userName` (displaying `Admin` for admin-created tickets), `userPhone`, `createdByAdmin`, and `priority`/`category`/`q` filtering; added `POST /api/v1/admin/support/tickets` (`0008_eager_arachne.sql`), `GET /api/v1/admin/support/contacts`, `publicContactsCount` on `/admin/overview`, and admin self-hold/self-suspension protection.
- **v1.13 (2026-12-25 — Single-Admin Creation Limit & Admin Password Change):** Added `GET /api/v1/admin/exists` and `POST /api/v1/admin/create` enforcing a strict **maximum 1 admin account** limit (`409 CONFLICT` if an admin already exists), and added `POST /api/v1/admin/change-password` (`requireAdmin`) for administrator password updates.
