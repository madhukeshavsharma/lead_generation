import { z } from 'zod';
import { BusinessCategorySchema } from './auth.js';

export const InquiryStatusSchema = z.enum(['SENT', 'REPLIED', 'NEGOTIATING']);
export type InquiryStatus = z.infer<typeof InquiryStatusSchema>;

export const DealStatusSchema = z.enum(['ACTIVE', 'DEAL_CLOSED', 'DEAL_DECLINED']);
export type DealStatus = z.infer<typeof DealStatusSchema>;

export const InquiryDecisionSchema = z.enum(['PENDING', 'ACCEPTED', 'ON_HOLD', 'DECLINED']);
export type InquiryDecision = z.infer<typeof InquiryDecisionSchema>;

export const InquirySourceTypeSchema = z.enum([
  'SMART_MATCH',
  'LEAD_DIRECTORY',
  'DIRECT_RFQ',
  'INCOMING_INQUIRY',
]);
export type InquirySourceType = z.infer<typeof InquirySourceTypeSchema>;

export const InquiryReportReasonSchema = z.enum([
  'SPAM',
  'FAKE_DOCUMENTATION',
  'ABUSIVE_BEHAVIOR',
  'OTHER',
]);
export type InquiryReportReason = z.infer<typeof InquiryReportReasonSchema>;

export const InquiryMessageSchema = z.object({
  id: z.string(),
  sender: z.enum(['YOU', 'COUNTERPARTY']),
  senderId: z.string().optional(),
  senderName: z.string(),
  body: z.string(),
  sentAt: z.string(),
});
export type InquiryMessage = z.infer<typeof InquiryMessageSchema>;

export const TradeInquirySchema = z.object({
  id: z.string(),
  referenceCode: z.string(),
  subject: z.string(),
  casNumber: z.string(),
  category: BusinessCategorySchema,
  counterpartyUserId: z.string(),
  counterpartyCompanyId: z.string(),
  counterpartyCompany: z.string(),
  counterpartyContact: z.string(),
  counterpartyLocation: z.string(),
  counterpartyEmail: z.string().optional(),
  counterpartyPhone: z.string().optional(),
  contactUnlocked: z.boolean().optional(),
  counterpartyVerified: z.boolean(),
  sourceType: InquirySourceTypeSchema,
  sourceLeadId: z.string().optional(),
  quantityLabel: z.string(),
  incoterms: z.string(),
  status: InquiryStatusSchema,
  dealStatus: DealStatusSchema,
  responseDecision: InquiryDecisionSchema,
  hasUnreadReply: z.boolean(),
  isBlocked: z.boolean(),
  isReported: z.boolean(),
  reportReason: InquiryReportReasonSchema.nullable().optional(),
  connectedAt: z.string(),
  lastActivityAt: z.string(),
  messages: z.array(InquiryMessageSchema),
});
export type TradeInquiry = z.infer<typeof TradeInquirySchema>;

export const SendInquiryReplySchema = z.object({
  body: z.string().trim().min(2, 'Enter a reply message').max(2000),
});

export const UpdateDealStatusSchema = z.object({
  dealStatus: DealStatusSchema,
});

export const SetInquiryDecisionSchema = z.object({
  decision: z.enum(['ACCEPTED', 'ON_HOLD', 'DECLINED']),
});

export const SetInquiryBlockSchema = z.object({
  blocked: z.boolean(),
});

export const ReportInquirySchema = z.object({
  reason: InquiryReportReasonSchema,
});

export const CreateInquiryPayloadSchema = z.object({
  leadId: z.string().trim().min(1),
  sourceType: InquirySourceTypeSchema.optional().default('LEAD_DIRECTORY'),
  subject: z.string().trim().min(2).max(200),
  casNumber: z.string().trim().max(80).optional().default(''),
  category: BusinessCategorySchema,
  counterpartyUserId: z.string().trim().min(1).max(64),
  counterpartyCompanyId: z.string().trim().min(1).max(64),
  counterpartyCompany: z.string().trim().min(2).max(160),
  counterpartyContact: z.string().trim().min(2).max(120),
  counterpartyLocation: z.string().trim().min(2).max(160),
  counterpartyVerified: z.boolean().default(true),
  quantityLabel: z.string().trim().min(1).max(80),
  incoterms: z.string().trim().min(1).max(40),
  initialMessage: z.string().trim().min(2).max(2000),
});
export type CreateInquiryPayload = z.infer<typeof CreateInquiryPayloadSchema>;
