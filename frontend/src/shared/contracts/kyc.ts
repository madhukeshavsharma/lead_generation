export type VerificationStatus = 'PENDING' | 'VERIFIED' | 'REJECTED';

export interface KycDocumentStatusItem {
  id: string;
  docType: string;
  fileName: string;
  certificateNumber: string;
  expiryDate: string;
  verificationStatus: VerificationStatus;
  reviewNotes: string;
  reviewedAt: string | null;
  uploadedAt: string;
}

export interface CompanyKycStatus {
  companyId: string;
  companyName: string;
  verified: boolean;
  kycStatus: string;
  documents: KycDocumentStatusItem[];
}

export interface AdminKycQueueItem {
  companyId: string;
  companyName: string;
  country: string | null;
  verified: boolean;
  kycStatus: string;
  updatedAt: string;
}

export interface KycDocumentReviewResult {
  id: string;
  companyId: string;
  verificationStatus: VerificationStatus;
  reviewNotes: string;
  reviewedAt: string | null;
}

export interface SubmitKycPayload {
  notes?: string;
}

export interface ReviewKycDocumentPayload {
  status: 'VERIFIED' | 'REJECTED';
  notes?: string;
}

export interface VerifyCompanyPayload {
  verified: boolean;
  notes?: string;
}
