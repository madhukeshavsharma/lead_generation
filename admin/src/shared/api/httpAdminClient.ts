import { ApiRequestError, requestJson, setAccessToken } from '@/shared/api/httpClient';
import type {
  AccountStatus,
  AdminAccountSummary,
  AdminAuditLogItem,
  AdminCompanyDossier,
  AdminListingItem,
  AdminOverviewMetrics,
  AdminPublicContactItem,
  AdminReportedInquiryItem,
  AdminSubscriptionUpdatePayload,
  AdminSupportTicketItem,
  CreateAdminSupportTicketPayload,
  SubscriptionSummary,
} from '@/shared/contracts/admin';
import type {
  AdminUserProfile,
  AuthSessionResponse,
  ChangePasswordPayload,
  CreateAdminPayload,
  LoginPayload,
  MessageResponse,
} from '@/shared/contracts/auth';

export interface AdminGateway {
  checkAdminExists(): Promise<boolean>;
  createAdmin(payload: CreateAdminPayload): Promise<{ user: AdminUserProfile; message: string }>;
  login(payload: LoginPayload): Promise<AuthSessionResponse>;
  refreshSession(): Promise<AuthSessionResponse | null>;
  logout(): Promise<void>;
  changePassword(payload: ChangePasswordPayload): Promise<MessageResponse>;
  getOverview(): Promise<AdminOverviewMetrics>;
  listAccounts(params?: {
    accountStatus?: 'ALL' | AccountStatus;
    tier?: string;
    q?: string;
  }): Promise<AdminAccountSummary[]>;
  getCompanyDossier(companyId: string): Promise<AdminCompanyDossier>;
  updateAccountStatus(
    companyId: string,
    payload: { accountStatus: AccountStatus; reason?: string },
  ): Promise<AdminAccountSummary>;
  reviewKycDocument(params: {
    companyId: string;
    docId: string;
    status: 'VERIFIED' | 'REJECTED';
    notes: string;
  }): Promise<void>;
  updateCompanySubscription(
    companyId: string,
    payload: AdminSubscriptionUpdatePayload,
  ): Promise<SubscriptionSummary>;
  listListings(params?: {
    kind?: 'ALL' | 'PRODUCT' | 'REQUIREMENT';
    category?: string;
    q?: string;
  }): Promise<AdminListingItem[]>;
  updateListingStatus(
    kind: 'PRODUCT' | 'REQUIREMENT',
    id: string,
    payload: { status: string; reason?: string },
  ): Promise<void>;
  listReports(): Promise<AdminReportedInquiryItem[]>;
  resolveReport(
    inquiryId: string,
    payload: { action: 'DISMISS_REPORT' | 'CLOSE_DEAL' | 'SUSPEND_TARGET'; notes?: string },
  ): Promise<void>;
  listSupportTickets(params?: {
    status?: 'ALL' | 'OPEN' | 'IN_REVIEW' | 'RESOLVED';
    priority?: 'ALL' | 'NORMAL' | 'HIGH' | 'URGENT';
    category?: string;
    q?: string;
  }): Promise<AdminSupportTicketItem[]>;
  createSupportTicket(payload: CreateAdminSupportTicketPayload): Promise<AdminSupportTicketItem>;
  updateSupportTicket(
    ticketId: string,
    payload: { status: 'OPEN' | 'IN_REVIEW' | 'RESOLVED'; latestResponse: string },
  ): Promise<AdminSupportTicketItem>;
  listPublicContacts(params?: { topic?: string; q?: string }): Promise<AdminPublicContactItem[]>;
  listAuditLogs(filters?: { companyId?: string; action?: string }): Promise<AdminAuditLogItem[]>;
}

function assertAdminSession(session: AuthSessionResponse): AuthSessionResponse {
  if (session.user.role !== 'ADMIN') {
    setAccessToken(null);
    throw new ApiRequestError({
      type: 'https://api.sofons.tech/errors/FORBIDDEN',
      title: 'Administrator Access Required',
      status: 403,
      detail: 'Only Sofons Administrator accounts can sign in to the Admin Portal.',
      code: 'FORBIDDEN',
    });
  }
  return session;
}

export const httpAdminClient: AdminGateway = {
  async checkAdminExists(): Promise<boolean> {
    const res = await requestJson<{ exists: boolean }>('/admin/exists', { method: 'GET' });
    return res.exists;
  },

  async createAdmin(
    payload: CreateAdminPayload,
  ): Promise<{ user: AdminUserProfile; message: string }> {
    return requestJson<{ user: AdminUserProfile; message: string }>('/admin/create', {
      method: 'POST',
      body: payload,
    });
  },

  async login(payload: LoginPayload): Promise<AuthSessionResponse> {
    const session = await requestJson<AuthSessionResponse>('/auth/login', {
      method: 'POST',
      body: payload,
    });
    setAccessToken(session.accessToken);
    try {
      assertAdminSession(session);
      // Verify backend admin RBAC gate directly as defense-in-depth
      await requestJson<{ data: AdminOverviewMetrics }>('/admin/overview', {
        method: 'GET',
        auth: true,
      });
      return session;
    } catch (err) {
      setAccessToken(null);
      await requestJson<void>('/auth/logout', { method: 'POST' }).catch(() => {});
      throw err;
    }
  },

  async refreshSession(): Promise<AuthSessionResponse | null> {
    try {
      const session = await requestJson<AuthSessionResponse>('/auth/refresh', {
        method: 'POST',
        retryOnUnauthorized: false,
      });
      if (session.user.role !== 'ADMIN') {
        setAccessToken(null);
        return null;
      }
      setAccessToken(session.accessToken);
      return session;
    } catch {
      setAccessToken(null);
      return null;
    }
  },

  async logout(): Promise<void> {
    try {
      await requestJson<void>('/auth/logout', { method: 'POST' });
    } finally {
      setAccessToken(null);
    }
  },

  async changePassword(payload: ChangePasswordPayload): Promise<MessageResponse> {
    return requestJson<MessageResponse>('/admin/change-password', {
      method: 'POST',
      body: payload,
      auth: true,
    });
  },

  async getOverview(): Promise<AdminOverviewMetrics> {
    const res = await requestJson<{ data: AdminOverviewMetrics }>('/admin/overview', {
      method: 'GET',
      auth: true,
    });
    return res.data;
  },

  async listAccounts(params = {}): Promise<AdminAccountSummary[]> {
    const query = new URLSearchParams();
    if (params.accountStatus) query.set('accountStatus', params.accountStatus);
    if (params.tier) query.set('tier', params.tier);
    if (params.q) query.set('q', params.q);
    const suffix = query.toString() ? `?${query.toString()}` : '';
    const res = await requestJson<{ data: AdminAccountSummary[] }>(`/admin/accounts${suffix}`, {
      method: 'GET',
      auth: true,
    });
    return res.data;
  },

  async getCompanyDossier(companyId: string): Promise<AdminCompanyDossier> {
    const res = await requestJson<{ data: AdminCompanyDossier }>(
      `/admin/accounts/${encodeURIComponent(companyId)}`,
      { method: 'GET', auth: true },
    );
    return res.data;
  },

  async updateAccountStatus(
    companyId: string,
    payload: { accountStatus: AccountStatus; reason?: string },
  ): Promise<AdminAccountSummary> {
    const res = await requestJson<{ data: AdminAccountSummary }>(
      `/admin/accounts/${encodeURIComponent(companyId)}/status`,
      { method: 'PATCH', body: payload, auth: true },
    );
    return res.data;
  },

  async reviewKycDocument(params: {
    companyId: string;
    docId: string;
    status: 'VERIFIED' | 'REJECTED';
    notes: string;
  }): Promise<void> {
    await requestJson(
      `/admin/kyc/documents/${encodeURIComponent(params.companyId)}/${encodeURIComponent(params.docId)}`,
      {
        method: 'PATCH',
        body: { status: params.status, notes: params.notes },
        auth: true,
      },
    );
  },

  async updateCompanySubscription(
    companyId: string,
    payload: AdminSubscriptionUpdatePayload,
  ): Promise<SubscriptionSummary> {
    const res = await requestJson<{ data: SubscriptionSummary }>(
      `/admin/subscriptions/${encodeURIComponent(companyId)}`,
      { method: 'PATCH', body: payload, auth: true },
    );
    return res.data;
  },

  async listListings(params = {}): Promise<AdminListingItem[]> {
    const query = new URLSearchParams();
    if (params.kind) query.set('kind', params.kind);
    if (params.category) query.set('category', params.category);
    if (params.q) query.set('q', params.q);
    const suffix = query.toString() ? `?${query.toString()}` : '';
    const res = await requestJson<{ data: AdminListingItem[] }>(`/admin/listings${suffix}`, {
      method: 'GET',
      auth: true,
    });
    return res.data;
  },

  async updateListingStatus(
    kind: 'PRODUCT' | 'REQUIREMENT',
    id: string,
    payload: { status: string; reason?: string },
  ): Promise<void> {
    await requestJson(
      `/admin/listings/${encodeURIComponent(kind)}/${encodeURIComponent(id)}/status`,
      { method: 'PATCH', body: payload, auth: true },
    );
  },

  async listReports(): Promise<AdminReportedInquiryItem[]> {
    const res = await requestJson<{ data: AdminReportedInquiryItem[] }>('/admin/moderation/reports', {
      method: 'GET',
      auth: true,
    });
    return res.data;
  },

  async resolveReport(
    inquiryId: string,
    payload: { action: 'DISMISS_REPORT' | 'CLOSE_DEAL' | 'SUSPEND_TARGET'; notes?: string },
  ): Promise<void> {
    await requestJson(`/admin/moderation/reports/${encodeURIComponent(inquiryId)}`, {
      method: 'PATCH',
      body: payload,
      auth: true,
    });
  },

  async listSupportTickets(params = {}): Promise<AdminSupportTicketItem[]> {
    const query = new URLSearchParams();
    if (params.status) query.set('status', params.status);
    if (params.priority) query.set('priority', params.priority);
    if (params.category) query.set('category', params.category);
    if (params.q) query.set('q', params.q);
    const suffix = query.toString() ? `?${query.toString()}` : '';
    const res = await requestJson<{ data: AdminSupportTicketItem[] }>(
      `/admin/support/tickets${suffix}`,
      { method: 'GET', auth: true },
    );
    return res.data;
  },

  async createSupportTicket(
    payload: CreateAdminSupportTicketPayload,
  ): Promise<AdminSupportTicketItem> {
    const res = await requestJson<{ data: AdminSupportTicketItem }>('/admin/support/tickets', {
      method: 'POST',
      body: payload,
      auth: true,
    });
    return res.data;
  },

  async updateSupportTicket(
    ticketId: string,
    payload: { status: 'OPEN' | 'IN_REVIEW' | 'RESOLVED'; latestResponse: string },
  ): Promise<AdminSupportTicketItem> {
    const res = await requestJson<{ data: AdminSupportTicketItem }>(
      `/admin/support/tickets/${encodeURIComponent(ticketId)}`,
      { method: 'PATCH', body: payload, auth: true },
    );
    return res.data;
  },

  async listPublicContacts(params = {}): Promise<AdminPublicContactItem[]> {
    const query = new URLSearchParams();
    if (params.topic) query.set('topic', params.topic);
    if (params.q) query.set('q', params.q);
    const suffix = query.toString() ? `?${query.toString()}` : '';
    const res = await requestJson<{ data: AdminPublicContactItem[] }>(
      `/admin/support/contacts${suffix}`,
      { method: 'GET', auth: true },
    );
    return res.data;
  },

  async listAuditLogs(filters = {}): Promise<AdminAuditLogItem[]> {
    const query = new URLSearchParams();
    if (filters.companyId) query.set('companyId', filters.companyId);
    if (filters.action) query.set('action', filters.action);
    const suffix = query.toString() ? `?${query.toString()}` : '';
    const res = await requestJson<{ data: AdminAuditLogItem[] }>(`/admin/audit-logs${suffix}`, {
      method: 'GET',
      auth: true,
    });
    return res.data;
  },
};
