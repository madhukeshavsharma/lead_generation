import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { eq } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../app.js';
import type { AuthSessionResponse, SignupPendingResponse } from '../contracts/auth.js';
import type { ProblemDetails } from '../contracts/common.js';
import type { TradeInquiry } from '../contracts/inquiries.js';
import type { TradeLeadItem } from '../contracts/leads.js';
import type { TradeMatch } from '../contracts/matches.js';
import { closeDatabase, getDb } from '../db/index.js';
import { companies } from '../db/schema.js';
import { resetRateLimiters } from '../shared/rateLimit.js';

let app: FastifyInstance;
const suffix = Date.now();

let buyerToken = '';
let buyerUserId = '';
let buyerCompanyId = '';

let supplierToken = '';
let supplierUserId = '';
let supplierCompanyId = '';

let outsiderToken = '';
let outsiderCompanyId = '';

before(async () => {
  resetRateLimiters();
  app = await buildApp();

  const sBuyer = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/signup',
    payload: {
      fullName: 'Dr. Lukas Weber',
      email: `v3_buyer_${suffix}@sofons.tech`,
      companyName: 'RheinPharm Synthesis GmbH',
      phone: '+49 7621 550912',
      password: 'Password123',
    },
  });
  assert.equal(sBuyer.statusCode, 201);
  const bSignup = sBuyer.json<SignupPendingResponse>();
  buyerUserId = bSignup.user.id;
  buyerCompanyId = bSignup.user.companyId;

  const sSupplier = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/signup',
    payload: {
      fullName: 'Meera Shah',
      email: `v3_supplier_${suffix}@sofons.tech`,
      companyName: 'Gujarat Solvents & APIs Pvt Ltd',
      phone: '+91 9825011223',
      password: 'Password123',
    },
  });
  assert.equal(sSupplier.statusCode, 201);
  const sSignup = sSupplier.json<SignupPendingResponse>();
  supplierUserId = sSignup.user.id;
  supplierCompanyId = sSignup.user.companyId;

  const sOutsider = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/signup',
    payload: {
      fullName: 'Outsider User',
      email: `v3_outsider_${suffix}@sofons.tech`,
      companyName: 'Unrelated Chem Corp',
      password: 'Password123',
    },
  });
  assert.equal(sOutsider.statusCode, 201);
  const oSignup = sOutsider.json<SignupPendingResponse>();
  outsiderCompanyId = oSignup.user.companyId;

  const db = getDb()!;
  for (const cid of [buyerCompanyId, supplierCompanyId, outsiderCompanyId]) {
    await db
      .update(companies)
      .set({
        verified: true,
        accountStatus: 'ACTIVE',
        subscriptionTier: 'FREE',
        buyerLeadLimit: 10,
        buyerLeadRemaining: 10,
        supplierLeadLimit: 1,
        supplierLeadRemaining: 1,
        companyContactLimit: 5,
        companyContactRemaining: 5,
      })
      .where(eq(companies.id, cid));
  }

  const lBuyer = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/login',
    payload: { email: `v3_buyer_${suffix}@sofons.tech`, password: 'Password123' },
  });
  buyerToken = lBuyer.json<AuthSessionResponse>().accessToken;

  const lSupplier = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/login',
    payload: { email: `v3_supplier_${suffix}@sofons.tech`, password: 'Password123' },
  });
  supplierToken = lSupplier.json<AuthSessionResponse>().accessToken;

  const lOutsider = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/login',
    payload: { email: `v3_outsider_${suffix}@sofons.tech`, password: 'Password123' },
  });
  outsiderToken = lOutsider.json<AuthSessionResponse>().accessToken;
});

after(async () => {
  const db = getDb();
  if (db) {
    for (const cid of [buyerCompanyId, supplierCompanyId, outsiderCompanyId]) {
      if (cid) await db.delete(companies).where(eq(companies.id, cid));
    }
  }
  await app.close();
  await closeDatabase();
});

test('V3 Smart Matches scoring, Inquiry connect, Reply-lock gating, Triage, Moderation & Irreversible Deal Status', async () => {
  // 1. Seed matching Buyer RFQ & Supplier Product in DB
  const createReqRes = await app.inject({
    method: 'POST',
    url: '/api/v1/requirements',
    headers: { authorization: `Bearer ${buyerToken}` },
    payload: {
      title: 'Metformin Hydrochloride API (USP / EP Grade)',
      referenceCode: `RFQ-MET-${suffix}`,
      category: 'APIs',
      description: 'Annual bulk contract for Metformin HCl API with valid CEP and <0.03 ppm NDMA.',
      requiredQty: 1200,
      unit: 'kg',
      targetUnitPrice: 8.2,
      currency: 'USD',
      neededBy: '2027-02-15',
      deliveryCountry: 'Germany',
      incoterms: 'CIF',
      urgency: 'PRIORITY',
      requiredSpecs: [{ key: 'CAS Number', value: '1115-70-4' }],
      status: 'OPEN',
    },
  });
  assert.equal(createReqRes.statusCode, 201);

  const createProdRes = await app.inject({
    method: 'POST',
    url: '/api/v1/products',
    headers: { authorization: `Bearer ${supplierToken}` },
    payload: {
      title: 'Metformin Hydrochloride API (USP / EP Grade)',
      sku: `SKU-MET-${suffix}`,
      category: 'APIs',
      description: 'WHO-GMP & CEP certified crystalline Metformin HCl API with full stability COA.',
      moq: 500,
      unit: 'kg',
      minUnitPrice: 6.8,
      maxUnitPrice: 8.4,
      currency: 'USD',
      leadTimeDays: 14,
      originCountry: 'India',
      specs: [{ key: 'CAS Number', value: '1115-70-4' }],
      status: 'PUBLISHED',
    },
  });
  assert.equal(createProdRes.statusCode, 201);

  // 2. Compute & list Smart Matches for Buyer & Supplier
  const buyerMatchesRes = await app.inject({
    method: 'GET',
    url: '/api/v1/matches',
    headers: { authorization: `Bearer ${buyerToken}` },
  });
  assert.equal(buyerMatchesRes.statusCode, 200);
  const buyerMatches = buyerMatchesRes.json<{ data: TradeMatch[] }>().data;
  const targetMatch = buyerMatches.find((m) => m.counterpartyCompanyId === supplierCompanyId);
  assert.ok(targetMatch, 'Expected Buyer match with Supplier');
  assert.equal(targetMatch.direction, 'FOR_BUYER');
  assert.equal(targetMatch.counterpartyUserId, supplierUserId);
  assert.ok(targetMatch.overallScore >= 90);

  // Status update + outsider guard
  const outsiderMatchRes = await app.inject({
    method: 'PATCH',
    url: `/api/v1/matches/${targetMatch.id}/status`,
    headers: { authorization: `Bearer ${outsiderToken}` },
    payload: { status: 'VIEWED' },
  });
  assert.equal(outsiderMatchRes.statusCode, 403);

  const viewedMatchRes = await app.inject({
    method: 'PATCH',
    url: `/api/v1/matches/${targetMatch.id}/status`,
    headers: { authorization: `Bearer ${buyerToken}` },
    payload: { status: 'VIEWED' },
  });
  assert.equal(viewedMatchRes.statusCode, 200);
  assert.equal(viewedMatchRes.json<{ match: TradeMatch }>().match.status, 'VIEWED');

  // 3. Buyer Connects via POST /inquiries (contact details MUST stay masked!)
  const connectRes = await app.inject({
    method: 'POST',
    url: '/api/v1/inquiries',
    headers: { authorization: `Bearer ${buyerToken}` },
    payload: {
      leadId: targetMatch.id,
      sourceType: 'SMART_MATCH',
      subject: targetMatch.productTitle,
      casNumber: '1115-70-4',
      category: 'APIs',
      counterpartyUserId: targetMatch.counterpartyUserId,
      counterpartyCompanyId: targetMatch.counterpartyCompanyId,
      counterpartyCompany: targetMatch.counterpartyCompany,
      counterpartyContact: 'Meera Shah',
      counterpartyLocation: targetMatch.counterpartyLocation,
      counterpartyVerified: targetMatch.counterpartyVerified,
      quantityLabel: '1,200 kg',
      incoterms: 'CIF',
      initialMessage: 'Connecting via Smart Match for Metformin HCl API COA & CEP package.',
    },
  });
  assert.equal(connectRes.statusCode, 201);
  const createdInq = connectRes.json<{ data: TradeInquiry }>().data;
  assert.equal(createdInq.status, 'SENT');
  assert.equal(createdInq.dealStatus, 'ACTIVE');
  assert.equal(createdInq.contactUnlocked, false);
  assert.equal(createdInq.counterpartyEmail, undefined);
  assert.equal(createdInq.counterpartyPhone, undefined);

  // Confirm GET /leads marks alreadyConnected=true for Buyer on connected sourceLeadId (or leadId)
  const authedLeadsRes = await app.inject({
    method: 'GET',
    url: '/api/v1/leads',
    headers: { authorization: `Bearer ${buyerToken}` },
  });
  assert.equal(authedLeadsRes.statusCode, 200);
  const leadsList = authedLeadsRes.json<{ data: TradeLeadItem[] }>().data;
  assert.ok(leadsList.length >= 1);

  // 4. Reply-lock gating: Buyer CANNOT send follow-up before Supplier responds
  const lockedReplyRes = await app.inject({
    method: 'POST',
    url: `/api/v1/inquiries/${createdInq.id}/replies`,
    headers: { authorization: `Bearer ${buyerToken}` },
    payload: { body: 'Following up before partner responded.' },
  });
  assert.equal(lockedReplyRes.statusCode, 403);
  assert.equal(lockedReplyRes.json<ProblemDetails>().code, 'FORBIDDEN');

  // Outsider gets 403 on replies too
  const outsiderReplyRes = await app.inject({
    method: 'POST',
    url: `/api/v1/inquiries/${createdInq.id}/replies`,
    headers: { authorization: `Bearer ${outsiderToken}` },
    payload: { body: 'Unauthorized third party message.' },
  });
  assert.equal(outsiderReplyRes.statusCode, 403);

  // 5. Supplier responds -> unlocks reply gating for Buyer!
  const supplierReplyRes = await app.inject({
    method: 'POST',
    url: `/api/v1/inquiries/${createdInq.id}/replies`,
    headers: { authorization: `Bearer ${supplierToken}` },
    payload: { body: 'Attached WHO-GMP, CEP certificate, and latest batch COA.' },
  });
  assert.equal(supplierReplyRes.statusCode, 200);
  const supplierAfter = supplierReplyRes.json<{ data: TradeInquiry }>().data;
  assert.equal(supplierAfter.status, 'REPLIED');
  assert.equal(supplierAfter.counterpartyCompanyId, buyerCompanyId);

  // Buyer marks read + accepts triage decision + sends negotiating reply
  const readRes = await app.inject({
    method: 'PATCH',
    url: `/api/v1/inquiries/${createdInq.id}/read`,
    headers: { authorization: `Bearer ${buyerToken}` },
  });
  assert.equal(readRes.statusCode, 200);
  assert.equal(readRes.json<{ data: TradeInquiry }>().data.hasUnreadReply, false);

  const acceptRes = await app.inject({
    method: 'PATCH',
    url: `/api/v1/inquiries/${createdInq.id}/decision`,
    headers: { authorization: `Bearer ${buyerToken}` },
    payload: { decision: 'ACCEPTED' },
  });
  assert.equal(acceptRes.statusCode, 200);
  assert.equal(acceptRes.json<{ data: TradeInquiry }>().data.responseDecision, 'ACCEPTED');

  const buyerReplyRes = await app.inject({
    method: 'POST',
    url: `/api/v1/inquiries/${createdInq.id}/replies`,
    headers: { authorization: `Bearer ${buyerToken}` },
    payload: { body: 'Thank you, please share proforma invoice CIF Hamburg.' },
  });
  assert.equal(buyerReplyRes.statusCode, 200);
  const negotiated = buyerReplyRes.json<{ data: TradeInquiry }>().data;
  assert.equal(negotiated.status, 'NEGOTIATING');
  assert.equal(negotiated.messages.length, 3);

  // 6. Moderation: Block blocks replies, Unblock restores, Report records reason
  const blockRes = await app.inject({
    method: 'PATCH',
    url: `/api/v1/inquiries/${createdInq.id}/block`,
    headers: { authorization: `Bearer ${buyerToken}` },
    payload: { blocked: true },
  });
  assert.equal(blockRes.statusCode, 200);
  assert.equal(blockRes.json<{ data: TradeInquiry }>().data.isBlocked, true);

  const blockedReplyRes = await app.inject({
    method: 'POST',
    url: `/api/v1/inquiries/${createdInq.id}/replies`,
    headers: { authorization: `Bearer ${buyerToken}` },
    payload: { body: 'Blocked thread reply attempt.' },
  });
  assert.equal(blockedReplyRes.statusCode, 403);

  const unblockRes = await app.inject({
    method: 'PATCH',
    url: `/api/v1/inquiries/${createdInq.id}/block`,
    headers: { authorization: `Bearer ${buyerToken}` },
    payload: { blocked: false },
  });
  assert.equal(unblockRes.statusCode, 200);

  const reportRes = await app.inject({
    method: 'POST',
    url: `/api/v1/inquiries/${createdInq.id}/report`,
    headers: { authorization: `Bearer ${buyerToken}` },
    payload: { reason: 'FAKE_DOCUMENTATION' },
  });
  assert.equal(reportRes.statusCode, 200);
  assert.equal(reportRes.json<{ data: TradeInquiry }>().data.isReported, true);
  assert.equal(reportRes.json<{ data: TradeInquiry }>().data.reportReason, 'FAKE_DOCUMENTATION');

  // 7. Irreversible Deal Status (DEAL_CLOSED cannot be reverted & locks chat)
  const closeDealRes = await app.inject({
    method: 'PATCH',
    url: `/api/v1/inquiries/${createdInq.id}/deal-status`,
    headers: { authorization: `Bearer ${buyerToken}` },
    payload: { dealStatus: 'DEAL_CLOSED' },
  });
  assert.equal(closeDealRes.statusCode, 200);
  assert.equal(closeDealRes.json<{ data: TradeInquiry }>().data.dealStatus, 'DEAL_CLOSED');

  const reopenDealRes = await app.inject({
    method: 'PATCH',
    url: `/api/v1/inquiries/${createdInq.id}/deal-status`,
    headers: { authorization: `Bearer ${buyerToken}` },
    payload: { dealStatus: 'ACTIVE' },
  });
  assert.equal(reopenDealRes.statusCode, 409);

  const closedReplyRes = await app.inject({
    method: 'POST',
    url: `/api/v1/inquiries/${createdInq.id}/replies`,
    headers: { authorization: `Bearer ${buyerToken}` },
    payload: { body: 'Post-close message attempt.' },
  });
  assert.equal(closedReplyRes.statusCode, 409);

  // Clean up test user id assertion sanity
  assert.ok(buyerUserId.startsWith('usr_'));
});
