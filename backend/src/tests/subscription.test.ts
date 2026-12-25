import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { eq } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../app.js';
import type { AuthSessionResponse, SignupPendingResponse } from '../contracts/auth.js';
import type { ProblemDetails } from '../contracts/common.js';
import type { TradeInquiry } from '../contracts/inquiries.js';
import type { SubscriptionSummary } from '../contracts/subscription.js';
import { closeDatabase, getDb } from '../db/index.js';
import { companies } from '../db/schema.js';
import { resetRateLimiters } from '../shared/rateLimit.js';

let app: FastifyInstance;
const suffix = Date.now();
const cleanupCompanyIds: string[] = [];

before(async () => {
  resetRateLimiters();
  app = await buildApp();
});

after(async () => {
  const db = getDb();
  if (db) {
    for (const cid of cleanupCompanyIds) {
      await db.delete(companies).where(eq(companies.id, cid));
    }
  }
  await app.close();
  await closeDatabase();
});

test('Verification hold + Free tier limits (10 buyer, 1 supplier, 1 contact, 0 views) + upgrade deduction', async () => {
  const emailA = `sub_a_${suffix}@sofons.tech`;
  const emailB = `sub_b_${suffix}@sofons.tech`;

  // 1. Signup holds new accounts until verified
  const signupA = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/signup',
    payload: {
      fullName: 'Rohan Desai',
      email: emailA,
      companyName: `Desai Pharma ${suffix}`,
      password: 'Password123',
    },
  });
  assert.equal(signupA.statusCode, 201);
  const pendingA = signupA.json<SignupPendingResponse>();
  assert.equal(pendingA.pendingVerification, true);
  assert.equal(pendingA.accountStatus, 'PENDING_VERIFICATION');
  cleanupCompanyIds.push(pendingA.user.companyId);

  const blockedLogin = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/login',
    payload: { email: emailA, password: 'Password123' },
  });
  assert.equal(blockedLogin.statusCode, 403);
  assert.equal(blockedLogin.json<ProblemDetails>().code, 'ACCOUNT_PENDING_VERIFICATION');

  // Create second partner B
  const signupB = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/signup',
    payload: {
      fullName: 'Priya Menon',
      email: emailB,
      companyName: `Menon Chemicals ${suffix}`,
      password: 'Password123',
    },
  });
  assert.equal(signupB.statusCode, 201);
  const pendingB = signupB.json<SignupPendingResponse>();
  cleanupCompanyIds.push(pendingB.user.companyId);

  // 2. Verify both companies in DB (simulating admin verification)
  const db = getDb()!;
  await db.update(companies).set({ verified: true }).where(eq(companies.id, pendingA.user.companyId));
  await db.update(companies).set({ verified: true }).where(eq(companies.id, pendingB.user.companyId));

  // Login provisions Free Tier defaults automatically
  const loginA = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/login',
    payload: { email: emailA, password: 'Password123' },
  });
  assert.equal(loginA.statusCode, 200);
  const sessionA = loginA.json<AuthSessionResponse>();
  const tokenA = sessionA.accessToken;
  assert.equal(sessionA.user.subscription?.tier, 'FREE');
  assert.equal(sessionA.user.subscription?.buyerLeads.remaining, 10);
  assert.equal(sessionA.user.subscription?.supplierLeads.remaining, 1);
  assert.equal(sessionA.user.subscription?.companyContacts.remaining, 1);
  assert.equal(sessionA.user.subscription?.companyViews.remaining, 0);

  // 3. Supplier lead quota: 1 allowed on Free Tier, 2nd triggers QUOTA_EXCEEDED
  const prod1 = await app.inject({
    method: 'POST',
    url: '/api/v1/products',
    headers: { authorization: `Bearer ${tokenA}` },
    payload: {
      title: 'Free Tier Supplier API 1',
      sku: `FREE-SUP-1-${suffix}`,
      category: 'APIs',
      description: 'First supplier product allowed under Free Tier quota.',
      moq: 50,
      unit: 'kg',
      minUnitPrice: 20,
      maxUnitPrice: 30,
      currency: 'USD',
      leadTimeDays: 10,
      originCountry: 'India',
      status: 'DRAFT',
    },
  });
  assert.equal(prod1.statusCode, 201);

  const prod2 = await app.inject({
    method: 'POST',
    url: '/api/v1/products',
    headers: { authorization: `Bearer ${tokenA}` },
    payload: {
      title: 'Blocked Supplier API 2',
      sku: `FREE-SUP-2-${suffix}`,
      category: 'APIs',
      description: 'Should be rejected once 1 supplier slot is exhausted.',
      moq: 50,
      unit: 'kg',
      minUnitPrice: 20,
      maxUnitPrice: 30,
      currency: 'USD',
      leadTimeDays: 10,
      originCountry: 'India',
      status: 'DRAFT',
    },
  });
  assert.equal(prod2.statusCode, 403);
  const prodErr = prod2.json<ProblemDetails>();
  assert.equal(prodErr.code, 'QUOTA_EXCEEDED');
  assert.equal(prodErr.quotaType, 'SUPPLIER_LEAD');

  // 4. Buyer lead quota: 10 allowed on Free Tier, 11th triggers QUOTA_EXCEEDED
  for (let i = 1; i <= 10; i += 1) {
    const reqRes = await app.inject({
      method: 'POST',
      url: '/api/v1/requirements',
      headers: { authorization: `Bearer ${tokenA}` },
      payload: {
        title: `Buyer Requirement ${i}`,
        referenceCode: `RFQ-FREE-${i}-${suffix}`,
        category: 'Chemical',
        description: `Automated free tier buyer lead posting check number ${i}.`,
        requiredQty: 100,
        unit: 'kg',
        targetUnitPrice: 12,
        currency: 'USD',
        neededBy: '2027-06-01',
        deliveryCountry: 'India',
        incoterms: 'CIF',
        urgency: 'STANDARD',
        status: 'DRAFT',
      },
    });
    assert.equal(reqRes.statusCode, 201, `Expected requirement #${i} to succeed`);
  }

  const req11 = await app.inject({
    method: 'POST',
    url: '/api/v1/requirements',
    headers: { authorization: `Bearer ${tokenA}` },
    payload: {
      title: 'Blocked Buyer Requirement 11',
      referenceCode: `RFQ-FREE-11-${suffix}`,
      category: 'Chemical',
      description: 'Should be rejected because Free Tier allows maximum 10 buyer leads.',
      requiredQty: 100,
      unit: 'kg',
      targetUnitPrice: 12,
      currency: 'USD',
      neededBy: '2027-06-01',
      deliveryCountry: 'India',
      incoterms: 'CIF',
      urgency: 'STANDARD',
    },
  });
  assert.equal(req11.statusCode, 403);
  const reqErr = req11.json<ProblemDetails>();
  assert.equal(reqErr.code, 'QUOTA_EXCEEDED');
  assert.equal(reqErr.quotaType, 'BUYER_LEAD');

  // 5. Company Contact (1 allowed) & Company View (0 allowed on Free Tier)
  const inq1Res = await app.inject({
    method: 'POST',
    url: '/api/v1/inquiries',
    headers: { authorization: `Bearer ${tokenA}` },
    payload: {
      leadId: `sub_lead_1_${suffix}`,
      sourceType: 'LEAD_DIRECTORY',
      subject: 'Free Contact Check 1',
      casNumber: '75-05-8',
      category: 'Chemical',
      counterpartyUserId: pendingB.user.id,
      counterpartyCompanyId: pendingB.user.companyId,
      counterpartyCompany: pendingB.user.companyName,
      counterpartyContact: pendingB.user.fullName,
      counterpartyLocation: 'India',
      counterpartyVerified: true,
      quantityLabel: '200 kg',
      incoterms: 'CIF',
      initialMessage: 'Connecting using my 1 free company contact credit.',
    },
  });
  assert.equal(inq1Res.statusCode, 201);
  const inq1 = inq1Res.json<{ data: TradeInquiry }>().data;

  // 2nd contact fails with QUOTA_EXCEEDED (COMPANY_CONTACT)
  const inq2Res = await app.inject({
    method: 'POST',
    url: '/api/v1/inquiries',
    headers: { authorization: `Bearer ${tokenA}` },
    payload: {
      leadId: `sub_lead_2_${suffix}`,
      sourceType: 'LEAD_DIRECTORY',
      subject: 'Blocked Contact Check 2',
      casNumber: '75-05-8',
      category: 'Chemical',
      counterpartyUserId: pendingB.user.id,
      counterpartyCompanyId: pendingB.user.companyId,
      counterpartyCompany: pendingB.user.companyName,
      counterpartyContact: pendingB.user.fullName,
      counterpartyLocation: 'India',
      counterpartyVerified: true,
      quantityLabel: '200 kg',
      incoterms: 'CIF',
      initialMessage: 'Second contact should require upgrade.',
    },
  });
  assert.equal(inq2Res.statusCode, 403);
  const contactErr = inq2Res.json<ProblemDetails>();
  assert.equal(contactErr.code, 'QUOTA_EXCEEDED');
  assert.equal(contactErr.quotaType, 'COMPANY_CONTACT');

  // Viewing company contact details on Free Tier fails with QUOTA_EXCEEDED (COMPANY_VIEW = 0)
  const viewErrRes = await app.inject({
    method: 'POST',
    url: `/api/v1/inquiries/${inq1.id}/unlock-contact`,
    headers: { authorization: `Bearer ${tokenA}` },
  });
  assert.equal(viewErrRes.statusCode, 403);
  const viewErr = viewErrRes.json<ProblemDetails>();
  assert.equal(viewErr.code, 'QUOTA_EXCEEDED');
  assert.equal(viewErr.quotaType, 'COMPANY_VIEW');

  // 6. Upgrade to STARTER adds credits (+25 buyer, +10 supplier, +15 contacts, +10 views) and unlocks view with deduction
  const upgradeRes = await app.inject({
    method: 'POST',
    url: '/api/v1/subscription/upgrade',
    headers: { authorization: `Bearer ${tokenA}` },
    payload: { tier: 'STARTER' },
  });
  assert.equal(upgradeRes.statusCode, 200);
  const upgradedSub = upgradeRes.json<{ data: SubscriptionSummary }>().data;
  assert.equal(upgradedSub.tier, 'STARTER');
  assert.equal(upgradedSub.buyerLeads.remaining, 25);
  assert.equal(upgradedSub.supplierLeads.remaining, 10);
  assert.equal(upgradedSub.companyContacts.remaining, 15);
  assert.equal(upgradedSub.companyViews.remaining, 10);

  // Now viewing company contact succeeds and deducts 1 credit (10 -> 9)
  const unlockOkRes = await app.inject({
    method: 'POST',
    url: `/api/v1/inquiries/${inq1.id}/unlock-contact`,
    headers: { authorization: `Bearer ${tokenA}` },
  });
  assert.equal(unlockOkRes.statusCode, 200);
  assert.equal(unlockOkRes.json<{ data: TradeInquiry }>().data.contactUnlocked, true);

  const afterSubRes = await app.inject({
    method: 'GET',
    url: '/api/v1/subscription',
    headers: { authorization: `Bearer ${tokenA}` },
  });
  assert.equal(afterSubRes.statusCode, 200);
  const afterSub = afterSubRes.json<{ data: SubscriptionSummary }>().data;
  assert.equal(afterSub.companyViews.remaining, 9);
  assert.equal(afterSub.companyViews.used, 1);
});
