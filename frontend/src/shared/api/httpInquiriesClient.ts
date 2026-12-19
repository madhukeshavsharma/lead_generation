import { requestJson } from '@/shared/api/httpClient';
import type {
  CreateInquiryPayload,
  DealStatus,
  InquiryDecision,
  InquiryReportReason,
  TradeInquiry,
} from '@/shared/contracts/inquiries';

export interface InquiriesGateway {
  listInquiries(): Promise<TradeInquiry[]>;
  createInquiry(payload: CreateInquiryPayload): Promise<TradeInquiry>;
  replyToInquiry(id: string, body: string): Promise<TradeInquiry>;
  markInquiryRead(id: string): Promise<TradeInquiry>;
  updateDealStatus(id: string, dealStatus: DealStatus): Promise<TradeInquiry>;
  setResponseDecision(
    id: string,
    decision: Exclude<InquiryDecision, 'PENDING'>,
  ): Promise<TradeInquiry>;
  setBlocked(id: string, blocked: boolean): Promise<TradeInquiry>;
  reportUser(id: string, reason: InquiryReportReason): Promise<TradeInquiry>;
  unlockContactDetails(id: string): Promise<TradeInquiry>;
}

export const httpInquiriesClient: InquiriesGateway = {
  async listInquiries(): Promise<TradeInquiry[]> {
    const res = await requestJson<{ data: TradeInquiry[] }>('/inquiries', {
      method: 'GET',
      auth: true,
    });
    return res.data;
  },

  async createInquiry(payload: CreateInquiryPayload): Promise<TradeInquiry> {
    const res = await requestJson<{ data: TradeInquiry }>('/inquiries', {
      method: 'POST',
      body: payload,
      auth: true,
    });
    return res.data;
  },

  async replyToInquiry(id: string, body: string): Promise<TradeInquiry> {
    const res = await requestJson<{ data: TradeInquiry }>(
      `/inquiries/${encodeURIComponent(id)}/replies`,
      {
        method: 'POST',
        body: { body },
        auth: true,
      },
    );
    return res.data;
  },

  async markInquiryRead(id: string): Promise<TradeInquiry> {
    const res = await requestJson<{ data: TradeInquiry }>(
      `/inquiries/${encodeURIComponent(id)}/read`,
      {
        method: 'PATCH',
        auth: true,
      },
    );
    return res.data;
  },

  async updateDealStatus(id: string, dealStatus: DealStatus): Promise<TradeInquiry> {
    const res = await requestJson<{ data: TradeInquiry }>(
      `/inquiries/${encodeURIComponent(id)}/deal-status`,
      {
        method: 'PATCH',
        body: { dealStatus },
        auth: true,
      },
    );
    return res.data;
  },

  async setResponseDecision(
    id: string,
    decision: Exclude<InquiryDecision, 'PENDING'>,
  ): Promise<TradeInquiry> {
    const res = await requestJson<{ data: TradeInquiry }>(
      `/inquiries/${encodeURIComponent(id)}/decision`,
      {
        method: 'PATCH',
        body: { decision },
        auth: true,
      },
    );
    return res.data;
  },

  async setBlocked(id: string, blocked: boolean): Promise<TradeInquiry> {
    const res = await requestJson<{ data: TradeInquiry }>(
      `/inquiries/${encodeURIComponent(id)}/block`,
      {
        method: 'PATCH',
        body: { blocked },
        auth: true,
      },
    );
    return res.data;
  },

  async reportUser(id: string, reason: InquiryReportReason): Promise<TradeInquiry> {
    const res = await requestJson<{ data: TradeInquiry }>(
      `/inquiries/${encodeURIComponent(id)}/report`,
      {
        method: 'POST',
        body: { reason },
        auth: true,
      },
    );
    return res.data;
  },

  async unlockContactDetails(id: string): Promise<TradeInquiry> {
    const res = await requestJson<{ data: TradeInquiry }>(
      `/inquiries/${encodeURIComponent(id)}/unlock-contact`,
      {
        method: 'POST',
        auth: true,
      },
    );
    return res.data;
  },
};
