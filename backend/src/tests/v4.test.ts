import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { eq } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../app.js';
import type {
  AuthSessionResponse,
  BusinessDocument,
  SignupPendingResponse,
  UserProfile,
} from '../contracts/auth.js';
import type { ProblemDetails } from '../contracts/common.js';
import type { DynamicCompanyProfile } from '../contracts/company.js';
import type { TradeInquiry } from '../contracts/inquiries.js';
import type { SupportTicket } from '../contracts/support.js';
import { closeDatabase, getDb } from '../db/index.js';
import { companies } from '../db/schema.js';
import { resetRateLimiters } from '../shared/rateLimit.js';

let app: FastifyInstance;
const suffix = Date.now();

let buyerToken = '';
let buyerCompanyId = '';

let supplierToken = '';
let supplierUserId = '';
let supplierCompanyId = '';
const supplierEmail = `v4_supplier_${suffix}@sofons.tech`;
const supplierPhone = '+41 61 5550199';

let outsiderToken = '';
let outsiderCompanyId = '';

before(async () => {
  resetRateLimiters();
  app = await buildApp();

  const sBuyer = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/signup',
    payload: {
      fullName: 'Ananya Rao',
      email: `v4_buyer_${suffix}@sofons.tech`,
      companyName: 'Deccan API Formulations Pvt Ltd',
      phone: '+91 9845012345',
      password: 'Password123',
    },
  });
  assert.equal(sBuyer.statusCode, 201);
  const bSignup = sBuyer.json<SignupPendingResponse>();
  buyerCompanyId = bSignup.user.companyId;

  const sSupplier = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/signup',
    payload: {
      fullName: 'Dr. Elena Meier',
      email: supplierEmail,
      companyName: 'Helvetia FineChem AG',
      phone: supplierPhone,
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
      fullName: 'Other Org',
      email: `v4_outsider_${suffix}@sofons.tech`,
      companyName: 'Other Corp',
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
        subscriptionTier: 'GROWTH',
        buyerLeadLimit: 20,
        buyerLeadRemaining: 20,
        supplierLeadLimit: 10,
        supplierLeadRemaining: 10,
        companyContactLimit: 10,
        companyContactRemaining: 10,
        companyViewLimit: 10,
        subscriptionUnlockCredits: 10,
      })
      .where(eq(companies.id, cid));
  }

  const lBuyer = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/login',
    payload: { email: `v4_buyer_${suffix}@sofons.tech`, password: 'Password123' },
  });
  buyerToken = lBuyer.json<AuthSessionResponse>().accessToken;

  const lSupplier = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/login',
    payload: { email: supplierEmail, password: 'Password123' },
  });
  supplierToken = lSupplier.json<AuthSessionResponse>().accessToken;

  const lOutsider = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/login',
    payload: { email: `v4_outsider_${suffix}@sofons.tech`, password: 'Password123' },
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

test('V4 Contact Unlock Billing, Viewed Companies, Dynamic Privacy-Safe Company Profile, Profile Docs & Support Tickets', async () => {
  // 1. Supplier publishes a product with WHO-GMP bio & CAS number
  await app.inject({
    method: 'PATCH',
    url: '/api/v1/profile',
    headers: { authorization: `Bearer ${supplierToken}` },
    payload: {
      fullName: 'Dr. Elena Meier',
      companyName: 'Helvetia FineChem AG',
      city: 'Basel',
      country: 'Switzerland',
      bio: 'WHO-GMP & USDMF certified specialty intermediate manufacturer.',
      businessDetails: {
        businessSegments: ['Pharma', 'APIs'],
        certifications: ['WHO-GMP', 'USDMF'],
        incoterms: ['CIF', 'FOB'],
      },
    },
  });

  await app.inject({
    method: 'POST',
    url: '/api/v1/products',
    headers: { authorization: `Bearer ${supplierToken}` },
    payload: {
      title: 'Sitagliptin Chiral Intermediate (KSM)',
      sku: `HEL-SIT-${suffix}`,
      category: 'Pharma',
      description: 'WHO-GMP and DMF-ready chiral intermediate.',
      moq: 100,
      unit: 'kg',
      minUnitPrice: 140,
      maxUnitPrice: 165,
      currency: 'USD',
      leadTimeDays: 12,
      originCountry: 'Switzerland',
      specs: [{ key: 'CAS Number', value: '486460-32-6' }],
      status: 'PUBLISHED',
    },
  });

  // 2. Before unlock: Viewed Companies is empty, Dynamic Company Profile hides contact email/phone & omits private metrics
  const unlockedBeforeRes = await app.inject({
    method: 'GET',
    url: '/api/v1/companies/unlocked',
    headers: { authorization: `Bearer ${buyerToken}` },
  });
  assert.equal(unlockedBeforeRes.statusCode, 200);
  assert.equal(unlockedBeforeRes.json<{ data: DynamicCompanyProfile[] }>().data.length, 0);

  const lockedProfileRes = await app.inject({
    method: 'GET',
    url: `/api/v1/companies/${supplierCompanyId}`,
    headers: { authorization: `Bearer ${buyerToken}` },
  });
  assert.equal(lockedProfileRes.statusCode, 200);
  const lockedProfile = lockedProfileRes.json<{ data: DynamicCompanyProfile & Record<string, unknown> }>().data;
  assert.equal(lockedProfile.contactUnlocked, false);
  assert.equal(lockedProfile.contactEmail, undefined);
  assert.equal(lockedProfile.contactPhone, undefined);
  assert.equal(lockedProfile.totalInquiries, undefined);
  assert.equal(lockedProfile.activeDealsCount, undefined);
  assert.ok(lockedProfile.casNumbers.includes('486460-32-6'));

  // 3. Buyer connects via Inquiry & unlocks contact details (idempotent + credit deduction)
  const inqRes1 = await app.inject({
    method: 'POST',
    url: '/api/v1/inquiries',
    headers: { authorization: `Bearer ${buyerToken}` },
    payload: {
      leadId: `lead_v4_1_${suffix}`,
      sourceType: 'LEAD_DIRECTORY',
      subject: 'Sitagliptin Chiral Intermediate (KSM)',
      casNumber: '486460-32-6',
      category: 'Pharma',
      counterpartyUserId: supplierUserId,
      counterpartyCompanyId: supplierCompanyId,
      counterpartyCompany: 'Helvetia FineChem AG',
      counterpartyContact: 'Dr. Elena Meier',
      counterpartyLocation: 'Basel, Switzerland',
      counterpartyVerified: true,
      quantityLabel: '300 kg',
      incoterms: 'CIF',
      initialMessage: 'Requesting DMF LoA and COA for Sitagliptin KSM.',
    },
  });
  assert.equal(inqRes1.statusCode, 201);
  const inq1 = inqRes1.json<{ data: TradeInquiry }>().data;
  assert.equal(inq1.contactUnlocked, false);
  assert.equal(inq1.counterpartyEmail, undefined);
  assert.ok(inq1.counterpartyContact.includes('*'));
  assert.ok(inq1.counterpartyCompany.includes('*'));
  assert.equal(inq1.counterpartyContact.includes('Elena'), false);
  assert.equal(inq1.counterpartyCompany.includes('Helvetia'), false);

  // Unlock 1 -> deducts 1 credit (10 -> 9) and reveals email/phone + unmasked identity
  const unlockRes = await app.inject({
    method: 'POST',
    url: `/api/v1/inquiries/${inq1.id}/unlock-contact`,
    headers: { authorization: `Bearer ${buyerToken}` },
  });
  assert.equal(unlockRes.statusCode, 200);
  const unlockedInq = unlockRes.json<{ data: TradeInquiry }>().data;
  assert.equal(unlockedInq.contactUnlocked, true);
  assert.equal(unlockedInq.counterpartyContact, 'Dr. Elena Meier');
  assert.equal(unlockedInq.counterpartyCompany, 'Helvetia FineChem AG');
  assert.equal(unlockedInq.counterpartyEmail, supplierEmail);
  assert.equal(unlockedInq.counterpartyPhone, supplierPhone);

  // Unlock again (idempotent) -> still 9 credits, 200 OK
  const unlockAgainRes = await app.inject({
    method: 'POST',
    url: `/api/v1/inquiries/${inq1.id}/unlock-contact`,
    headers: { authorization: `Bearer ${buyerToken}` },
  });
  assert.equal(unlockAgainRes.statusCode, 200);

  const db = getDb()!;
  const [buyerCompAfter] = await db
    .select({ credits: companies.subscriptionUnlockCredits })
    .from(companies)
    .where(eq(companies.id, buyerCompanyId))
    .limit(1);
  assert.equal(buyerCompAfter?.credits, 9);

  // Insufficient credits enforcement: set credits=0, try unlocking a second inquiry -> 403 FORBIDDEN
  const inqRes2 = await app.inject({
    method: 'POST',
    url: '/api/v1/inquiries',
    headers: { authorization: `Bearer ${buyerToken}` },
    payload: {
      leadId: `lead_v4_2_${suffix}`,
      sourceType: 'LEAD_DIRECTORY',
      subject: 'Atorvastatin API Inquiry',
      casNumber: '344423-98-9',
      category: 'APIs',
      counterpartyUserId: supplierUserId,
      counterpartyCompanyId: supplierCompanyId,
      counterpartyCompany: 'Helvetia FineChem AG',
      counterpartyContact: 'Dr. Elena Meier',
      counterpartyLocation: 'Basel, Switzerland',
      counterpartyVerified: true,
      quantityLabel: '500 kg',
      incoterms: 'CIF',
      initialMessage: 'Secondary inquiry credit guard check.',
    },
  });
  const inq2Id = inqRes2.json<{ data: TradeInquiry }>().data.id;
  await db
    .update(companies)
    .set({ subscriptionUnlockCredits: 0 })
    .where(eq(companies.id, buyerCompanyId));

  const zeroCreditRes = await app.inject({
    method: 'POST',
    url: `/api/v1/inquiries/${inq2Id}/unlock-contact`,
    headers: { authorization: `Bearer ${buyerToken}` },
  });
  assert.equal(zeroCreditRes.statusCode, 403);
  assert.equal(zeroCreditRes.json<ProblemDetails>().code, 'QUOTA_EXCEEDED');

  // 4. Viewed Companies & Dynamic Profile now include Supplier with unlocked contacts
  const unlockedAfterRes = await app.inject({
    method: 'GET',
    url: '/api/v1/companies/unlocked',
    headers: { authorization: `Bearer ${buyerToken}` },
  });
  assert.equal(unlockedAfterRes.statusCode, 200);
  const unlockedList = unlockedAfterRes.json<{ data: DynamicCompanyProfile[] }>().data;
  assert.equal(unlockedList.length, 1);
  assert.equal(unlockedList[0]?.companyId, supplierCompanyId);
  assert.equal(unlockedList[0]?.contactEmail, supplierEmail);
  assert.equal(unlockedList[0]?.contactUserId, supplierUserId);

  const unlockedProfileRes = await app.inject({
    method: 'GET',
    url: `/api/v1/companies/${supplierCompanyId}`,
    headers: { authorization: `Bearer ${buyerToken}` },
  });
  assert.equal(unlockedProfileRes.statusCode, 200);
  const unlockedProfile = unlockedProfileRes.json<{ data: DynamicCompanyProfile }>().data;
  assert.equal(unlockedProfile.contactUnlocked, true);
  assert.equal(unlockedProfile.contactEmail, supplierEmail);

  // 5. Profile Document Upload & Delete (POST /profile/documents, DELETE /profile/documents/:docId)
  const uploadDocRes = await app.inject({
    method: 'POST',
    url: '/api/v1/profile/documents',
    headers: { authorization: `Bearer ${buyerToken}` },
    payload: {
      docType: 'COA',
      fileName: 'Deccan_Metformin_COA.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 2048,
      certificateNumber: 'COA-2026-901',
      expiryDate: '2028-12-31',
      dataUrl: 'data:application/pdf;base64,JVBERi0xLjQK',
    },
  });
  assert.equal(uploadDocRes.statusCode, 201);
  const uploadedDoc = uploadDocRes.json<{ document: BusinessDocument }>().document;
  assert.match(uploadedDoc.id, /^doc_/);

  const profWithDocRes = await app.inject({
    method: 'GET',
    url: '/api/v1/profile',
    headers: { authorization: `Bearer ${buyerToken}` },
  });
  assert.equal(
    profWithDocRes
      .json<{ user: UserProfile }>()
      .user.businessDetails?.documents.some((d) => d.id === uploadedDoc.id),
    true,
  );

  const delDocRes = await app.inject({
    method: 'DELETE',
    url: `/api/v1/profile/documents/${uploadedDoc.id}`,
    headers: { authorization: `Bearer ${buyerToken}` },
  });
  assert.equal(delDocRes.statusCode, 204);

  const delMissingDocRes = await app.inject({
    method: 'DELETE',
    url: `/api/v1/profile/documents/${uploadedDoc.id}`,
    headers: { authorization: `Bearer ${buyerToken}` },
  });
  assert.equal(delMissingDocRes.statusCode, 404);

  // 6. Support Tickets CRUD & Tenant Isolation
  const createTicketRes = await app.inject({
    method: 'POST',
    url: '/api/v1/support/tickets',
    headers: { authorization: `Bearer ${buyerToken}` },
    payload: {
      category: 'SUBSCRIPTION_CREDITS',
      priority: 'HIGH',
      subject: 'Need additional contact unlock credits for Q1 sourcing',
      description: 'Our procurement team needs 50 extra contact unlock credits enabled for Asia/EU API sourcing.',
      referenceCode: 'RFQ-2026-014',
    },
  });
  assert.equal(createTicketRes.statusCode, 201);
  const ticket = createTicketRes.json<{ data: SupportTicket }>().data;
  assert.match(ticket.ticketNumber, /^SUP-\d{4}-\d{4}$/);
  assert.equal(ticket.status, 'OPEN');

  const outsiderResolveRes = await app.inject({
    method: 'PATCH',
    url: `/api/v1/support/tickets/${ticket.id}/resolve`,
    headers: { authorization: `Bearer ${outsiderToken}` },
  });
  assert.equal(outsiderResolveRes.statusCode, 403);

  const listTicketsRes = await app.inject({
    method: 'GET',
    url: '/api/v1/support/tickets',
    headers: { authorization: `Bearer ${buyerToken}` },
  });
  assert.equal(listTicketsRes.statusCode, 200);
  assert.equal(listTicketsRes.json<{ data: SupportTicket[] }>().data.length, 1);

  const resolveRes = await app.inject({
    method: 'PATCH',
    url: `/api/v1/support/tickets/${ticket.id}/resolve`,
    headers: { authorization: `Bearer ${buyerToken}` },
  });
  assert.equal(resolveRes.statusCode, 200);
  assert.equal(resolveRes.json<{ data: SupportTicket }>().data.status, 'RESOLVED');
});
