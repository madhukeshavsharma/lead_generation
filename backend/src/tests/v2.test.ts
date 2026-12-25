import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { eq } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../app.js';
import type { AuthSessionResponse, SignupPendingResponse } from '../contracts/auth.js';
import type { BuyerRequirement } from '../contracts/buyerCatalog.js';
import type { SupplierProduct } from '../contracts/catalog.js';
import type { ProblemDetails } from '../contracts/common.js';
import type { ActivityFeedEvent, TradeLeadItem } from '../contracts/leads.js';
import { closeDatabase, getDb } from '../db/index.js';
import { companies } from '../db/schema.js';
import { resetRateLimiters } from '../shared/rateLimit.js';

let app: FastifyInstance;
const suffix = Date.now();
const EMAIL_A = `v2_supplier_${suffix}@sofons.tech`;
const EMAIL_B = `v2_buyer_${suffix}@sofons.tech`;

let tokenA = '';
let companyIdA = '';
let tokenB = '';
let companyIdB = '';

before(async () => {
  resetRateLimiters();
  app = await buildApp();

  const signupA = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/signup',
    payload: {
      fullName: 'Meera Shah',
      email: EMAIL_A,
      companyName: 'Gujarat Solvents Pvt Ltd',
      password: 'Password123',
    },
  });
  assert.equal(signupA.statusCode, 201);
  companyIdA = signupA.json<SignupPendingResponse>().user.companyId;

  const signupB = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/signup',
    payload: {
      fullName: 'Dr. Tobias Keller',
      email: EMAIL_B,
      companyName: 'Basel Pharma AG',
      password: 'Password123',
    },
  });
  assert.equal(signupB.statusCode, 201);
  companyIdB = signupB.json<SignupPendingResponse>().user.companyId;

  const db = getDb()!;
  for (const cid of [companyIdA, companyIdB]) {
    await db
      .update(companies)
      .set({
        verified: true,
        accountStatus: 'ACTIVE',
        subscriptionTier: 'STARTER',
        buyerLeadLimit: 25,
        buyerLeadRemaining: 25,
        supplierLeadLimit: 10,
        supplierLeadRemaining: 10,
      })
      .where(eq(companies.id, cid));
  }

  const loginA = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/login',
    payload: { email: EMAIL_A, password: 'Password123' },
  });
  tokenA = loginA.json<AuthSessionResponse>().accessToken;

  const loginB = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/login',
    payload: { email: EMAIL_B, password: 'Password123' },
  });
  tokenB = loginB.json<AuthSessionResponse>().accessToken;
});

after(async () => {
  const db = getDb();
  if (db) {
    if (companyIdA) await db.delete(companies).where(eq(companies.id, companyIdA));
    if (companyIdB) await db.delete(companies).where(eq(companies.id, companyIdB));
  }
  await app.close();
  await closeDatabase();
});

test('V2 Supplier Products & Buyer Requirements enforce validation, tenant ownership & CRUD', async () => {
  // 1. Auth guards
  const unauthProd = await app.inject({ method: 'GET', url: '/api/v1/products' });
  assert.equal(unauthProd.statusCode, 401);

  const unauthReq = await app.inject({ method: 'GET', url: '/api/v1/requirements' });
  assert.equal(unauthReq.statusCode, 401);

  // 2. Reject invalid category ('Agrochemicals') & invalid price range
  const badCatProd = await app.inject({
    method: 'POST',
    url: '/api/v1/products',
    headers: { authorization: `Bearer ${tokenA}` },
    payload: {
      title: 'Invalid Category Product',
      sku: `BAD-${suffix}`,
      category: 'Agrochemicals',
      description: 'Valid length description here for product check.',
      moq: 100,
      unit: 'kg',
      minUnitPrice: 20,
      maxUnitPrice: 10,
      currency: 'USD',
      leadTimeDays: 10,
      originCountry: 'India',
    },
  });
  assert.equal(badCatProd.statusCode, 400);
  assert.equal(badCatProd.json<ProblemDetails>().code, 'VALIDATION_ERROR');

  // 3. Tenant A creates a DRAFT product + publishes it
  const createProdRes = await app.inject({
    method: 'POST',
    url: '/api/v1/products',
    headers: { authorization: `Bearer ${tokenA}` },
    payload: {
      title: 'HPLC-Grade Acetonitrile (99.9% Ultra-Low UV)',
      sku: `SOL-ACN-${suffix}`,
      category: 'Chemical',
      description: 'Analytical gradient HPLC solvent packaged in 200L UN-approved steel drums.',
      moq: 2000,
      unit: 'liters',
      minUnitPrice: 215,
      maxUnitPrice: 265,
      currency: 'INR',
      leadTimeDays: 7,
      originCountry: 'India',
      hsCode: '2926.90',
      specs: [
        { key: 'CAS Number', value: '75-05-8' },
        { key: 'Purity', value: '99.9%' },
      ],
      status: 'DRAFT',
    },
  });
  assert.equal(createProdRes.statusCode, 201);
  const prod = createProdRes.json<{ product: SupplierProduct }>().product;
  assert.match(prod.id, /^prd_/);
  assert.equal(prod.status, 'DRAFT');

  // Duplicate SKU -> 409 CONFLICT
  const dupSkuRes = await app.inject({
    method: 'POST',
    url: '/api/v1/products',
    headers: { authorization: `Bearer ${tokenA}` },
    payload: {
      title: 'Duplicate Acetonitrile',
      sku: `SOL-ACN-${suffix}`,
      category: 'Chemical',
      description: 'Duplicate SKU check for unique constraint mapping.',
      moq: 500,
      unit: 'liters',
      minUnitPrice: 200,
      maxUnitPrice: 240,
      currency: 'INR',
      leadTimeDays: 5,
      originCountry: 'India',
    },
  });
  assert.equal(dupSkuRes.statusCode, 409);

  // Tenant B cannot modify Tenant A product -> 403 FORBIDDEN
  const forbiddenProdPatch = await app.inject({
    method: 'PATCH',
    url: `/api/v1/products/${prod.id}/status`,
    headers: { authorization: `Bearer ${tokenB}` },
    payload: { status: 'PUBLISHED' },
  });
  assert.equal(forbiddenProdPatch.statusCode, 403);

  // Tenant A updates status to PUBLISHED
  const publishProdRes = await app.inject({
    method: 'PATCH',
    url: `/api/v1/products/${prod.id}/status`,
    headers: { authorization: `Bearer ${tokenA}` },
    payload: { status: 'PUBLISHED' },
  });
  assert.equal(publishProdRes.statusCode, 200);
  assert.equal(publishProdRes.json<{ product: SupplierProduct }>().product.status, 'PUBLISHED');

  // 4. Tenant B creates an OPEN Buyer Requirement & an unlisted DRAFT Requirement
  const createReqRes = await app.inject({
    method: 'POST',
    url: '/api/v1/requirements',
    headers: { authorization: `Bearer ${tokenB}` },
    payload: {
      title: 'Atorvastatin Calcium Trihydrate API (EP / USDMF)',
      referenceCode: `RFQ-ATV-${suffix}`,
      category: 'APIs',
      description: 'Quarterly contract for micronized Atorvastatin Calcium Trihydrate API with CEP.',
      requiredQty: 1200,
      unit: 'kg',
      targetUnitPrice: 112,
      currency: 'USD',
      neededBy: '2027-01-25',
      deliveryCountry: 'Germany',
      incoterms: 'CIF',
      urgency: 'PRIORITY',
      requiredSpecs: [{ key: 'CAS Number', value: '344423-98-9' }],
      status: 'OPEN',
    },
  });
  assert.equal(createReqRes.statusCode, 201);
  const reqItem = createReqRes.json<{ requirement: BuyerRequirement }>().requirement;
  assert.match(reqItem.id, /^req_/);

  const createDraftReqRes = await app.inject({
    method: 'POST',
    url: '/api/v1/requirements',
    headers: { authorization: `Bearer ${tokenB}` },
    payload: {
      title: 'Private Draft Excipient RFQ',
      referenceCode: `RFQ-DRF-${suffix}`,
      category: 'Pharma',
      description: 'Internal draft requirement not yet published to public leads.',
      requiredQty: 500,
      unit: 'kg',
      targetUnitPrice: 45,
      currency: 'USD',
      neededBy: '2027-03-01',
      deliveryCountry: 'Germany',
      incoterms: 'FOB',
      urgency: 'STANDARD',
      requiredSpecs: [],
      status: 'DRAFT',
    },
  });
  assert.equal(createDraftReqRes.statusCode, 201);
  const draftReq = createDraftReqRes.json<{ requirement: BuyerRequirement }>().requirement;

  // Duplicate RFQ referenceCode -> 409 CONFLICT
  const dupRefRes = await app.inject({
    method: 'POST',
    url: '/api/v1/requirements',
    headers: { authorization: `Bearer ${tokenB}` },
    payload: {
      title: 'Duplicate RFQ Code',
      referenceCode: `RFQ-ATV-${suffix}`,
      category: 'APIs',
      description: 'Should conflict on duplicate company RFQ reference code.',
      requiredQty: 100,
      unit: 'kg',
      targetUnitPrice: 90,
      currency: 'USD',
      neededBy: '2027-02-01',
      deliveryCountry: 'Germany',
      incoterms: 'CIF',
      urgency: 'STANDARD',
      requiredSpecs: [],
      status: 'OPEN',
    },
  });
  assert.equal(dupRefRes.statusCode, 409);

  // Tenant A cannot delete Tenant B's RFQ -> 403 FORBIDDEN
  const forbiddenReqDel = await app.inject({
    method: 'DELETE',
    url: `/api/v1/requirements/${reqItem.id}`,
    headers: { authorization: `Bearer ${tokenA}` },
  });
  assert.equal(forbiddenReqDel.statusCode, 403);

  // 5. Public Leads Directory & Activity Feed reflect only PUBLISHED/OPEN records with canonical IDs
  const allLeadsRes = await app.inject({ method: 'GET', url: '/api/v1/leads' });
  assert.equal(allLeadsRes.statusCode, 200);
  const allLeads = allLeadsRes.json<{ data: TradeLeadItem[] }>().data;
  assert.ok(allLeads.some((l) => l.id === prod.id && l.partnerCompanyId === companyIdA));
  assert.ok(allLeads.some((l) => l.id === reqItem.id && l.partnerCompanyId === companyIdB));
  assert.equal(
    allLeads.some((l) => l.id === draftReq.id),
    false,
    'DRAFT buyer requirement must not appear in public /leads',
  );

  // Filter /leads by category=APIs & query CAS
  const apiLeadsRes = await app.inject({
    method: 'GET',
    url: '/api/v1/leads?category=APIs&q=344423-98-9',
  });
  assert.equal(apiLeadsRes.statusCode, 200);
  const apiLeads = apiLeadsRes.json<{ data: TradeLeadItem[] }>().data;
  assert.ok(apiLeads.some((l) => l.id === reqItem.id));
  assert.equal(apiLeads.some((l) => l.id === prod.id), false);

  // Activity feed returns anonymized events
  const feedRes = await app.inject({ method: 'GET', url: '/api/v1/activity-feed' });
  assert.equal(feedRes.statusCode, 200);
  const events = feedRes.json<{ data: ActivityFeedEvent[] }>().data;
  assert.ok(events.some((e) => e.id === `act_prd_${prod.id}` && e.kind === 'SUPPLIER_LEAD'));
  assert.ok(events.some((e) => e.id === `act_req_${reqItem.id}` && e.kind === 'BUYER_LEAD'));

  // 6. Update & Delete cleanup + 404 verification
  const patchProdRes = await app.inject({
    method: 'PATCH',
    url: `/api/v1/products/${prod.id}`,
    headers: { authorization: `Bearer ${tokenA}` },
    payload: {
      title: 'HPLC-Grade Acetonitrile (99.95% LC-MS)',
      sku: `SOL-ACN-${suffix}`,
      category: 'Chemical',
      description: 'Updated LC-MS grade acetonitrile specification.',
      moq: 2500,
      unit: 'liters',
      minUnitPrice: 225,
      maxUnitPrice: 270,
      currency: 'INR',
      leadTimeDays: 6,
      originCountry: 'India',
      specs: [{ key: 'CAS Number', value: '75-05-8' }],
      status: 'PUBLISHED',
    },
  });
  assert.equal(patchProdRes.statusCode, 200);
  assert.equal(patchProdRes.json<{ product: SupplierProduct }>().product.moq, 2500);

  const delProdRes = await app.inject({
    method: 'DELETE',
    url: `/api/v1/products/${prod.id}`,
    headers: { authorization: `Bearer ${tokenA}` },
  });
  assert.equal(delProdRes.statusCode, 204);

  const delMissingProd = await app.inject({
    method: 'DELETE',
    url: `/api/v1/products/${prod.id}`,
    headers: { authorization: `Bearer ${tokenA}` },
  });
  assert.equal(delMissingProd.statusCode, 404);
});
