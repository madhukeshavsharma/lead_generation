export type AccountStatus = 'PENDING_VERIFICATION' | 'ACTIVE' | 'SUSPENDED';
export type SubscriptionTier = 'PENDING' | 'FREE' | 'STARTER' | 'GROWTH' | 'ENTERPRISE';
export type VerificationStatus = 'UNSUBMITTED' | 'PENDING' | 'PENDING_REVIEW' | 'VERIFIED' | 'REJECTED';

export interface QuotaCounter {
  limit: number;
  remaining: number;
  used: number;
}

export interface SubscriptionSummary {
  accountStatus: AccountStatus;
  verified: boolean;
  tier: SubscriptionTier;
  planName: string;
  buyerLeads: QuotaCounter;
  supplierLeads: QuotaCounter;
  companyContacts: QuotaCounter;
  companyViews: QuotaCounter;
  updatedAt: string;
}

export interface AdminOverviewMetrics {
  totalCompanies: number;
  pendingVerificationCount: number;
  activeCompaniesCount: number;
  suspendedCompaniesCount: number;
  freeTierCount: number;
  paidTierCount: number;
  publishedProductsCount: number;
  openRequirementsCount: number;
  reportedInquiriesCount: number;
  openSupportTicketsCount: number;
  publicContactsCount: number;
}

export interface AdminAccountSummary {
  companyId: string;
  companyName: string;
  city: string | null;
  country: string | null;
  verified: boolean;
  accountStatus: AccountStatus;
  kycStatus: string;
  subscription: SubscriptionSummary;
  primaryUserId: string | null;
  primaryUserName: string | null;
  primaryUserEmail: string | null;
  primaryUserPhone: string | null;
  documentCount: number;
  productCount: number;
  requirementCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface AdminCompanyDocumentItem {
  id: string;
  docType: string;
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  certificateNumber: string;
  expiryDate: string;
  verificationStatus: VerificationStatus;
  reviewNotes: string;
  reviewedAt: string | null;
  uploadedAt: string;
  dataUrl?: string;
}

export interface AdminCompanyDossier extends AdminAccountSummary {
  bio: string | null;
  tradeRole: string;
  legalEntityType: string;
  yearEstablished: string;
  website: string;
  gstVatNumber: string;
  cinRegistrationNo: string;
  iecCode: string;
  dunsNumber: string;
  drugLicenseNo: string;
  cdscoReachNumber: string;
  plantAddress: string;
  businessSegments: string[];
  certifications: string[];
  pharmacopeiaGrades: string[];
  incoterms: string[];
  annualCapacity: string;
  cleanroomStandard: string;
  packagingColdChain: string;
  primaryCasNumbers: string;
  users: Array<{
    id: string;
    fullName: string;
    email: string;
    phone: string | null;
    role: string;
    emailVerified: boolean;
    createdAt: string;
  }>;
  documents: AdminCompanyDocumentItem[];
}

export interface AdminListingItem {
  id: string;
  kind: 'PRODUCT' | 'REQUIREMENT';
  companyId: string;
  companyName: string;
  title: string;
  code: string;
  category: string;
  status: string;
  quantityLabel: string;
  location: string;
  updatedAt: string;
}

export interface AdminReportedInquiryItem {
  id: string;
  referenceCode: string;
  subject: string;
  category: string;
  ownerCompanyId: string;
  ownerCompanyName: string;
  counterpartyCompanyId: string;
  counterpartyCompanyName: string;
  isReported: boolean;
  isBlocked: boolean;
  reportReason: string | null;
  dealStatus: string;
  messageCount: number;
  lastActivityAt: string;
}

export interface AdminSupportTicketItem {
  id: string;
  ticketNumber: string;
  companyId: string;
  companyName: string;
  userId: string;
  userName: string;
  userEmail: string;
  userPhone: string | null;
  category: string;
  priority: string;
  status: 'OPEN' | 'IN_REVIEW' | 'RESOLVED';
  subject: string;
  description: string;
  referenceCode: string | null;
  latestResponse: string | null;
  createdByAdmin?: boolean;
  createdAt: string;
  updatedAt: string;
}

export interface CreateAdminSupportTicketPayload {
  companyId?: string;
  category:
    | 'SUBSCRIPTION_CREDITS'
    | 'ACCOUNT_VERIFICATION'
    | 'PARTNER_COMPLIANCE'
    | 'CATALOG_LEADS'
    | 'TECHNICAL_ISSUE';
  priority: 'NORMAL' | 'HIGH' | 'URGENT';
  status?: 'OPEN' | 'IN_REVIEW' | 'RESOLVED';
  subject: string;
  description: string;
  referenceCode?: string;
}

export interface AdminPublicContactItem {
  id: string;
  referenceId: string;
  fullName: string;
  email: string;
  companyName: string | null;
  phone: string | null;
  topic: string;
  message: string;
  createdAt: string;
}

export interface AdminAuditLogItem {
  id: string;
  companyId: string;
  companyName: string;
  actorUserId: string;
  action: string;
  targetType: string;
  targetId: string;
  metadata: Record<string, unknown>;
  createdAt: string;
}

export interface AdminSubscriptionUpdatePayload {
  verified?: boolean;
  tier?: Exclude<SubscriptionTier, 'PENDING'>;
  buyerLeads?: number;
  supplierLeads?: number;
  companyContacts?: number;
  companyViews?: number;
  notes?: string;
}
