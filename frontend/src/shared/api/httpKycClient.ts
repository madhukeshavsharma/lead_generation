import { requestJson } from '@/shared/api/httpClient';
import type {
  AdminKycQueueItem,
  CompanyKycStatus,
  KycDocumentReviewResult,
  ReviewKycDocumentPayload,
  SubmitKycPayload,
  VerifyCompanyPayload,
} from '@/shared/contracts/kyc';

export interface KycGateway {
  getKycStatus(): Promise<CompanyKycStatus>;
  submitKyc(payload: SubmitKycPayload): Promise<CompanyKycStatus>;
  listAdminKycQueue(): Promise<AdminKycQueueItem[]>;
  reviewDocument(
    companyId: string,
    docId: string,
    payload: ReviewKycDocumentPayload,
  ): Promise<KycDocumentReviewResult>;
  verifyCompany(companyId: string, payload: VerifyCompanyPayload): Promise<CompanyKycStatus>;
}

export const httpKycClient: KycGateway = {
  async getKycStatus(): Promise<CompanyKycStatus> {
    const res = await requestJson<{ data: CompanyKycStatus }>('/kyc/status', {
      method: 'GET',
      auth: true,
    });
    return res.data;
  },

  async submitKyc(payload: SubmitKycPayload): Promise<CompanyKycStatus> {
    const res = await requestJson<{ data: CompanyKycStatus }>('/kyc/submit', {
      method: 'POST',
      body: payload,
      auth: true,
    });
    return res.data;
  },

  async listAdminKycQueue(): Promise<AdminKycQueueItem[]> {
    const res = await requestJson<{ data: AdminKycQueueItem[] }>('/admin/kyc/queue', {
      method: 'GET',
      auth: true,
    });
    return res.data;
  },

  async reviewDocument(
    companyId: string,
    docId: string,
    payload: ReviewKycDocumentPayload,
  ): Promise<KycDocumentReviewResult> {
    const res = await requestJson<{ data: KycDocumentReviewResult }>(
      `/admin/kyc/documents/${encodeURIComponent(companyId)}/${encodeURIComponent(docId)}`,
      {
        method: 'PATCH',
        body: payload,
        auth: true,
      },
    );
    return res.data;
  },

  async verifyCompany(
    companyId: string,
    payload: VerifyCompanyPayload,
  ): Promise<CompanyKycStatus> {
    const res = await requestJson<{ data: CompanyKycStatus }>(
      `/admin/kyc/companies/${encodeURIComponent(companyId)}/verify`,
      {
        method: 'PATCH',
        body: payload,
        auth: true,
      },
    );
    return res.data;
  },
};
