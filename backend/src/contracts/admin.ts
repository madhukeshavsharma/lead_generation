import { z } from 'zod';
import { AccountStatusSchema, SubscriptionSummarySchema, SubscriptionTierSchema } from './subscription.js';
import { PasswordRuleSchema } from './auth.js';
import { SupportCategorySchema, SupportPrioritySchema } from './support.js';
import type { VerificationStatus } from './v5.js';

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
  accountStatus: z.infer<typeof AccountStatusSchema>;
  kycStatus: string;
  subscription: z.infer<typeof SubscriptionSummarySchema>;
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

export const AdminAccountsQuerySchema = z.object({
  accountStatus: z.enum(['ALL', 'PENDING_VERIFICATION', 'ACTIVE', 'SUSPENDED']).default('ALL'),
  tier: z.enum(['ALL', 'PENDING', 'FREE', 'STARTER', 'GROWTH', 'ENTERPRISE']).default('ALL'),
  q: z.string().trim().max(120).optional().default(''),
});

export const UpdateAdminAccountStatusSchema = z.object({
  accountStatus: AccountStatusSchema,
  reason: z.string().trim().max(300).optional().default(''),
});
export type UpdateAdminAccountStatusPayload = z.infer<typeof UpdateAdminAccountStatusSchema>;

export const AdminListingsQuerySchema = z.object({
  kind: z.enum(['ALL', 'PRODUCT', 'REQUIREMENT']).default('ALL'),
  category: z.enum(['ALL', 'Chemical', 'APIs', 'Pharma']).default('ALL'),
  q: z.string().trim().max(120).optional().default(''),
});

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

export const UpdateAdminListingStatusSchema = z.object({
  status: z.string().trim().min(2).max(24),
  reason: z.string().trim().max(300).optional().default(''),
});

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

export const ResolveAdminReportSchema = z.object({
  action: z.enum(['DISMISS_REPORT', 'CLOSE_DEAL', 'SUSPEND_TARGET']),
  notes: z.string().trim().max(300).optional().default(''),
});

export const AdminSupportTicketsQuerySchema = z.object({
  status: z.enum(['ALL', 'OPEN', 'IN_REVIEW', 'RESOLVED']).default('ALL'),
  priority: z.enum(['ALL', 'NORMAL', 'HIGH', 'URGENT']).default('ALL'),
  category: z
    .enum([
      'ALL',
      'SUBSCRIPTION_CREDITS',
      'ACCOUNT_VERIFICATION',
      'PARTNER_COMPLIANCE',
      'CATALOG_LEADS',
      'TECHNICAL_ISSUE',
    ])
    .default('ALL'),
  q: z.string().trim().max(120).optional().default(''),
});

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
  status: string;
  subject: string;
  description: string;
  referenceCode: string | null;
  latestResponse: string | null;
  createdByAdmin: boolean;
  createdAt: string;
  updatedAt: string;
}

export const CreateAdminSupportTicketSchema = z.object({
  companyId: z
    .string()
    .trim()
    .max(64)
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
  category: SupportCategorySchema,
  priority: SupportPrioritySchema,
  status: z.enum(['OPEN', 'IN_REVIEW', 'RESOLVED']).optional().default('OPEN'),
  subject: z
    .string()
    .trim()
    .min(5, 'Subject must be at least 5 characters')
    .max(140, 'Subject must be under 140 characters'),
  description: z
    .string()
    .trim()
    .min(15, 'Please describe the ticket in at least 15 characters')
    .max(2000, 'Description must be under 2000 characters'),
  referenceCode: z
    .string()
    .trim()
    .max(40)
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
});
export type CreateAdminSupportTicketPayload = z.infer<typeof CreateAdminSupportTicketSchema>;

export const AdminPublicContactsQuerySchema = z.object({
  topic: z.enum(['ALL', 'SALES', 'SUPPORT', 'PARTNERSHIP', 'GENERAL']).default('ALL'),
  q: z.string().trim().max(120).optional().default(''),
});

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

export const UpdateAdminSupportTicketSchema = z.object({
  status: z.enum(['OPEN', 'IN_REVIEW', 'RESOLVED']),
  latestResponse: z.string().trim().min(2, 'Provide a response note.').max(1500),
});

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

export const CreateAdminAccountSchema = z.object({
  fullName: z.string().trim().min(2).max(100).optional().default('Sofons Super Admin'),
  email: z.string().trim().email('Enter a valid email address'),
  companyName: z
    .string()
    .trim()
    .min(2)
    .max(120)
    .optional()
    .default('Sofons Operations Console (zcel India LLP)'),
  phone: z
    .string()
    .trim()
    .max(20)
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
  password: PasswordRuleSchema,
});
export type CreateAdminAccountPayload = z.infer<typeof CreateAdminAccountSchema>;

export { SubscriptionTierSchema };
