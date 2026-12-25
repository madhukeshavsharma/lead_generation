import assert from 'node:assert/strict';
import { after, before, test } from 'node:test';
import { eq } from 'drizzle-orm';
import type { FastifyInstance } from 'fastify';
import { buildApp } from '../app.js';
import type {
  AuthSessionResponse,
  MessageResponse,
  SignupPendingResponse,
  UserProfile,
} from '../contracts/auth.js';
import type { ProblemDetails } from '../contracts/common.js';
import type { ContactInquiryResponse } from '../contracts/contact.js';
import { closeDatabase, getDb } from '../db/index.js';
import { companies, publicContactSubmissions, users } from '../db/schema.js';
import { resetRateLimiters } from '../shared/rateLimit.js';

let app: FastifyInstance;

const TEST_EMAIL = `v1test_${Date.now()}@sofons.tech`;
const CONTACT_EMAIL = `contact_${Date.now()}@sofons.tech`;

function extractRefreshCookie(setCookieHeader: string | string[] | undefined): string {
  const list = Array.isArray(setCookieHeader)
    ? setCookieHeader
    : setCookieHeader
      ? [setCookieHeader]
      : [];
  const raw = list.find((item) => item.startsWith('sofons_refresh_token='));
  assert.ok(raw, 'Expected sofons_refresh_token Set-Cookie header');
  const firstSegment = raw.split(';')[0];
  assert.ok(firstSegment, 'Expected cookie key=value segment');
  return firstSegment;
}

before(async () => {
  resetRateLimiters();
  app = await buildApp();
});

after(async () => {
  const db = getDb();
  if (db) {
    const [u] = await db.select().from(users).where(eq(users.email, TEST_EMAIL)).limit(1);
    if (u) {
      await db.delete(companies).where(eq(companies.id, u.companyId));
    }
    await db
      .delete(publicContactSubmissions)
      .where(eq(publicContactSubmissions.email, CONTACT_EMAIL));
  }
  await app.close();
  await closeDatabase();
});

test('V1 Health & Readiness endpoints return ok/ready with PostgreSQL connected', async () => {
  const healthRes = await app.inject({ method: 'GET', url: '/api/v1/health' });
  assert.equal(healthRes.statusCode, 200);
  const healthBody = healthRes.json<{ status: string; service: string }>();
  assert.equal(healthBody.status, 'ok');
  assert.equal(healthBody.service, 'sofons-api');

  const readyRes = await app.inject({ method: 'GET', url: '/api/v1/ready' });
  assert.equal(readyRes.statusCode, 200);
  const readyBody = readyRes.json<{ status: string; checks: { database: string } }>();
  assert.equal(readyBody.status, 'ready');
  assert.equal(readyBody.checks.database, 'up');
});

test('V1 Public Contact Desk validates input and stores submission', async () => {
  const invalidRes = await app.inject({
    method: 'POST',
    url: '/api/v1/contact',
    payload: {
      fullName: 'A',
      email: 'not-an-email',
      topic: 'SALES',
      message: 'short',
    },
  });
  assert.equal(invalidRes.statusCode, 400);
  const errBody = invalidRes.json<ProblemDetails>();
  assert.equal(errBody.code, 'VALIDATION_ERROR');

  const validRes = await app.inject({
    method: 'POST',
    url: '/api/v1/contact',
    payload: {
      fullName: 'Dr. Kavita Rao',
      email: CONTACT_EMAIL,
      companyName: 'PharmaSupply India',
      phone: '+91 9811100000',
      topic: 'SALES',
      message: 'Need enterprise onboarding for WHO-GMP API supply.',
    },
  });
  assert.equal(validRes.statusCode, 201);
  const okBody = validRes.json<ContactInquiryResponse>();
  assert.match(okBody.referenceId, /^CNT-\d{4}-\d{4}$/);
});

test('V1 Signup, Duplicate Conflict, Verification Hold, Login, Profile, Business Details, Refresh Reuse Detection & Password Flows', async () => {
  // 1. Signup puts account on hold until verified (no active session tokens issued)
  const signupRes = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/signup',
    payload: {
      fullName: 'Aarav Mehta',
      email: TEST_EMAIL,
      companyName: 'AuroSynth Chemicals & APIs Pvt Ltd',
      phone: '+91 9876543210',
      password: 'Password123',
    },
  });
  assert.equal(signupRes.statusCode, 201);
  const signupPendingBody = signupRes.json<SignupPendingResponse>();
  assert.equal(signupPendingBody.pendingVerification, true);
  assert.equal(signupPendingBody.accountStatus, 'PENDING_VERIFICATION');
  assert.match(signupPendingBody.user.id, /^usr_/);
  assert.match(signupPendingBody.user.companyId, /^cmp_/);
  assert.equal(signupPendingBody.user.email, TEST_EMAIL);

  // Login while unverified is rejected with 403 ACCOUNT_PENDING_VERIFICATION
  const heldLoginRes = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/login',
    payload: { email: TEST_EMAIL, password: 'Password123' },
  });
  assert.equal(heldLoginRes.statusCode, 403);
  assert.equal(heldLoginRes.json<ProblemDetails>().code, 'ACCOUNT_PENDING_VERIFICATION');

  // Verify account in DB (simulating admin verification) -> next login provisions Free Tier
  const db = getDb()!;
  await db
    .update(companies)
    .set({ verified: true })
    .where(eq(companies.id, signupPendingBody.user.companyId));

  const verifiedLoginRes = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/login',
    payload: { email: TEST_EMAIL, password: 'Password123' },
  });
  assert.equal(verifiedLoginRes.statusCode, 200);
  const signupBody = verifiedLoginRes.json<AuthSessionResponse>();
  assert.ok(signupBody.accessToken.length > 20);
  assert.equal(signupBody.user.accountStatus, 'ACTIVE');
  assert.equal(signupBody.user.subscription?.tier, 'FREE');
  assert.equal(signupBody.user.subscription?.buyerLeads.remaining, 10);
  assert.equal(signupBody.user.subscription?.supplierLeads.remaining, 1);
  assert.equal(signupBody.user.subscription?.companyContacts.remaining, 1);
  assert.equal(signupBody.user.subscription?.companyViews.remaining, 0);
  const signupCookie = extractRefreshCookie(verifiedLoginRes.headers['set-cookie']);

  // 2. Duplicate Signup -> 409 CONFLICT
  const dupRes = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/signup',
    payload: {
      fullName: 'Aarav Mehta',
      email: TEST_EMAIL.toUpperCase(),
      companyName: 'Duplicate Pharma',
      password: 'Password123',
    },
  });
  assert.equal(dupRes.statusCode, 409);
  assert.equal(dupRes.json<ProblemDetails>().code, 'CONFLICT');

  // 3. Unauthenticated GET /profile -> 401
  const unauthProfileRes = await app.inject({ method: 'GET', url: '/api/v1/profile' });
  assert.equal(unauthProfileRes.statusCode, 401);

  // 4. Reject invalid business segment category ('Agrochemicals')
  const badCategoryRes = await app.inject({
    method: 'PATCH',
    url: '/api/v1/profile',
    headers: { authorization: `Bearer ${signupBody.accessToken}` },
    payload: {
      fullName: 'Aarav Mehta',
      companyName: 'AuroSynth Chemicals & APIs Pvt Ltd',
      businessDetails: {
        businessSegments: ['Agrochemicals'],
      },
    },
  });
  assert.equal(badCategoryRes.statusCode, 400);
  assert.equal(badCategoryRes.json<ProblemDetails>().code, 'VALIDATION_ERROR');

  // 5. Update Profile + Pharma & Chemical Business Details + Document Upload
  const updateRes = await app.inject({
    method: 'PATCH',
    url: '/api/v1/profile',
    headers: { authorization: `Bearer ${signupBody.accessToken}` },
    payload: {
      fullName: 'Aarav K. Mehta',
      companyName: 'AuroSynth APIs Pvt Ltd',
      phone: '+91 9522990120',
      city: 'Bengaluru',
      country: 'India',
      bio: 'WHO-GMP & USDMF certified API manufacturer.',
      businessDetails: {
        tradeRole: 'Manufacturer & Exporter',
        legalEntityType: 'Private Limited',
        yearEstablished: '2016',
        website: 'https://aurosynth.sofons.tech',
        gstVatNumber: '29AABCA1234F1Z5',
        cinRegistrationNo: 'U24230KA2016PTC091234',
        iecCode: 'AAACA1234F',
        dunsNumber: '65-042-8190',
        drugLicenseNo: 'Form 25 / KA-API-1048',
        cdscoReachNumber: 'CDSCO-API-2026-0881',
        plantAddress: 'Plot 42, Peenya Industrial Area, Bengaluru, India',
        businessSegments: ['Chemical', 'APIs', 'Pharma'],
        certifications: ['WHO-GMP', 'USDMF'],
        pharmacopeiaGrades: ['USP', 'EP'],
        incoterms: ['FOB', 'CIF'],
        annualCapacity: '120 MT/year',
        cleanroomStandard: 'ISO Class 8',
        packagingColdChain: '25 kg HDPE Drums, 2-8 C',
        primaryCasNumbers: '134523-03-8, 1115-70-4',
        documents: [
          {
            id: `doc_test_${Date.now()}`,
            docType: 'MSDS',
            fileName: 'DMSO_MSDS.pdf',
            mimeType: 'application/pdf',
            sizeBytes: 1204,
            certificateNumber: 'SDS-2026-01',
            expiryDate: '2028-01-01',
            uploadedAt: new Date().toISOString(),
            dataUrl: 'data:application/pdf;base64,JVBERi0xLjQK',
          },
        ],
      },
    },
  });
  assert.equal(updateRes.statusCode, 200);
  const updatedUser = updateRes.json<{ user: UserProfile }>().user;
  assert.equal(updatedUser.fullName, 'Aarav K. Mehta');
  assert.equal(updatedUser.businessDetails?.gstVatNumber, '29AABCA1234F1Z5');
  assert.deepEqual(updatedUser.businessDetails?.businessSegments, ['Chemical', 'APIs', 'Pharma']);
  assert.equal(updatedUser.businessDetails?.documents.length, 1);
  assert.equal(updatedUser.businessDetails?.documents[0]?.fileName, 'DMSO_MSDS.pdf');

  // 6. GET /profile confirms persistence
  const getProfileRes = await app.inject({
    method: 'GET',
    url: '/api/v1/profile',
    headers: { authorization: `Bearer ${signupBody.accessToken}` },
  });
  assert.equal(getProfileRes.statusCode, 200);
  assert.equal(getProfileRes.json<{ user: UserProfile }>().user.businessDetails?.drugLicenseNo, 'Form 25 / KA-API-1048');

  // 7. Refresh Session rotates cookie & detects reuse
  const refreshRes = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/refresh',
    headers: { cookie: signupCookie },
  });
  assert.equal(refreshRes.statusCode, 200);
  const rotatedCookie = extractRefreshCookie(refreshRes.headers['set-cookie']);
  assert.notEqual(rotatedCookie, signupCookie);

  // Reusing old signupCookie triggers family revocation -> 401
  const reuseRes = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/refresh',
    headers: { cookie: signupCookie },
  });
  assert.equal(reuseRes.statusCode, 401);

  // Rotated cookie is now also revoked because family was compromised!
  const revokedRotatedRes = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/refresh',
    headers: { cookie: rotatedCookie },
  });
  assert.equal(revokedRotatedRes.statusCode, 401);

  // 8. Login + Change Password
  const badLoginRes = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/login',
    payload: { email: TEST_EMAIL, password: 'WrongPassword1' },
  });
  assert.equal(badLoginRes.statusCode, 401);

  const loginRes = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/login',
    payload: { email: TEST_EMAIL, password: 'Password123' },
  });
  assert.equal(loginRes.statusCode, 200);
  const loginBody = loginRes.json<AuthSessionResponse>();
  const loginCookie = extractRefreshCookie(loginRes.headers['set-cookie']);

  const changePwRes = await app.inject({
    method: 'POST',
    url: '/api/v1/profile/change-password',
    headers: { authorization: `Bearer ${loginBody.accessToken}` },
    payload: { currentPassword: 'Password123', newPassword: 'NewPassword456' },
  });
  assert.equal(changePwRes.statusCode, 200);

  // 9. Forgot Password & Reset Password
  const forgotRes = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/forgot-password',
    payload: { email: TEST_EMAIL },
  });
  assert.equal(forgotRes.statusCode, 200);
  const resetToken = forgotRes.json<MessageResponse>().devResetToken;
  assert.ok(resetToken, 'Expected devResetToken in non-production test environment');

  const resetRes = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/reset-password',
    payload: { token: resetToken, newPassword: 'FinalPassword789' },
  });
  assert.equal(resetRes.statusCode, 200);

  // Login succeeds with reset password
  const finalLoginRes = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/login',
    payload: { email: TEST_EMAIL, password: 'FinalPassword789' },
  });
  assert.equal(finalLoginRes.statusCode, 200);

  // 10. Logout clears cookie
  const logoutRes = await app.inject({
    method: 'POST',
    url: '/api/v1/auth/logout',
    headers: { cookie: loginCookie },
  });
  assert.equal(logoutRes.statusCode, 204);
});
