import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { eq } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../app.js';
import type {
  AdminAccountSummary,
  AdminAuditLogItem,
  AdminCompanyDossier,
  AdminListingItem,
  AdminOverviewMetrics,
  AdminPublicContactItem,
  AdminSupportTicketItem,
} from '../contracts/admin.js';
import type { AuthSessionResponse, SignupPendingResponse } from '../contracts/auth.js';
import type { ProblemDetails } from '../contracts/common.js';
import type { SupportTicket } from '../contracts/support.js';
import { closeDatabase, getDb } from '../db/index.js';
import { companies, publicContactSubmissions, users } from '../db/schema.js';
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
    await db
      .delete(publicContactSubmissions)
      .where(eq(publicContactSubmissions.email, `guest_${suffix}@sofons.tech`));
  }
  await app.close();
  await closeDatabase();
});

test('Admin module RBAC, pending account approval to Free Tier, listing moderation, support & audit logs', async () => {
  const adminEmail = `admin_portal_${suffix}@sofons.tech`;
  const pendingEmail = `pending_org_${suffix}@sofons.tech`;

  const sAdmin = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/signup',
    payload: {
      fullName: 'Sofons Platform Admin',
      email: adminEmail,
      companyName: `Sofons Ops ${suffix}`,
      password: 'Password123',
    },
  });
  assert.equal(sAdmin.statusCode, 201);
  const adminPending = sAdmin.json<SignupPendingResponse>();
  cleanupCompanyIds.push(adminPending.user.companyId);

  const sMember = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/signup',
    payload: {
      fullName: 'Pending Partner Lead',
      email: pendingEmail,
      companyName: `Pending APIs Ltd ${suffix}`,
      password: 'Password123',
    },
  });
  assert.equal(sMember.statusCode, 201);
  const memberPending = sMember.json<SignupPendingResponse>();
  cleanupCompanyIds.push(memberPending.user.companyId);

  const db = getDb()!;
  await db.update(companies).set({ verified: true }).where(eq(companies.id, adminPending.user.companyId));
  await db.update(users).set({ role: 'ADMIN' }).where(eq(users.id, adminPending.user.id));

  const loginAdminRes = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/login',
    payload: { email: adminEmail, password: 'Password123' },
  });
  assert.equal(loginAdminRes.statusCode, 200);
  const adminSession = loginAdminRes.json<AuthSessionResponse>();
  assert.equal(adminSession.user.role, 'ADMIN');
  const adminToken = adminSession.accessToken;

  // 1. Overview & Pending account list show the newly created unverified company
  const overviewRes = await app.inject({
    method: 'GET',
    url: '/api/v1/admin/overview',
    headers: { authorization: `Bearer ${adminToken}` },
  });
  assert.equal(overviewRes.statusCode, 200);
  const overview = overviewRes.json<{ data: AdminOverviewMetrics }>().data;
  assert.ok(overview.pendingVerificationCount >= 1);

  const pendingListRes = await app.inject({
    method: 'GET',
    url: `/api/v1/admin/accounts?accountStatus=PENDING_VERIFICATION&q=${encodeURIComponent(memberPending.user.companyId)}`,
    headers: { authorization: `Bearer ${adminToken}` },
  });
  assert.equal(pendingListRes.statusCode, 200);
  const pendingAccounts = pendingListRes.json<{ data: AdminAccountSummary[] }>().data;
  assert.equal(pendingAccounts.length, 1);
  assert.equal(pendingAccounts[0]?.primaryUserEmail, pendingEmail);

  // Inspect dossier
  const dossierRes = await app.inject({
    method: 'GET',
    url: `/api/v1/admin/accounts/${memberPending.user.companyId}`,
    headers: { authorization: `Bearer ${adminToken}` },
  });
  assert.equal(dossierRes.statusCode, 200);
  const dossier = dossierRes.json<{ data: AdminCompanyDossier }>().data;
  assert.equal(dossier.accountStatus, 'PENDING_VERIFICATION');

  // 2. Admin approves account -> transitions to ACTIVE + FREE tier (10, 1, 1, 0)
  const approveRes = await app.inject({
    method: 'PATCH',
    url: `/api/v1/admin/accounts/${memberPending.user.companyId}/status`,
    headers: { authorization: `Bearer ${adminToken}` },
    payload: { accountStatus: 'ACTIVE', reason: 'Onboarding KYC verified' },
  });
  assert.equal(approveRes.statusCode, 200);
  const approved = approveRes.json<{ data: AdminAccountSummary }>().data;
  assert.equal(approved.accountStatus, 'ACTIVE');
  assert.equal(approved.subscription.tier, 'FREE');
  assert.equal(approved.subscription.buyerLeads.remaining, 10);
  assert.equal(approved.subscription.supplierLeads.remaining, 1);
  assert.equal(approved.subscription.companyContacts.remaining, 1);
  assert.equal(approved.subscription.companyViews.remaining, 0);

  // Approved partner can now sign in and cannot call /admin/overview
  const memberLoginRes = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/login',
    payload: { email: pendingEmail, password: 'Password123' },
  });
  assert.equal(memberLoginRes.statusCode, 200);
  const memberSession = memberLoginRes.json<AuthSessionResponse>();
  assert.equal(memberSession.user.role, 'MEMBER');
  const memberToken = memberSession.accessToken;

  const forbiddenOverviewRes = await app.inject({
    method: 'GET',
    url: '/api/v1/admin/overview',
    headers: { authorization: `Bearer ${memberToken}` },
  });
  assert.equal(forbiddenOverviewRes.statusCode, 403);
  assert.equal(forbiddenOverviewRes.json<ProblemDetails>().code, 'FORBIDDEN');

  // 3. Member posts product & support ticket; Admin moderates listing & resolves ticket
  const prodRes = await app.inject({
    method: 'POST',
    url: '/api/v1/products',
    headers: { authorization: `Bearer ${memberToken}` },
    payload: {
      title: `Moderated API ${suffix}`,
      sku: `ADM-MOD-${suffix}`,
      category: 'APIs',
      description: 'API item for admin catalog moderation test.',
      moq: 100,
      unit: 'kg',
      minUnitPrice: 20,
      maxUnitPrice: 25,
      currency: 'USD',
      leadTimeDays: 10,
      originCountry: 'India',
      status: 'PUBLISHED',
    },
  });
  assert.equal(prodRes.statusCode, 201);
  const prodId = prodRes.json<{ product: { id: string } }>().product.id;

  const listingsRes = await app.inject({
    method: 'GET',
    url: `/api/v1/admin/listings?kind=PRODUCT&q=${encodeURIComponent(`ADM-MOD-${suffix}`)}`,
    headers: { authorization: `Bearer ${adminToken}` },
  });
  assert.equal(listingsRes.statusCode, 200);
  const listings = listingsRes.json<{ data: AdminListingItem[] }>().data;
  assert.equal(listings.length, 1);

  const pauseRes = await app.inject({
    method: 'PATCH',
    url: `/api/v1/admin/listings/PRODUCT/${prodId}/status`,
    headers: { authorization: `Bearer ${adminToken}` },
    payload: { status: 'PAUSED', reason: 'COA audit requested' },
  });
  assert.equal(pauseRes.statusCode, 200);

  const ticketRes = await app.inject({
    method: 'POST',
    url: '/api/v1/support/tickets',
    headers: { authorization: `Bearer ${memberToken}` },
    payload: {
      category: 'ACCOUNT_VERIFICATION',
      priority: 'HIGH',
      subject: `Need invoice copy ${suffix}`,
      description: 'Please share GST invoice details for enterprise onboarding.',
    },
  });
  assert.equal(ticketRes.statusCode, 201);
  const ticketId = ticketRes.json<{ data: SupportTicket }>().data.id;

  const listTicketsRes = await app.inject({
    method: 'GET',
    url: `/api/v1/admin/support/tickets?status=OPEN&priority=HIGH&q=${encodeURIComponent(`invoice copy ${suffix}`)}`,
    headers: { authorization: `Bearer ${adminToken}` },
  });
  assert.equal(listTicketsRes.statusCode, 200);
  const listedTickets = listTicketsRes.json<{ data: AdminSupportTicketItem[] }>().data;
  assert.equal(listedTickets.length, 1);
  assert.equal(listedTickets[0]?.userEmail, pendingEmail);
  assert.equal(listedTickets[0]?.userName, 'Pending Partner Lead');

  const contactSubmitRes = await app.inject({
    method: 'POST',
    url: '/api/v1/contact',
    payload: {
      fullName: 'Guest Chemical Buyer',
      email: `guest_${suffix}@sofons.tech`,
      companyName: `Guest Formulations ${suffix}`,
      topic: 'SALES',
      message: `Interested in verified API suppliers for batch ${suffix}.`,
    },
  });
  assert.equal(contactSubmitRes.statusCode, 201);

  const adminContactsRes = await app.inject({
    method: 'GET',
    url: `/api/v1/admin/support/contacts?topic=SALES&q=${encodeURIComponent(String(suffix))}`,
    headers: { authorization: `Bearer ${adminToken}` },
  });
  assert.equal(adminContactsRes.statusCode, 200);
  const listedContacts = adminContactsRes.json<{ data: AdminPublicContactItem[] }>().data;
  assert.equal(listedContacts.length, 1);
  assert.equal(listedContacts[0]?.fullName, 'Guest Chemical Buyer');

  // Admin cannot suspend or hold their own organization
  const selfHoldRes = await app.inject({
    method: 'PATCH',
    url: `/api/v1/admin/accounts/${adminPending.user.companyId}/status`,
    headers: { authorization: `Bearer ${adminToken}` },
    payload: { accountStatus: 'PENDING_VERIFICATION', reason: 'Self test' },
  });
  assert.equal(selfHoldRes.statusCode, 400);

  // Admin can create a ticket and creator name is returned as "Admin"
  const adminCreateTicketRes = await app.inject({
    method: 'POST',
    url: '/api/v1/admin/support/tickets',
    headers: { authorization: `Bearer ${adminToken}` },
    payload: {
      companyId: memberPending.user.companyId,
      category: 'PARTNER_COMPLIANCE',
      priority: 'URGENT',
      status: 'OPEN',
      subject: `Admin compliance check ${suffix}`,
      description: 'Admin opened compliance verification ticket for annual GMP audit.',
      referenceCode: `AUD-${suffix}`,
    },
  });
  assert.equal(adminCreateTicketRes.statusCode, 201);
  const adminCreatedTicket = adminCreateTicketRes.json<{ data: AdminSupportTicketItem }>().data;
  assert.equal(adminCreatedTicket.userName, 'Admin');
  assert.equal(adminCreatedTicket.createdByAdmin, true);
  assert.equal(adminCreatedTicket.companyId, memberPending.user.companyId);

  const adminResolveTicketRes = await app.inject({
    method: 'PATCH',
    url: `/api/v1/admin/support/tickets/${ticketId}`,
    headers: { authorization: `Bearer ${adminToken}` },
    payload: { status: 'RESOLVED', latestResponse: 'GST invoice issued and sent to primary email.' },
  });
  assert.equal(adminResolveTicketRes.statusCode, 200);
  assert.equal(
    adminResolveTicketRes.json<{ data: AdminSupportTicketItem }>().data.status,
    'RESOLVED',
  );

  // 4. Platform audit logs include admin approval action
  const logsRes = await app.inject({
    method: 'GET',
    url: `/api/v1/admin/audit-logs?companyId=${encodeURIComponent(memberPending.user.companyId)}`,
    headers: { authorization: `Bearer ${adminToken}` },
  });
  assert.equal(logsRes.statusCode, 200);
  const logs = logsRes.json<{ data: AdminAuditLogItem[] }>().data;
  assert.ok(logs.some((l) => l.action === 'ACCOUNT_STATUS_ACTIVE'));

  // 5. Maximum 1 admin allowed: GET /admin/exists -> true, POST /admin/create -> 409 CONFLICT
  const existsRes = await app.inject({
    method: 'GET',
    url: '/api/v1/admin/exists',
  });
  assert.equal(existsRes.statusCode, 200);
  assert.equal(existsRes.json<{ exists: boolean }>().exists, true);

  const duplicateAdminRes = await app.inject({
    method: 'POST',
    url: '/api/v1/admin/create',
    payload: {
      email: `second_admin_${suffix}@sofons.com`,
      password: 'Password123',
    },
  });
  assert.equal(duplicateAdminRes.statusCode, 409);
  assert.equal(duplicateAdminRes.json<ProblemDetails>().code, 'CONFLICT');

  // 6. Admin can change password via POST /api/v1/admin/change-password
  const wrongPwRes = await app.inject({
    method: 'POST',
    url: '/api/v1/admin/change-password',
    headers: { authorization: `Bearer ${adminToken}` },
    payload: { currentPassword: 'WrongPassword1', newPassword: 'NewPassword123' },
  });
  assert.equal(wrongPwRes.statusCode, 400);

  const changePwRes = await app.inject({
    method: 'POST',
    url: '/api/v1/admin/change-password',
    headers: { authorization: `Bearer ${adminToken}` },
    payload: { currentPassword: 'Password123', newPassword: 'NewPassword123' },
  });
  assert.equal(changePwRes.statusCode, 200);

  const oldPwLoginRes = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/login',
    payload: { email: adminEmail, password: 'Password123' },
  });
  assert.equal(oldPwLoginRes.statusCode, 401);

  const newPwLoginRes = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/login',
    payload: { email: adminEmail, password: 'NewPassword123' },
  });
  assert.equal(newPwLoginRes.statusCode, 200);
});
