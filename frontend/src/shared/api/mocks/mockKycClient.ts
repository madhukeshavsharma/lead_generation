import { authGateway } from '@/shared/api/authGateway';
import type { KycGateway } from '@/shared/api/httpKycClient';
import type {
  AdminKycQueueItem,
  CompanyKycStatus,
  KycDocumentReviewResult,
  ReviewKycDocumentPayload,
  SubmitKycPayload,
  VerifyCompanyPayload,
} from '@/shared/contracts/kyc';

const STORAGE_KEY = 'sofons_mock_kyc_v1';

interface MockKycState {
  verified: boolean;
  kycStatus: string;
  docReviews: Record<
    string,
    { status: 'PENDING' | 'VERIFIED' | 'REJECTED'; notes: string; reviewedAt: string | null }
  >;
  queue: AdminKycQueueItem[];
}

function readState(): MockKycState {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial: MockKycState = {
        verified: false,
        kycStatus: 'UNSUBMITTED',
        docReviews: {},
        queue: [
          {
            companyId: 'cmp_basel_pharma_01',
            companyName: 'Basel Pharma AG',
            country: 'Germany',
            verified: false,
            kycStatus: 'PENDING_REVIEW',
            updatedAt: new Date(Date.now() - 45 * 60_000).toISOString(),
          },
          {
            companyId: 'cmp_deccan_api_04',
            companyName: 'Deccan API Formulations',
            country: 'India',
            verified: true,
            kycStatus: 'VERIFIED',
            updatedAt: new Date(Date.now() - 3 * 3600_000).toISOString(),
          },
        ],
      };
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    return JSON.parse(raw) as MockKycState;
  } catch {
    return { verified: false, kycStatus: 'UNSUBMITTED', docReviews: {}, queue: [] };
  }
}

function writeState(state: MockKycState): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Ignore storage quota issues
  }
}

export const mockKycClient: KycGateway = {
  async getKycStatus(): Promise<CompanyKycStatus> {
    const profile = await authGateway.getProfile();
    const state = readState();
    const docs = (profile.businessDetails?.documents ?? []).map((doc) => {
      const review = state.docReviews[doc.id];
      return {
        id: doc.id,
        docType: doc.docType,
        fileName: doc.fileName,
        certificateNumber: doc.certificateNumber,
        expiryDate: doc.expiryDate,
        verificationStatus: review?.status ?? 'PENDING',
        reviewNotes: review?.notes ?? '',
        reviewedAt: review?.reviewedAt ?? null,
        uploadedAt: doc.uploadedAt,
      };
    });

    return {
      companyId: profile.companyId,
      companyName: profile.companyName,
      verified: state.verified,
      kycStatus: state.kycStatus,
      documents: docs,
    };
  },

  async submitKyc(payload: SubmitKycPayload): Promise<CompanyKycStatus> {
    const profile = await authGateway.getProfile();
    const docs = profile.businessDetails?.documents ?? [];
    if (docs.length === 0) {
      throw new Error(
        'Upload at least one compliance document (WHO-GMP, COA, MSDS, or Drug License) before submitting KYC.',
      );
    }

    const state = readState();
    state.kycStatus = 'PENDING_REVIEW';
    if (payload.notes && docs[0]) {
      state.docReviews[docs[0].id] = {
        status: state.docReviews[docs[0].id]?.status ?? 'PENDING',
        notes: payload.notes,
        reviewedAt: state.docReviews[docs[0].id]?.reviewedAt ?? null,
      };
    }
    const existingIdx = state.queue.findIndex((q) => q.companyId === profile.companyId);
    const entry: AdminKycQueueItem = {
      companyId: profile.companyId,
      companyName: profile.companyName,
      country: profile.country ?? 'India',
      verified: state.verified,
      kycStatus: 'PENDING_REVIEW',
      updatedAt: new Date().toISOString(),
    };
    if (existingIdx >= 0) {
      state.queue[existingIdx] = entry;
    } else {
      state.queue.unshift(entry);
    }
    writeState(state);
    return this.getKycStatus();
  },

  async listAdminKycQueue(): Promise<AdminKycQueueItem[]> {
    const state = readState();
    return state.queue;
  },

  async reviewDocument(
    companyId: string,
    docId: string,
    payload: ReviewKycDocumentPayload,
  ): Promise<KycDocumentReviewResult> {
    const state = readState();
    const now = new Date().toISOString();
    state.docReviews[docId] = {
      status: payload.status,
      notes: payload.notes ?? '',
      reviewedAt: now,
    };
    writeState(state);
    return {
      id: docId,
      companyId,
      verificationStatus: payload.status,
      reviewNotes: payload.notes ?? '',
      reviewedAt: now,
    };
  },

  async verifyCompany(
    companyId: string,
    payload: VerifyCompanyPayload,
  ): Promise<CompanyKycStatus> {
    const state = readState();
    const nextStatus = payload.verified ? 'VERIFIED' : 'REJECTED';
    const profile = await authGateway.getProfile();
    if (companyId === profile.companyId) {
      state.verified = payload.verified;
      state.kycStatus = nextStatus;
    }
    state.queue = state.queue.map((item) =>
      item.companyId === companyId
        ? {
            ...item,
            verified: payload.verified,
            kycStatus: nextStatus,
            updatedAt: new Date().toISOString(),
          }
        : item,
    );
    writeState(state);
    return this.getKycStatus();
  },
};
