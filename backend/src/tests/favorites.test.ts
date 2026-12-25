import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { eq } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../app.js';
import type { AuthSessionResponse, SignupPendingResponse } from '../contracts/auth.js';
import type { ProblemDetails } from '../contracts/common.js';
import type { FavoriteLeadItem } from '../contracts/favorites.js';
import type { TradeLeadItem } from '../contracts/leads.js';
import type { TradeMatch } from '../contracts/matches.js';
import { closeDatabase, getDb } from '../db/index.js';
import { companies } from '../db/schema.js';
import { resetRateLimiters } from '../shared/rateLimit.js';

let app: FastifyInstance;
const suffix = Date.now();

let userAToken = '';
let userACompanyId = '';
let userBToken = '';
let userBCompanyId = '';

before(async () => {
  resetRateLimiters();
  app = await buildApp();

  const resA = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/signup',
    payload: {
      fullName: 'Asha Supplier',
      email: `fav_a_${suffix}@sofons.tech`,
      companyName: `AlphaPharma ${suffix}`,
      password: 'Password123',
    },
  });
  assert.equal(resA.statusCode, 201);
  userACompanyId = resA.json<SignupPendingResponse>().user.companyId;

  const resB = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/signup',
    payload: {
      fullName: 'Vikram Buyer',
      email: `fav_b_${suffix}@sofons.tech`,
      companyName: `BetaChem ${suffix}`,
      password: 'Password123',
    },
  });
  assert.equal(resB.statusCode, 201);
  userBCompanyId = resB.json<SignupPendingResponse>().user.companyId;

  const db = getDb()!;
  for (const cid of [userACompanyId, userBCompanyId]) {
    await db
      .update(companies)
      .set({
        verified: true,
        accountStatus: 'ACTIVE',
        subscriptionTier: 'FREE',
        buyerLeadLimit: 10,
        buyerLeadRemaining: 10,
        supplierLeadLimit: 5,
        supplierLeadRemaining: 5,
        companyContactLimit: 5,
        companyContactRemaining: 5,
      })
      .where(eq(companies.id, cid));
  }

  const loginA = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/login',
    payload: { email: `fav_a_${suffix}@sofons.tech`, password: 'Password123' },
  });
  userAToken = loginA.json<AuthSessionResponse>().accessToken;

  const loginB = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/login',
    payload: { email: `fav_b_${suffix}@sofons.tech`, password: 'Password123' },
  });
  userBToken = loginB.json<AuthSessionResponse>().accessToken;
});

after(async () => {
  const db = getDb();
  if (db) {
    if (userACompanyId) await db.delete(companies).where(eq(companies.id, userACompanyId));
    if (userBCompanyId) await db.delete(companies).where(eq(companies.id, userBCompanyId));
  }
  await app.close();
  await closeDatabase();
});

test('Own buyer/supplier listings are hidden from Leads & Smart Matches and Favorites CRUD works', async () => {
  // Company A publishes 1 Supplier Product and 1 Buyer Requirement (same CAS)
  const prodResA = await app.inject({
    method: 'POST',
    url: '/api/v1/products',
    headers: { authorization: `Bearer ${userAToken}` },
    payload: {
      title: `Metformin API ${suffix}`,
      sku: `SKU-FAV-A-${suffix}`,
      category: 'APIs',
      description: 'WHO-GMP Metformin API batch ready for dispatch.',
      moq: 250,
      unit: 'kg',
      minUnitPrice: 6.5,
      maxUnitPrice: 8,
      currency: 'USD',
      leadTimeDays: 10,
      originCountry: 'India',
      specs: [{ key: 'CAS Number', value: '1115-70-4' }],
      status: 'PUBLISHED',
    },
  });
  assert.equal(prodResA.statusCode, 201);

  const reqResA = await app.inject({
    method: 'POST',
    url: '/api/v1/requirements',
    headers: { authorization: `Bearer ${userAToken}` },
    payload: {
      title: `Metformin Need ${suffix}`,
      referenceCode: `RFQ-FAV-A-${suffix}`,
      category: 'APIs',
      description: 'Quarterly Metformin API requirement.',
      requiredQty: 500,
      unit: 'kg',
      targetUnitPrice: 7.5,
      currency: 'USD',
      neededBy: '2027-02-01',
      deliveryCountry: 'India',
      incoterms: 'CIF',
      urgency: 'PRIORITY',
      requiredSpecs: [{ key: 'CAS Number', value: '1115-70-4' }],
      status: 'OPEN',
    },
  });
  assert.equal(reqResA.statusCode, 201);

  // Company B creates an OPEN Buyer Requirement matching Company A's Product
  const reqResB = await app.inject({
    method: 'POST',
    url: '/api/v1/requirements',
    headers: { authorization: `Bearer ${userBToken}` },
    payload: {
      title: `BetaChem Metformin RFQ ${suffix}`,
      referenceCode: `RFQ-FAV-B-${suffix}`,
      category: 'APIs',
      description: 'Seeking WHO-GMP Metformin HCl API.',
      requiredQty: 500,
      unit: 'kg',
      targetUnitPrice: 7.8,
      currency: 'USD',
      neededBy: '2027-02-15',
      deliveryCountry: 'Germany',
      incoterms: 'CIF',
      urgency: 'PRIORITY',
      requiredSpecs: [{ key: 'CAS Number', value: '1115-70-4' }],
      status: 'OPEN',
    },
  });
  assert.equal(reqResB.statusCode, 201);

  // Company A queries /leads -> MUST NOT see Company A's own product or RFQ, MUST see Company B's RFQ
  const leadsResA = await app.inject({
    method: 'GET',
    url: '/api/v1/leads?kind=ALL&category=ALL&q=',
    headers: { authorization: `Bearer ${userAToken}` },
  });
  assert.equal(leadsResA.statusCode, 200);
  const leadsA = leadsResA.json<{ data: TradeLeadItem[] }>().data;
  assert.equal(
    leadsA.some((l) => l.partnerCompanyId === userACompanyId),
    false,
    'Own listings must not appear in Leads',
  );
  const targetLead = leadsA.find((l) => l.partnerCompanyId === userBCompanyId);
  assert.ok(targetLead, 'Expected Company B lead to appear for Company A');

  // Company A queries /matches -> MUST NOT match own company
  const matchesResA = await app.inject({
    method: 'GET',
    url: '/api/v1/matches',
    headers: { authorization: `Bearer ${userAToken}` },
  });
  assert.equal(matchesResA.statusCode, 200);
  const matchesA = matchesResA.json<{ data: TradeMatch[] }>().data;
  assert.equal(
    matchesA.some((m) => m.counterpartyCompanyId === userACompanyId),
    false,
    'Own company must never appear in Smart Matches',
  );
  const targetMatch = matchesA.find((m) => m.counterpartyCompanyId === userBCompanyId);
  assert.ok(targetMatch, 'Expected match with Company B');

  // Company A favorites the Lead and the Smart Match
  const addLeadFav = await app.inject({
    method: 'POST',
    url: '/api/v1/favorites',
    headers: { authorization: `Bearer ${userAToken}` },
    payload: {
      sourceType: 'LEAD_DIRECTORY',
      itemId: targetLead.id,
      itemKind: targetLead.kind,
      title: targetLead.title,
      category: targetLead.category,
      casNumber: targetLead.casNumber,
      gradeOrFiling: targetLead.gradeOrFiling,
      quantityLabel: targetLead.quantityLabel,
      location: targetLead.location,
      incoterms: targetLead.incoterms,
      timeline: targetLead.timeline,
      verified: targetLead.verified,
      summary: targetLead.summary,
      highlights: targetLead.highlights,
      partnerUserId: targetLead.partnerUserId,
      partnerCompanyId: targetLead.partnerCompanyId,
      partnerCompany: targetLead.partnerCompany,
      partnerContact: targetLead.partnerContact,
    },
  });
  assert.equal(addLeadFav.statusCode, 201);
  const fav1 = addLeadFav.json<{ data: FavoriteLeadItem }>().data;

  // Duplicate favorite returns 200 idempotently
  const dupLeadFav = await app.inject({
    method: 'POST',
    url: '/api/v1/favorites',
    headers: { authorization: `Bearer ${userAToken}` },
    payload: {
      sourceType: 'LEAD_DIRECTORY',
      itemId: targetLead.id,
      itemKind: targetLead.kind,
      title: targetLead.title,
      category: targetLead.category,
      verified: targetLead.verified,
      partnerUserId: targetLead.partnerUserId,
      partnerCompanyId: targetLead.partnerCompanyId,
      partnerCompany: targetLead.partnerCompany,
      partnerContact: targetLead.partnerContact,
    },
  });
  assert.equal(dupLeadFav.statusCode, 200);

  const addMatchFav = await app.inject({
    method: 'POST',
    url: '/api/v1/favorites',
    headers: { authorization: `Bearer ${userAToken}` },
    payload: {
      sourceType: 'SMART_MATCH',
      itemId: targetMatch.id,
      itemKind: targetMatch.direction,
      title: targetMatch.requirementTitle,
      category: targetMatch.category,
      casNumber: '1115-70-4',
      gradeOrFiling: targetMatch.productSku,
      quantityLabel: `${targetMatch.requiredQty} ${targetMatch.unit}`,
      location: targetMatch.counterpartyLocation,
      incoterms: 'CIF',
      timeline: `By ${targetMatch.neededBy}`,
      verified: targetMatch.counterpartyVerified,
      summary: `Smart Match ${targetMatch.overallScore}% fit`,
      highlights: targetMatch.factors.map((f) => f.detail),
      partnerUserId: targetMatch.counterpartyUserId,
      partnerCompanyId: targetMatch.counterpartyCompanyId,
      partnerCompany: targetMatch.counterpartyCompany,
      partnerContact: `${targetMatch.counterpartyCompany} Trade Desk`,
      matchScore: targetMatch.overallScore,
    },
  });
  assert.equal(addMatchFav.statusCode, 201);

  // List Company A's favorites -> 2 items; Company B -> 0 items
  const listFavA = await app.inject({
    method: 'GET',
    url: '/api/v1/favorites',
    headers: { authorization: `Bearer ${userAToken}` },
  });
  assert.equal(listFavA.statusCode, 200);
  assert.equal(listFavA.json<{ data: FavoriteLeadItem[] }>().data.length, 2);

  const listFavB = await app.inject({
    method: 'GET',
    url: '/api/v1/favorites',
    headers: { authorization: `Bearer ${userBToken}` },
  });
  assert.equal(listFavB.json<{ data: FavoriteLeadItem[] }>().data.length, 0);

  // Cross-tenant delete fails 404
  const crossDelete = await app.inject({
    method: 'DELETE',
    url: `/api/v1/favorites/${fav1.id}`,
    headers: { authorization: `Bearer ${userBToken}` },
  });
  assert.equal(crossDelete.statusCode, 404);
  assert.equal(crossDelete.json<ProblemDetails>().code, 'NOT_FOUND');

  // Owner removes by favorite ID and by raw itemId
  const del1 = await app.inject({
    method: 'DELETE',
    url: `/api/v1/favorites/${fav1.id}`,
    headers: { authorization: `Bearer ${userAToken}` },
  });
  assert.equal(del1.statusCode, 204);

  const del2 = await app.inject({
    method: 'DELETE',
    url: `/api/v1/favorites/${targetMatch.id}`,
    headers: { authorization: `Bearer ${userAToken}` },
  });
  assert.equal(del2.statusCode, 204);
});
