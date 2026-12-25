import type { AuthGateway } from '@/shared/api/authGateway.types';
import { ApiRequestError, setAccessToken } from '@/shared/api/httpClient';
import type {
  AuthSessionResponse,
  BusinessDetails,
  BusinessDocument,
  ChangePasswordPayload,
  ForgotPasswordPayload,
  LoginPayload,
  MessageResponse,
  ResetPasswordPayload,
  SignupPayload,
  SignupResponse,
  UpdateProfilePayload,
  UploadProfileDocumentPayload,
  UserProfile,
} from '@/shared/contracts/auth';
import type { QuotaType } from '@/shared/contracts/common';
import {
  FREE_TIER_QUOTAS,
  SUBSCRIPTION_PLANS,
  type PaidSubscriptionTier,
  type SubscriptionSummary,
} from '@/shared/contracts/subscription';

/**
 * Isolated V1 Mock Adapter.
 * Delete `client/src/shared/api/mocks/` and set `VITE_USE_MOCK_API=false`
 * once the real Fastify backend V1 endpoints are ready.
 */

interface MockUserRecord extends UserProfile {
  password: string;
}

interface MockResetRecord {
  token: string;
  email: string;
  expiresAt: number;
}

interface MockDatabase {
  users: MockUserRecord[];
  activeUserId: string | null;
  resetTokens: MockResetRecord[];
}

const STORAGE_KEY = 'sofons_mock_v3_db';
const ALLOWED_BUSINESS_CATEGORIES = new Set(['Chemical', 'APIs', 'Pharma']);

function normalizeBusinessSegments(segments?: string[]): string[] {
  if (!segments || segments.length === 0) return [];
  const next = new Set<string>();
  for (const item of segments) {
    if (ALLOWED_BUSINESS_CATEGORIES.has(item)) {
      next.add(item);
    } else if (/api/i.test(item)) {
      next.add('APIs');
    } else if (/pharma|excipient|biologic|intermediate/i.test(item)) {
      next.add('Pharma');
    } else if (/chem|solvent|reagent/i.test(item)) {
      next.add('Chemical');
    }
  }
  return Array.from(next);
}

function createEmptyBusinessDetails(): BusinessDetails {
  return {
    tradeRole: 'Manufacturer & Exporter',
    legalEntityType: 'Private Limited',
    yearEstablished: '',
    website: '',
    gstVatNumber: '',
    cinRegistrationNo: '',
    iecCode: '',
    dunsNumber: '',
    drugLicenseNo: '',
    cdscoReachNumber: '',
    plantAddress: '',
    businessSegments: [],
    certifications: [],
    pharmacopeiaGrades: [],
    incoterms: [],
    annualCapacity: '',
    cleanroomStandard: '',
    packagingColdChain: '',
    primaryCasNumbers: '',
    documents: [],
  };
}

function createSubscriptionSummary(
  status: 'PENDING_VERIFICATION' | 'ACTIVE',
  now = new Date().toISOString(),
): SubscriptionSummary {
  if (status === 'PENDING_VERIFICATION') {
    return {
      accountStatus: 'PENDING_VERIFICATION',
      verified: false,
      tier: 'PENDING',
      planName: 'Pending Verification',
      buyerLeads: { limit: 0, remaining: 0, used: 0 },
      supplierLeads: { limit: 0, remaining: 0, used: 0 },
      companyContacts: { limit: 0, remaining: 0, used: 0 },
      companyViews: { limit: 0, remaining: 0, used: 0 },
      updatedAt: now,
    };
  }
  return {
    accountStatus: 'ACTIVE',
    verified: true,
    tier: 'FREE',
    planName: 'Free Tier',
    buyerLeads: { limit: FREE_TIER_QUOTAS.buyerLeads, remaining: FREE_TIER_QUOTAS.buyerLeads, used: 0 },
    supplierLeads: { limit: FREE_TIER_QUOTAS.supplierLeads, remaining: FREE_TIER_QUOTAS.supplierLeads, used: 0 },
    companyContacts: { limit: FREE_TIER_QUOTAS.companyContacts, remaining: FREE_TIER_QUOTAS.companyContacts, used: 0 },
    companyViews: { limit: FREE_TIER_QUOTAS.companyViews, remaining: FREE_TIER_QUOTAS.companyViews, used: 0 },
    updatedAt: now,
  };
}

function createInitialDb(): MockDatabase {
  const now = new Date().toISOString();
  return {
    users: [
      {
        id: 'usr_demo_01',
        companyId: 'cmp_aurosynth_01',
        fullName: 'Aarav Mehta',
        email: 'demo@sofons.tech',
        password: 'Password123',
        phone: '+91 9876543210',
        companyName: 'AuroSynth Chemicals & APIs Pvt Ltd',
        city: 'Bengaluru',
        country: 'India',
        bio: 'WHO-GMP & ISO 9001 certified API, pharma intermediate, and specialty chemical buyer & supplier.',
        emailVerified: true,
        role: 'ADMIN',
        accountStatus: 'ACTIVE',
        subscription: createSubscriptionSummary('ACTIVE', now),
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
          plantAddress: 'Plot 42, Peenya Industrial Area Phase II, Bengaluru, Karnataka 560058, India',
          businessSegments: ['Chemical', 'APIs', 'Pharma'],
          certifications: ['WHO-GMP', 'ISO 9001:2015', 'USDMF', 'REACH Registered'],
          pharmacopeiaGrades: ['USP', 'EP', 'BP', 'IP'],
          incoterms: ['FOB', 'CIF', 'DDP'],
          annualCapacity: '120 MT/year · Kg to Multi-Ton',
          cleanroomStandard: 'ISO Class 8 Cleanroom · SS316 & Glass-Lined Reactors',
          packagingColdChain: '25 kg HDPE & Fiber Drums, Amber Glass, 2-8 C Cold-Chain',
          primaryCasNumbers:
            '134523-03-8 (Atorvastatin Calcium), 1115-70-4 (Metformin HCl), 67-68-5 (DMSO)',
          documents: [
            {
              id: 'doc_seed_gmp',
              docType: 'GMP_CERTIFICATE',
              fileName: 'AuroSynth_WHO_GMP_Certificate.pdf',
              mimeType: 'application/pdf',
              sizeBytes: 248320,
              certificateNumber: 'WHO-GMP/KA/2026/0419',
              expiryDate: '2028-03-31',
              uploadedAt: now,
            },
            {
              id: 'doc_seed_coa',
              docType: 'COA',
              fileName: 'Atorvastatin_API_Sample_COA.pdf',
              mimeType: 'application/pdf',
              sizeBytes: 112640,
              certificateNumber: 'COA-2026-089',
              expiryDate: '2027-06-30',
              uploadedAt: now,
            },
          ],
        },
        createdAt: now,
        updatedAt: now,
      },
    ],
    activeUserId: null,
    resetTokens: [],
  };
}

function readDb(): MockDatabase {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = createInitialDb();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    const parsed = JSON.parse(raw) as MockDatabase;
    return {
      ...parsed,
      users: parsed.users.map((u) => {
        const accountStatus = u.accountStatus ?? 'ACTIVE';
        const subscription =
          u.subscription ??
          createSubscriptionSummary(
            accountStatus === 'PENDING_VERIFICATION' ? 'PENDING_VERIFICATION' : 'ACTIVE',
            u.updatedAt ?? new Date().toISOString(),
          );
        return {
          ...u,
          companyId: u.companyId ?? `cmp_${u.id.replace(/^usr_/, '')}`,
          accountStatus,
          subscription,
          businessDetails: u.businessDetails
            ? {
                ...u.businessDetails,
                businessSegments: normalizeBusinessSegments(u.businessDetails.businessSegments),
              }
            : createEmptyBusinessDetails(),
        };
      }),
    };
  } catch {
    return createInitialDb();
  }
}

function writeDb(db: MockDatabase): void {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
}

function toPublicUser(record: MockUserRecord): UserProfile {
  const { password: _ignored, ...profile } = record;
  void _ignored;
  return profile;
}

function delay(ms = 280): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function throwProblem(
  status: number,
  code: string,
  detail: string,
  quotaType?: QuotaType,
): never {
  throw new ApiRequestError({
    type: `https://api.sofons.tech/errors/${code}`,
    title: code,
    status,
    detail,
    code,
    ...(quotaType ? { quotaType } : {}),
  });
}

export function getMockActiveSubscription(): SubscriptionSummary {
  const db = readDb();
  const user = db.users.find((u) => u.id === db.activeUserId) ?? db.users[0];
  return user?.subscription ?? createSubscriptionSummary('ACTIVE');
}

export function consumeMockQuota(quotaType: QuotaType): void {
  const db = readDb();
  if (!db.activeUserId) return;
  const user = db.users.find((u) => u.id === db.activeUserId);
  if (!user) return;
  const sub = user.subscription ?? createSubscriptionSummary('ACTIVE');

  const checkAndDeduct = (
    counter: { limit: number; remaining: number; used: number },
    message: string,
  ) => {
    if (counter.remaining < 1) {
      throwProblem(403, 'QUOTA_EXCEEDED', message, quotaType);
    }
    return {
      limit: counter.limit,
      remaining: counter.remaining - 1,
      used: counter.used + 1,
    };
  };

  if (quotaType === 'BUYER_LEAD') {
    sub.buyerLeads = checkAndDeduct(
      sub.buyerLeads,
      'Your buyer lead limit is exhausted. Upgrade your subscription to post more buyer requirements.',
    );
  } else if (quotaType === 'SUPPLIER_LEAD') {
    sub.supplierLeads = checkAndDeduct(
      sub.supplierLeads,
      'Your supplier lead limit is exhausted. Upgrade your subscription to publish more supplier products.',
    );
  } else if (quotaType === 'COMPANY_CONTACT') {
    sub.companyContacts = checkAndDeduct(
      sub.companyContacts,
      'Your company contact limit is exhausted. Upgrade your subscription to contact more companies.',
    );
  } else {
    sub.companyViews = checkAndDeduct(
      sub.companyViews,
      'Your company view credits are exhausted. Upgrade your subscription to unlock company contact and profile details.',
    );
  }

  sub.updatedAt = new Date().toISOString();
  user.subscription = sub;
  writeDb(db);
}

export function upgradeMockSubscription(tier: PaidSubscriptionTier): SubscriptionSummary {
  const db = readDb();
  const user = db.users.find((u) => u.id === db.activeUserId);
  if (!user) {
    throwProblem(401, 'UNAUTHORIZED', 'Please sign in first.');
  }
  const plan = SUBSCRIPTION_PLANS.find((p) => p.tier === tier);
  if (!plan) {
    throwProblem(400, 'VALIDATION_ERROR', 'Unsupported subscription plan.');
  }

  const current = user.subscription ?? createSubscriptionSummary('ACTIVE');
  const updated: SubscriptionSummary = {
    accountStatus: 'ACTIVE',
    verified: true,
    tier: plan.tier,
    planName: plan.name,
    buyerLeads: {
      limit: current.buyerLeads.limit + plan.buyerLeads,
      remaining: current.buyerLeads.remaining + plan.buyerLeads,
      used: current.buyerLeads.used,
    },
    supplierLeads: {
      limit: current.supplierLeads.limit + plan.supplierLeads,
      remaining: current.supplierLeads.remaining + plan.supplierLeads,
      used: current.supplierLeads.used,
    },
    companyContacts: {
      limit: current.companyContacts.limit + plan.companyContacts,
      remaining: current.companyContacts.remaining + plan.companyContacts,
      used: current.companyContacts.used,
    },
    companyViews: {
      limit: current.companyViews.limit + plan.companyViews,
      remaining: current.companyViews.remaining + plan.companyViews,
      used: current.companyViews.used,
    },
    updatedAt: new Date().toISOString(),
  };

  user.subscription = updated;
  writeDb(db);
  return updated;
}

export const mockAuthClient: AuthGateway = {
  async signup(payload: SignupPayload): Promise<SignupResponse> {
    await delay();
    const db = readDb();
    const normalizedEmail = payload.email.toLowerCase();

    if (db.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      throwProblem(409, 'CONFLICT', 'An account with this email already exists.');
    }

    const now = new Date().toISOString();
    const newRecord: MockUserRecord = {
      id: `usr_${Date.now().toString(36)}`,
      companyId: `cmp_${Date.now().toString(36)}`,
      fullName: payload.fullName,
      email: normalizedEmail,
      password: payload.password,
      phone: payload.phone ?? null,
      companyName: payload.companyName,
      city: null,
      country: 'India',
      bio: null,
      emailVerified: false,
      accountStatus: 'PENDING_VERIFICATION',
      subscription: createSubscriptionSummary('PENDING_VERIFICATION', now),
      businessDetails: createEmptyBusinessDetails(),
      createdAt: now,
      updatedAt: now,
    };

    db.users.push(newRecord);
    writeDb(db);
    setAccessToken(null);

    return {
      pendingVerification: true,
      accountStatus: 'PENDING_VERIFICATION',
      message:
        'Account created and placed on hold until verified by our team. Once verified, you will automatically receive Free Tier access.',
      user: toPublicUser(newRecord),
    };
  },

  async login(payload: LoginPayload): Promise<AuthSessionResponse> {
    await delay();
    const db = readDb();
    const normalizedEmail = payload.email.toLowerCase();
    const user = db.users.find((u) => u.email.toLowerCase() === normalizedEmail);

    if (!user || user.password !== payload.password) {
      throwProblem(401, 'UNAUTHORIZED', 'Invalid email or password.');
    }
    if (user.accountStatus === 'PENDING_VERIFICATION') {
      throwProblem(
        403,
        'ACCOUNT_PENDING_VERIFICATION',
        'Your account is currently on hold pending verification by our team. Once verified, Free Tier access will activate automatically.',
      );
    }

    db.activeUserId = user.id;
    writeDb(db);

    const accessToken = `mock_jwt_${user.id}_${Date.now()}`;
    setAccessToken(accessToken);
    return { accessToken, user: toPublicUser(user) };
  },

  async refreshSession(): Promise<AuthSessionResponse | null> {
    await delay(120);
    const db = readDb();
    if (!db.activeUserId) {
      setAccessToken(null);
      return null;
    }
    const user = db.users.find((u) => u.id === db.activeUserId);
    if (!user) {
      db.activeUserId = null;
      writeDb(db);
      setAccessToken(null);
      return null;
    }
    const accessToken = `mock_jwt_${user.id}_${Date.now()}`;
    setAccessToken(accessToken);
    return { accessToken, user: toPublicUser(user) };
  },

  async logout(): Promise<void> {
    await delay(100);
    const db = readDb();
    db.activeUserId = null;
    writeDb(db);
    setAccessToken(null);
  },

  async forgotPassword(payload: ForgotPasswordPayload): Promise<MessageResponse> {
    await delay();
    const db = readDb();
    const normalizedEmail = payload.email.toLowerCase();
    const user = db.users.find((u) => u.email.toLowerCase() === normalizedEmail);

    let devResetToken: string | undefined;
    if (user) {
      devResetToken = `rst_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
      db.resetTokens = db.resetTokens.filter((item) => item.email !== normalizedEmail);
      db.resetTokens.push({
        token: devResetToken,
        email: normalizedEmail,
        expiresAt: Date.now() + 30 * 60 * 1000,
      });
      writeDb(db);
    }

    return {
      message:
        'If an account exists for that email, a password reset link has been sent.',
      ...(devResetToken ? { devResetToken } : {}),
    };
  },

  async resetPassword(payload: ResetPasswordPayload): Promise<MessageResponse> {
    await delay();
    const db = readDb();
    const record = db.resetTokens.find((item) => item.token === payload.token);

    if (!record || record.expiresAt < Date.now()) {
      throwProblem(400, 'VALIDATION_ERROR', 'Reset token is invalid or has expired.');
    }

    const user = db.users.find((u) => u.email.toLowerCase() === record.email);
    if (!user) {
      throwProblem(404, 'NOT_FOUND', 'Associated account was not found.');
    }

    user.password = payload.newPassword;
    user.updatedAt = new Date().toISOString();
    db.resetTokens = db.resetTokens.filter((item) => item.token !== payload.token);
    writeDb(db);

    return { message: 'Your password has been reset. You can now sign in.' };
  },

  async getProfile(): Promise<UserProfile> {
    await delay(150);
    const db = readDb();
    const user = db.users.find((u) => u.id === db.activeUserId);
    if (!user) {
      throwProblem(401, 'UNAUTHORIZED', 'Please sign in to view your profile.');
    }
    return toPublicUser(user);
  },

  async updateProfile(payload: UpdateProfilePayload): Promise<UserProfile> {
    await delay();
    const db = readDb();
    const user = db.users.find((u) => u.id === db.activeUserId);
    if (!user) {
      throwProblem(401, 'UNAUTHORIZED', 'Session expired. Please sign in again.');
    }

    user.fullName = payload.fullName;
    user.companyName = payload.companyName;
    if (payload.phone !== undefined) user.phone = payload.phone || null;
    if (payload.city !== undefined) user.city = payload.city || null;
    if (payload.country !== undefined) user.country = payload.country || null;
    if (payload.bio !== undefined) user.bio = payload.bio || null;
    if (payload.businessDetails !== undefined) user.businessDetails = payload.businessDetails;
    user.updatedAt = new Date().toISOString();

    writeDb(db);
    return toPublicUser(user);
  },

  async uploadDocument(payload: UploadProfileDocumentPayload): Promise<BusinessDocument> {
    await delay(180);
    const db = readDb();
    const user = db.users.find((u) => u.id === db.activeUserId);
    if (!user) {
      throwProblem(401, 'UNAUTHORIZED', 'Session expired. Please sign in again.');
    }

    const doc: BusinessDocument = {
      id: payload.id ?? `doc_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      docType: payload.docType,
      fileName: payload.fileName,
      mimeType: payload.mimeType || 'application/octet-stream',
      sizeBytes: payload.sizeBytes,
      certificateNumber: payload.certificateNumber ?? '',
      expiryDate: payload.expiryDate ?? '',
      uploadedAt: new Date().toISOString(),
      ...(payload.dataUrl ? { dataUrl: payload.dataUrl } : {}),
    };

    const existing = user.businessDetails ?? {
      tradeRole: 'Manufacturer & Exporter',
      legalEntityType: 'Private Limited',
      yearEstablished: '',
      website: '',
      gstVatNumber: '',
      cinRegistrationNo: '',
      iecCode: '',
      dunsNumber: '',
      drugLicenseNo: '',
      cdscoReachNumber: '',
      plantAddress: '',
      businessSegments: [],
      certifications: [],
      pharmacopeiaGrades: [],
      incoterms: [],
      annualCapacity: '',
      cleanroomStandard: '',
      packagingColdChain: '',
      primaryCasNumbers: '',
      documents: [],
    };

    user.businessDetails = {
      ...existing,
      documents: [doc, ...existing.documents],
    };
    user.updatedAt = new Date().toISOString();
    writeDb(db);
    return doc;
  },

  async deleteDocument(docId: string): Promise<void> {
    await delay(140);
    const db = readDb();
    const user = db.users.find((u) => u.id === db.activeUserId);
    if (!user) {
      throwProblem(401, 'UNAUTHORIZED', 'Session expired. Please sign in again.');
    }
    if (user.businessDetails) {
      user.businessDetails = {
        ...user.businessDetails,
        documents: user.businessDetails.documents.filter((doc) => doc.id !== docId),
      };
      user.updatedAt = new Date().toISOString();
      writeDb(db);
    }
  },

  async changePassword(payload: ChangePasswordPayload): Promise<MessageResponse> {
    await delay();
    const db = readDb();
    const user = db.users.find((u) => u.id === db.activeUserId);
    if (!user) {
      throwProblem(401, 'UNAUTHORIZED', 'Session expired. Please sign in again.');
    }
    if (user.password !== payload.currentPassword) {
      throwProblem(400, 'VALIDATION_ERROR', 'Current password is incorrect.');
    }
    user.password = payload.newPassword;
    user.updatedAt = new Date().toISOString();
    writeDb(db);
    return { message: 'Password updated successfully.' };
  },
};
