import type { ContactGateway } from '@/shared/api/httpContactClient';
import type {
  ContactInquiryPayload,
  ContactInquiryResponse,
} from '@/shared/contracts/contact';

export const mockContactClient: ContactGateway = {
  async submitInquiry(payload: ContactInquiryPayload): Promise<ContactInquiryResponse> {
    await new Promise((resolve) => window.setTimeout(resolve, 300));
    const referenceId = `INQ-${Date.now().toString(36).toUpperCase()}`;
    void payload;
    return {
      referenceId,
      message: 'Thank you for reaching out. Our Sofons team will respond shortly.',
    };
  },
};
