import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { eq } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../app.js';
import type {
  AuthSessionResponse,
  BusinessDocument,
  SignupPendingResponse,
} from '../contracts/auth.js';
import type { ProblemDetails } from '../contracts/common.js';
import type { AuditLogEntry, NotificationItem } from '../contracts/v5.js';
import { closeDatabase, getDb } from '../db/index.js';
import { companies, users } from '../db/schema.js';
import { resetRateLimiters } from '../shared/rateLimit.js';

let app: FastifyInstance;
const suffix = Date.now();

let memberToken = '';
let memberCompanyId = '';

let adminToken = '';
let adminUserId = '';
let adminCompanyId = '';

before(async () => {
  resetRateLimiters();
  app = await buildApp();

  const sMember = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/signup',
    payload: {
      fullName: 'Karthik Nair',
      email: `v5_member_${suffix}@sofons.tech`,
      companyName: 'Bengaluru BioFerment Pvt Ltd',
      password: 'Password123',
    },
  });
  assert.equal(sMember.statusCode, 201);
  const mSignup = sMember.json<SignupPendingResponse>();
  memberCompanyId = mSignup.user.companyId;

  const sAdmin = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/signup',
    payload: {
      fullName: 'Compliance Officer',
      email: `v5_admin_${suffix}@sofons.tech`,
      companyName: 'Sofons Compliance Ops',
      password: 'Password123',
    },
  });
  assert.equal(sAdmin.statusCode, 201);
  const aSignup = sAdmin.json<SignupPendingResponse>();
  adminUserId = aSignup.user.id;
  adminCompanyId = aSignup.user.companyId;

  const db = getDb()!;
  // Activate account login (accountStatus=ACTIVE) while leaving verified=false on member to test KYC approval flow
  await db
    .update(companies)
    .set({ accountStatus: 'ACTIVE', subscriptionTier: 'FREE' })
    .where(eq(companies.id, memberCompanyId));
  await db
    .update(companies)
    .set({ verified: true, accountStatus: 'ACTIVE', subscriptionTier: 'FREE' })
    .where(eq(companies.id, adminCompanyId));
  await db.update(users).set({ role: 'ADMIN' }).where(eq(users.id, adminUserId));

  const lMember = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/login',
    payload: { email: `v5_member_${suffix}@sofons.tech`, password: 'Password123' },
  });
  memberToken = lMember.json<AuthSessionResponse>().accessToken;

  const lAdmin = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/login',
    payload: { email: `v5_admin_${suffix}@sofons.tech`, password: 'Password123' },
  });
  adminToken = lAdmin.json<AuthSessionResponse>().accessToken;
});

after(async () => {
  const db = getDb();
  if (db) {
    if (memberCompanyId) await db.delete(companies).where(eq(companies.id, memberCompanyId));
    if (adminCompanyId) await db.delete(companies).where(eq(companies.id, adminCompanyId));
  }
  await app.close();
  await closeDatabase();
});

test('V5 Real-Time SSE Events, Notifications, KYC Compliance Workflow & Immutable Audit Logs', async () => {
  // 1. Submitting KYC without compliance documents fails with 400 VALIDATION_ERROR
  const emptySubmitRes = await app.inject({
    method: 'POST',
    url: '/api/v1/kyc/submit',
    headers: { authorization: `Bearer ${memberToken}` },
    payload: { notes: 'Please verify account.' },
  });
  assert.equal(emptySubmitRes.statusCode, 400);
  assert.equal(emptySubmitRes.json<ProblemDetails>().code, 'VALIDATION_ERROR');

  // 2. Upload GMP document & submit KYC
  const docRes = await app.inject({
    method: 'POST',
    url: '/api/v1/profile/documents',
    headers: { authorization: `Bearer ${memberToken}` },
    payload: {
      docType: 'GMP_CERTIFICATE',
      fileName: 'BioFerment_WHO_GMP.pdf',
      mimeType: 'application/pdf',
      sizeBytes: 4096,
      certificateNumber: 'WHO-GMP-2026-88',
      expiryDate: '2029-01-01',
    },
  });
  assert.equal(docRes.statusCode, 201);
  const uploadedDoc = docRes.json<{ document: BusinessDocument }>().document;

  const submitKycRes = await app.inject({
    method: 'POST',
    url: '/api/v1/kyc/submit',
    headers: { authorization: `Bearer ${memberToken}` },
    payload: { notes: 'Submitted WHO-GMP certificate for compliance audit.' },
  });
  assert.equal(submitKycRes.statusCode, 200);
  assert.equal(
    submitKycRes.json<{ data: { kycStatus: string } }>().data.kycStatus,
    'PENDING_REVIEW',
  );

  // 3. Regular MEMBER cannot access Admin KYC endpoints -> 403 FORBIDDEN
  const forbiddenQueueRes = await app.inject({
    method: 'GET',
    url: '/api/v1/admin/kyc/queue',
    headers: { authorization: `Bearer ${memberToken}` },
  });
  assert.equal(forbiddenQueueRes.statusCode, 403);

  const forbiddenVerifyRes = await app.inject({
    method: 'PATCH',
    url: `/api/v1/admin/kyc/companies/${memberCompanyId}/verify`,
    headers: { authorization: `Bearer ${memberToken}` },
    payload: { verified: true, notes: 'Self-approve attempt' },
  });
  assert.equal(forbiddenVerifyRes.statusCode, 403);

  // 4. Listen on live SSE (/api/v1/events) while Admin reviews document & verifies company
  const baseUrl = await app.listen({ port: 0, host: '127.0.0.1' });
  const abortController = new AbortController();
  const sseRes = await fetch(`${baseUrl}/api/v1/events`, {
    headers: { authorization: `Bearer ${memberToken}` },
    signal: abortController.signal,
  });
  assert.equal(sseRes.status, 200);
  assert.match(sseRes.headers.get('content-type') ?? '', /text\/event-stream/);

  const reader = sseRes.body!.getReader();
  const decoder = new TextDecoder();
  let sseBuffer = '';

  const readChunkUntil = async (needle: string, timeoutMs = 4000) => {
    const deadline = Date.now() + timeoutMs;
    while (!sseBuffer.includes(needle)) {
      if (Date.now() > deadline) {
        throw new Error(`Timed out waiting for SSE payload "${needle}". Received:\n${sseBuffer}`);
      }
      const { value, done } = await reader.read();
      if (done) break;
      sseBuffer += decoder.decode(value, { stream: true });
    }
  };

  await readChunkUntil('event: connected');

  // Admin checks queue, verifies document, and approves company KYC
  const queueRes = await app.inject({
    method: 'GET',
    url: '/api/v1/admin/kyc/queue',
    headers: { authorization: `Bearer ${adminToken}` },
  });
  assert.equal(queueRes.statusCode, 200);
  assert.ok(
    queueRes
      .json<{ data: Array<{ companyId: string }> }>()
      .data.some((c) => c.companyId === memberCompanyId),
  );

  const reviewDocRes = await app.inject({
    method: 'PATCH',
    url: `/api/v1/admin/kyc/documents/${memberCompanyId}/${uploadedDoc.id}`,
    headers: { authorization: `Bearer ${adminToken}` },
    payload: { status: 'VERIFIED', notes: 'WHO-GMP serial verified with issuer.' },
  });
  assert.equal(reviewDocRes.statusCode, 200);
  assert.equal(
    reviewDocRes.json<{ data: { verificationStatus: string } }>().data.verificationStatus,
    'VERIFIED',
  );

  const verifyCompanyRes = await app.inject({
    method: 'PATCH',
    url: `/api/v1/admin/kyc/companies/${memberCompanyId}/verify`,
    headers: { authorization: `Bearer ${adminToken}` },
    payload: { verified: true, notes: 'All compliance checks passed.' },
  });
  assert.equal(verifyCompanyRes.statusCode, 200);
  assert.equal(verifyCompanyRes.json<{ data: { verified: boolean } }>().data.verified, true);

  // SSE stream must receive real-time KYC_VERIFIED notification immediately!
  await readChunkUntil('event: notification');
  assert.ok(sseBuffer.includes('KYC_VERIFIED'));
  abortController.abort();

  // 5. Periodic /events JSON poll & Notifications REST API + Mark Read + Mark All Read
  const pollEventsRes = await app.inject({
    method: 'GET',
    url: '/api/v1/events',
    headers: {
      accept: 'application/json',
      authorization: `Bearer ${memberToken}`,
    },
  });
  assert.equal(pollEventsRes.statusCode, 200);
  const pollBody = pollEventsRes.json<{
    data: NotificationItem[];
    unreadCount: number;
    pollIntervalMs: number;
    serverTime: string;
  }>();
  assert.equal(pollBody.pollIntervalMs, 10 * 60 * 1000);
  assert.equal(pollBody.unreadCount, 1);
  assert.ok(pollBody.serverTime);

  const listNotifRes = await app.inject({
    method: 'GET',
    url: '/api/v1/notifications',
    headers: { authorization: `Bearer ${memberToken}` },
  });
  assert.equal(listNotifRes.statusCode, 200);
  const notifBody = listNotifRes.json<{ data: NotificationItem[]; unreadCount: number }>();
  assert.equal(notifBody.unreadCount, 1);
  const firstNotif = notifBody.data[0]!;
  assert.equal(firstNotif.kind, 'KYC_VERIFIED');

  // Cross-tenant cannot read/modify another company's notification
  const forbiddenNotifRes = await app.inject({
    method: 'PATCH',
    url: `/api/v1/notifications/${firstNotif.id}/read`,
    headers: { authorization: `Bearer ${adminToken}` },
  });
  assert.equal(forbiddenNotifRes.statusCode, 403);

  const readNotifRes = await app.inject({
    method: 'PATCH',
    url: `/api/v1/notifications/${firstNotif.id}/read`,
    headers: { authorization: `Bearer ${memberToken}` },
  });
  assert.equal(readNotifRes.statusCode, 200);
  assert.equal(readNotifRes.json<{ data: NotificationItem }>().data.isRead, true);

  const readAllRes = await app.inject({
    method: 'PATCH',
    url: '/api/v1/notifications/read-all',
    headers: { authorization: `Bearer ${memberToken}` },
  });
  assert.equal(readAllRes.statusCode, 200);
  assert.equal(readAllRes.json<{ updatedCount: number }>().updatedCount, 0);

  // 6. Immutable Audit Logs include full KYC audit trail for member company
  const auditRes = await app.inject({
    method: 'GET',
    url: '/api/v1/audit-logs',
    headers: { authorization: `Bearer ${memberToken}` },
  });
  assert.equal(auditRes.statusCode, 200);
  const actions = auditRes.json<{ data: AuditLogEntry[] }>().data.map((a) => a.action);
  assert.ok(actions.includes('KYC_SUBMITTED'));
  assert.ok(actions.includes('KYC_DOCUMENT_REVIEWED'));
  assert.ok(actions.includes('COMPANY_KYC_VERIFIED'));
});
