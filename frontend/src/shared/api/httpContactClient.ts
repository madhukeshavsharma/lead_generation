import { requestJson } from '@/shared/api/httpClient';
import type {
  ContactInquiryPayload,
  ContactInquiryResponse,
} from '@/shared/contracts/contact';

export interface ContactGateway {
  submitInquiry(payload: ContactInquiryPayload): Promise<ContactInquiryResponse>;
}

export const httpContactClient: ContactGateway = {
  async submitInquiry(payload: ContactInquiryPayload): Promise<ContactInquiryResponse> {
    return requestJson<ContactInquiryResponse>('/contact', {
      method: 'POST',
      body: payload,
    });
  },
};
