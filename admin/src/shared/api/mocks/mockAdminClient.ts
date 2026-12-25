import type { AdminGateway } from '@/shared/api/httpAdminClient';
import { ApiRequestError, setAccessToken } from '@/shared/api/httpClient';
import type {
  AdminAccountSummary,
  AdminAuditLogItem,
  AdminCompanyDossier,
  AdminListingItem,
  AdminOverviewMetrics,
  AdminPublicContactItem,
  AdminReportedInquiryItem,
  AdminSupportTicketItem,
  CreateAdminSupportTicketPayload,
  SubscriptionSummary,
} from '@/shared/contracts/admin';
import type {
  AdminUserProfile,
  AuthSessionResponse,
  ChangePasswordPayload,
  LoginPayload,
  MessageResponse,
} from '@/shared/contracts/auth';

const STORAGE_KEY = 'sofons_admin_mock_v1';

interface MockAdminState {
  loggedIn: boolean;
  adminPassword?: string;
  adminEmail?: string;
  accounts: AdminCompanyDossier[];
  listings: AdminListingItem[];
  reports: AdminReportedInquiryItem[];
  tickets: AdminSupportTicketItem[];
  publicContacts: AdminPublicContactItem[];
  auditLogs: AdminAuditLogItem[];
}

function createAdminProfile(): AdminUserProfile {
  const now = new Date().toISOString();
  return {
    id: 'usr_admin_01',
    companyId: 'cmp_sofons_admin',
    fullName: 'Sofons Compliance Admin',
    email: 'admin@sofons.tech',
    phone: '+91 9522990120',
    companyName: 'zcel India LLP — Operations',
    role: 'ADMIN',
    emailVerified: true,
    createdAt: now,
    updatedAt: now,
  };
}

function createInitialState(): MockAdminState {
  const now = new Date().toISOString();
  return {
    loggedIn: false,
    accounts: [
      {
        companyId: 'cmp_pending_101',
        companyName: 'Vindhya Fine Chemicals Pvt Ltd',
        city: 'Hyderabad',
        country: 'India',
        verified: false,
        accountStatus: 'PENDING_VERIFICATION',
        kycStatus: 'PENDING_REVIEW',
        subscription: {
          accountStatus: 'PENDING_VERIFICATION',
          verified: false,
          tier: 'PENDING',
          planName: 'Pending Verification',
          buyerLeads: { limit: 0, remaining: 0, used: 0 },
          supplierLeads: { limit: 0, remaining: 0, used: 0 },
          companyContacts: { limit: 0, remaining: 0, used: 0 },
          companyViews: { limit: 0, remaining: 0, used: 0 },
          updatedAt: now,
        },
        primaryUserId: 'usr_pending_101',
        primaryUserName: 'Siddharth Rao',
        primaryUserEmail: 'siddharth@vindhyachem.in',
        primaryUserPhone: '+91 9849022110',
        documentCount: 1,
        productCount: 0,
        requirementCount: 0,
        createdAt: now,
        updatedAt: now,
        bio: 'Manufacturer of pharma intermediates and industrial solvents in Jeedimetla.',
        tradeRole: 'Manufacturer & Exporter',
        legalEntityType: 'Private Limited',
        yearEstablished: '2019',
        website: 'https://vindhyachem.in',
        gstVatNumber: '36AABCV4421N1Z2',
        cinRegistrationNo: 'U24230TG2019PTC131021',
        iecCode: 'AABCV4421N',
        dunsNumber: '65-110-4982',
        drugLicenseNo: 'Form 25 / TS-HYD-881',
        cdscoReachNumber: 'CDSCO-KSM-2026-441',
        plantAddress: 'Plot 18, IDA Jeedimetla, Hyderabad, Telangana, India',
        businessSegments: ['Chemical', 'APIs'],
        certifications: ['WHO-GMP', 'ISO 9001:2015'],
        pharmacopeiaGrades: ['USP', 'IP'],
        incoterms: ['FOB', 'CIF'],
        annualCapacity: '85 MT/year',
        cleanroomStandard: 'ISO Class 8 Cleanroom',
        packagingColdChain: '25 kg HDPE drums',
        primaryCasNumbers: '1115-70-4, 75-05-8',
        users: [
          {
            id: 'usr_pending_101',
            fullName: 'Siddharth Rao',
            email: 'siddharth@vindhyachem.in',
            phone: '+91 9849022110',
            role: 'MEMBER',
            emailVerified: false,
            createdAt: now,
          },
        ],
        documents: [
          {
            id: 'doc_vindhya_gmp',
            docType: 'GMP_CERTIFICATE',
            fileName: 'Vindhya_WHO_GMP_2026.pdf',
            mimeType: 'application/pdf',
            sizeBytes: 204800,
            certificateNumber: 'TS-GMP-2026-881',
            expiryDate: '2028-12-31',
            verificationStatus: 'PENDING',
            reviewNotes: '',
            reviewedAt: null,
            uploadedAt: now,
          },
        ],
      },
      {
        companyId: 'cmp_aurosynth_01',
        companyName: 'AuroSynth Chemicals & APIs Pvt Ltd',
        city: 'Bengaluru',
        country: 'India',
        verified: true,
        accountStatus: 'ACTIVE',
        kycStatus: 'VERIFIED',
        subscription: {
          accountStatus: 'ACTIVE',
          verified: true,
          tier: 'FREE',
          planName: 'Free Tier',
          buyerLeads: { limit: 10, remaining: 8, used: 2 },
          supplierLeads: { limit: 1, remaining: 1, used: 0 },
          companyContacts: { limit: 1, remaining: 1, used: 0 },
          companyViews: { limit: 0, remaining: 0, used: 0 },
          updatedAt: now,
        },
        primaryUserId: 'usr_demo_01',
        primaryUserName: 'Aarav Mehta',
        primaryUserEmail: 'aarav.mehta@aurosynth.sofons.tech',
        primaryUserPhone: '+91 9876543210',
        documentCount: 1,
        productCount: 3,
        requirementCount: 2,
        createdAt: now,
        updatedAt: now,
        bio: 'WHO-GMP & USDMF certified API supplier.',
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
        plantAddress: 'Peenya Industrial Area Phase II, Bengaluru, India',
        businessSegments: ['Chemical', 'APIs', 'Pharma'],
        certifications: ['WHO-GMP', 'USDMF', 'ISO 9001:2015'],
        pharmacopeiaGrades: ['USP', 'EP'],
        incoterms: ['FOB', 'CIF', 'DDP'],
        annualCapacity: '120 MT/year',
        cleanroomStandard: 'ISO Class 8',
        packagingColdChain: '25 kg HDPE drums',
        primaryCasNumbers: '1115-70-4, 344423-98-9',
        users: [
          {
            id: 'usr_demo_01',
            fullName: 'Aarav Mehta',
            email: 'aarav.mehta@aurosynth.sofons.tech',
            phone: '+91 9876543210',
            role: 'ADMIN',
            emailVerified: true,
            createdAt: now,
          },
        ],
        documents: [
          {
            id: 'doc_aurosynth_gmp',
            docType: 'GMP_CERTIFICATE',
            fileName: 'AuroSynth_WHO_GMP.pdf',
            mimeType: 'application/pdf',
            sizeBytes: 248320,
            certificateNumber: 'WHO-GMP/KA/2026/0419',
            expiryDate: '2028-03-31',
            verificationStatus: 'VERIFIED',
            reviewNotes: 'Approved by QA.',
            reviewedAt: now,
            uploadedAt: now,
          },
        ],
      },
    ],
    listings: [
      {
        id: 'prd_seed_01',
        kind: 'PRODUCT',
        companyId: 'cmp_aurosynth_01',
        companyName: 'AuroSynth Chemicals & APIs Pvt Ltd',
        title: 'Metformin Hydrochloride API (USP / EP)',
        code: 'API-MET-500',
        category: 'APIs',
        status: 'PUBLISHED',
        quantityLabel: 'MOQ 500 kg',
        location: 'India',
        updatedAt: now,
      },
      {
        id: 'req_seed_01',
        kind: 'REQUIREMENT',
        companyId: 'cmp_aurosynth_01',
        companyName: 'AuroSynth Chemicals & APIs Pvt Ltd',
        title: 'Atorvastatin Calcium Trihydrate API',
        code: 'RFQ-2026-014',
        category: 'APIs',
        status: 'OPEN',
        quantityLabel: '1,200 kg',
        location: 'Germany',
        updatedAt: now,
      },
    ],
    reports: [
      {
        id: 'inq_rep_01',
        referenceCode: 'INQ-2026-9012',
        subject: 'Dimethyl Sulfoxide (DMSO Pharma Grade)',
        category: 'Chemical',
        ownerCompanyId: 'cmp_aurosynth_01',
        ownerCompanyName: 'AuroSynth Chemicals & APIs Pvt Ltd',
        counterpartyCompanyId: 'cmp_pending_101',
        counterpartyCompanyName: 'Vindhya Fine Chemicals Pvt Ltd',
        isReported: true,
        isBlocked: true,
        reportReason: 'FAKE_DOCUMENTATION',
        dealStatus: 'ACTIVE',
        messageCount: 3,
        lastActivityAt: now,
      },
    ],
    tickets: [
      {
        id: 'tkt_seed_1',
        ticketNumber: 'TKT-2026-101',
        companyId: 'cmp_aurosynth_01',
        companyName: 'AuroSynth Chemicals & APIs Pvt Ltd',
        userId: 'usr_demo_01',
        userName: 'Aarav Mehta',
        userEmail: 'aarav.mehta@aurosynth.sofons.tech',
        userPhone: '+91 9876543210',
        category: 'SUBSCRIPTION_CREDITS',
        priority: 'HIGH',
        status: 'OPEN',
        subject: 'Need GST invoice for Growth Partner upgrade',
        description: 'Please issue tax invoice for our procurement finance team.',
        referenceCode: 'INV-8841',
        latestResponse: null,
        createdAt: now,
        updatedAt: now,
      },
    ],
    publicContacts: [
      {
        id: 'cnt_seed_1',
        referenceId: 'CNT-2026-1001',
        fullName: 'Vikram Desai',
        email: 'vikram@westernchem.in',
        companyName: 'Western Chem Lab Pvt Ltd',
        phone: '+91 9820011223',
        topic: 'SALES',
        message: 'Looking for an Enterprise API seat package for 4 sourcing buyers.',
        createdAt: now,
      },
    ],
    auditLogs: [
      {
        id: 'aud_seed_1',
        companyId: 'cmp_aurosynth_01',
        companyName: 'AuroSynth Chemicals & APIs Pvt Ltd',
        actorUserId: 'usr_admin_01',
        action: 'COMPANY_KYC_VERIFIED',
        targetType: 'COMPANY',
        targetId: 'cmp_aurosynth_01',
        metadata: { tier: 'FREE' },
        createdAt: now,
      },
    ],
  };
}

function readState(): MockAdminState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const init = createInitialState();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(init));
      return init;
    }
    return JSON.parse(raw) as MockAdminState;
  } catch {
    return createInitialState();
  }
}

function writeState(state: MockAdminState): void {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export const mockAdminClient: AdminGateway = {
  async checkAdminExists(): Promise<boolean> {
    return true;
  },

  async createAdmin(): Promise<{ user: AdminUserProfile; message: string }> {
    throw new ApiRequestError({
      type: 'https://api.sofons.tech/errors/CONFLICT',
      title: 'CONFLICT',
      status: 409,
      detail: 'An administrator account already exists. Maximum 1 admin account is allowed.',
      code: 'CONFLICT',
    });
  },

  async login(payload: LoginPayload): Promise<AuthSessionResponse> {
    const state = readState();
    const emailLower = payload.email.trim().toLowerCase();
    const expectedPassword = state.adminPassword ?? 'Password123';
    if (
      (emailLower !== 'admin@sofons.com' && emailLower !== 'admin@sofons.tech') ||
      payload.password !== expectedPassword
    ) {
      throw new ApiRequestError({
        type: 'https://api.sofons.tech/errors/UNAUTHORIZED',
        title: 'UNAUTHORIZED',
        status: 401,
        detail: 'Invalid admin credentials. (Demo: admin@sofons.com / Password123)',
        code: 'UNAUTHORIZED',
      });
    }
    state.loggedIn = true;
    writeState(state);
    const token = `mock_admin_jwt_${Date.now()}`;
    setAccessToken(token);
    return { accessToken: token, user: createAdminProfile() };
  },

  async refreshSession(): Promise<AuthSessionResponse | null> {
    const state = readState();
    if (!state.loggedIn) return null;
    const token = `mock_admin_jwt_${Date.now()}`;
    setAccessToken(token);
    return { accessToken: token, user: createAdminProfile() };
  },

  async logout(): Promise<void> {
    const state = readState();
    state.loggedIn = false;
    writeState(state);
    setAccessToken(null);
  },

  async changePassword(payload: ChangePasswordPayload): Promise<MessageResponse> {
    const state = readState();
    const current = state.adminPassword ?? 'Password123';
    if (payload.currentPassword !== current) {
      throw new ApiRequestError({
        type: 'https://api.sofons.tech/errors/VALIDATION_ERROR',
        title: 'Validation Failed',
        status: 400,
        detail: 'Current password is incorrect.',
        code: 'VALIDATION_ERROR',
      });
    }
    state.adminPassword = payload.newPassword;
    writeState(state);
    return { message: 'Password updated successfully.' };
  },

  async getOverview(): Promise<AdminOverviewMetrics> {
    const s = readState();
    return {
      totalCompanies: s.accounts.length,
      pendingVerificationCount: s.accounts.filter((a) => a.accountStatus === 'PENDING_VERIFICATION').length,
      activeCompaniesCount: s.accounts.filter((a) => a.accountStatus === 'ACTIVE').length,
      suspendedCompaniesCount: s.accounts.filter((a) => a.accountStatus === 'SUSPENDED').length,
      freeTierCount: s.accounts.filter((a) => a.subscription.tier === 'FREE').length,
      paidTierCount: s.accounts.filter((a) => ['STARTER', 'GROWTH', 'ENTERPRISE'].includes(a.subscription.tier)).length,
      publishedProductsCount: s.listings.filter((l) => l.kind === 'PRODUCT' && l.status === 'PUBLISHED').length,
      openRequirementsCount: s.listings.filter((l) => l.kind === 'REQUIREMENT' && l.status === 'OPEN').length,
      reportedInquiriesCount: s.reports.filter((r) => r.isReported).length,
      openSupportTicketsCount: s.tickets.filter((t) => t.status !== 'RESOLVED').length,
      publicContactsCount: (s.publicContacts ?? []).length,
    };
  },

  async listAccounts(params = {}): Promise<AdminAccountSummary[]> {
    const s = readState();
    const q = (params.q ?? '').trim().toLowerCase();
    return s.accounts.filter((acc) => {
      if (params.accountStatus && params.accountStatus !== 'ALL' && acc.accountStatus !== params.accountStatus) return false;
      if (params.tier && params.tier !== 'ALL' && acc.subscription.tier !== params.tier) return false;
      if (!q) return true;
      return (
        acc.companyId.toLowerCase().includes(q) ||
        acc.companyName.toLowerCase().includes(q) ||
        (acc.primaryUserEmail ?? '').toLowerCase().includes(q)
      );
    });
  },

  async getCompanyDossier(companyId: string): Promise<AdminCompanyDossier> {
    const s = readState();
    const found = s.accounts.find((a) => a.companyId === companyId);
    if (!found) {
      throw new ApiRequestError({
        type: 'https://api.sofons.tech/errors/NOT_FOUND',
        title: 'NOT_FOUND',
        status: 404,
        detail: 'Company not found.',
        code: 'NOT_FOUND',
      });
    }
    return found;
  },

  async updateAccountStatus(companyId, payload): Promise<AdminAccountSummary> {
    const s = readState();
    const target = s.accounts.find((a) => a.companyId === companyId);
    if (!target) throw new Error('Company not found');
    const now = new Date().toISOString();
    target.accountStatus = payload.accountStatus;
    target.verified = payload.accountStatus === 'ACTIVE';
    if (payload.accountStatus === 'ACTIVE' && target.subscription.tier === 'PENDING') {
      target.kycStatus = 'VERIFIED';
      target.subscription = {
        accountStatus: 'ACTIVE',
        verified: true,
        tier: 'FREE',
        planName: 'Free Tier',
        buyerLeads: { limit: 10, remaining: 10, used: 0 },
        supplierLeads: { limit: 1, remaining: 1, used: 0 },
        companyContacts: { limit: 1, remaining: 1, used: 0 },
        companyViews: { limit: 0, remaining: 0, used: 0 },
        updatedAt: now,
      };
    }
    target.subscription.accountStatus = payload.accountStatus;
    target.updatedAt = now;
    s.auditLogs.unshift({
      id: `aud_${Date.now()}`,
      companyId,
      companyName: target.companyName,
      actorUserId: 'usr_admin_01',
      action: `ACCOUNT_STATUS_${payload.accountStatus}`,
      targetType: 'COMPANY',
      targetId: companyId,
      metadata: { reason: payload.reason ?? '' },
      createdAt: now,
    });
    writeState(s);
    return target;
  },

  async reviewKycDocument({ companyId, docId, status, notes }): Promise<void> {
    const s = readState();
    const acc = s.accounts.find((a) => a.companyId === companyId);
    const doc = acc?.documents.find((d) => d.id === docId);
    if (doc) {
      doc.verificationStatus = status;
      doc.reviewNotes = notes;
      doc.reviewedAt = new Date().toISOString();
      writeState(s);
    }
  },

  async updateCompanySubscription(companyId, payload): Promise<SubscriptionSummary> {
    const s = readState();
    const acc = s.accounts.find((a) => a.companyId === companyId);
    if (!acc) throw new Error('Company not found');
    const now = new Date().toISOString();
    const tier = payload.tier ?? (acc.subscription.tier === 'PENDING' ? 'FREE' : acc.subscription.tier);
    const defaults =
      tier === 'STARTER'
        ? { b: 25, s: 10, c: 15, v: 10, name: 'Starter Trade' }
        : tier === 'GROWTH'
          ? { b: 100, s: 50, c: 75, v: 50, name: 'Growth Partner' }
          : tier === 'ENTERPRISE'
            ? { b: 500, s: 250, c: 300, v: 200, name: 'Enterprise Desk' }
            : { b: 10, s: 1, c: 1, v: 0, name: 'Free Tier' };
    acc.verified = payload.verified ?? true;
    acc.accountStatus = acc.verified ? 'ACTIVE' : 'PENDING_VERIFICATION';
    acc.subscription = {
      accountStatus: acc.accountStatus,
      verified: acc.verified,
      tier,
      planName: defaults.name,
      buyerLeads: { limit: payload.buyerLeads ?? defaults.b, remaining: payload.buyerLeads ?? defaults.b, used: 0 },
      supplierLeads: { limit: payload.supplierLeads ?? defaults.s, remaining: payload.supplierLeads ?? defaults.s, used: 0 },
      companyContacts: { limit: payload.companyContacts ?? defaults.c, remaining: payload.companyContacts ?? defaults.c, used: 0 },
      companyViews: { limit: payload.companyViews ?? defaults.v, remaining: payload.companyViews ?? defaults.v, used: 0 },
      updatedAt: now,
    };
    writeState(s);
    return acc.subscription;
  },

  async listListings(params = {}): Promise<AdminListingItem[]> {
    const s = readState();
    const q = (params.q ?? '').trim().toLowerCase();
    return s.listings.filter((item) => {
      if (params.kind && params.kind !== 'ALL' && item.kind !== params.kind) return false;
      if (params.category && params.category !== 'ALL' && item.category !== params.category) return false;
      if (!q) return true;
      return item.title.toLowerCase().includes(q) || item.code.toLowerCase().includes(q);
    });
  },

  async updateListingStatus(kind, id, payload): Promise<void> {
    const s = readState();
    const found = s.listings.find((l) => l.kind === kind && l.id === id);
    if (found) {
      found.status = payload.status;
      found.updatedAt = new Date().toISOString();
      writeState(s);
    }
  },

  async listReports(): Promise<AdminReportedInquiryItem[]> {
    return readState().reports;
  },

  async resolveReport(inquiryId, payload): Promise<void> {
    const s = readState();
    const rep = s.reports.find((r) => r.id === inquiryId);
    if (rep) {
      if (payload.action === 'DISMISS_REPORT') rep.isReported = false;
      if (payload.action === 'CLOSE_DEAL') {
        rep.isReported = false;
        rep.dealStatus = 'DEAL_DECLINED';
      }
      if (payload.action === 'SUSPEND_TARGET') {
        const target = s.accounts.find((a) => a.companyId === rep.counterpartyCompanyId);
        if (target) target.accountStatus = 'SUSPENDED';
      }
      writeState(s);
    }
  },

  async listSupportTickets(params = {}): Promise<AdminSupportTicketItem[]> {
    const q = (params.q ?? '').trim().toLowerCase();
    return readState().tickets.filter((t) => {
      if (params.status && params.status !== 'ALL' && t.status !== params.status) return false;
      if (params.priority && params.priority !== 'ALL' && t.priority !== params.priority) return false;
      if (params.category && params.category !== 'ALL' && t.category !== params.category) return false;
      if (!q) return true;
      return (
        t.ticketNumber.toLowerCase().includes(q) ||
        t.subject.toLowerCase().includes(q) ||
        t.companyName.toLowerCase().includes(q) ||
        t.userEmail.toLowerCase().includes(q) ||
        (t.userName ?? '').toLowerCase().includes(q)
      );
    });
  },

  async createSupportTicket(
    payload: CreateAdminSupportTicketPayload,
  ): Promise<AdminSupportTicketItem> {
    const s = readState();
    const now = new Date().toISOString();
    const targetAcc = payload.companyId
      ? s.accounts.find((a) => a.companyId === payload.companyId)
      : null;
    const item: AdminSupportTicketItem = {
      id: `tkt_${Date.now()}`,
      ticketNumber: `SUP-${new Date().getUTCFullYear()}-${Math.floor(1000 + Math.random() * 9000)}`,
      companyId: targetAcc?.companyId ?? 'cmp_sofons_admin',
      companyName: targetAcc?.companyName ?? 'zcel India LLP — Operations',
      userId: 'usr_admin_01',
      userName: 'Admin',
      userEmail: 'admin@sofons.com',
      userPhone: '+91 9522990120',
      category: payload.category,
      priority: payload.priority,
      status: payload.status ?? 'OPEN',
      subject: payload.subject.trim(),
      description: payload.description.trim(),
      referenceCode: payload.referenceCode?.trim() || null,
      latestResponse: targetAcc ? 'Support ticket created by Admin.' : null,
      createdByAdmin: true,
      createdAt: now,
      updatedAt: now,
    };
    s.tickets.unshift(item);
    writeState(s);
    return item;
  },

  async updateSupportTicket(ticketId, payload): Promise<AdminSupportTicketItem> {
    const s = readState();
    const tkt = s.tickets.find((t) => t.id === ticketId);
    if (!tkt) throw new Error('Ticket not found');
    tkt.status = payload.status;
    tkt.latestResponse = payload.latestResponse;
    tkt.updatedAt = new Date().toISOString();
    writeState(s);
    return tkt;
  },

  async listPublicContacts(params = {}): Promise<AdminPublicContactItem[]> {
    const q = (params.q ?? '').trim().toLowerCase();
    const contacts = readState().publicContacts ?? [];
    return contacts.filter((c) => {
      if (params.topic && params.topic !== 'ALL' && c.topic !== params.topic) return false;
      if (!q) return true;
      return (
        c.referenceId.toLowerCase().includes(q) ||
        c.fullName.toLowerCase().includes(q) ||
        c.email.toLowerCase().includes(q) ||
        (c.companyName ?? '').toLowerCase().includes(q) ||
        c.message.toLowerCase().includes(q)
      );
    });
  },

  async listAuditLogs(): Promise<AdminAuditLogItem[]> {
    return readState().auditLogs;
  },
};
