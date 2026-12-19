import { z } from 'zod';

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
  category: z.string(),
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
  /** Automatic communication state derived from messages & triage (never user-edited). */
  status: InquiryStatusSchema,
  /** Customer-managed commercial deal outcome (defaults to ACTIVE). */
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

export const CreateInquiryPayloadSchema = z.object({
  leadId: z.string(),
  sourceType: InquirySourceTypeSchema.optional(),
  subject: z.string().trim().min(2),
  casNumber: z.string().trim().optional().default(''),
  category: z.string().trim().min(2),
  counterpartyUserId: z.string().trim().min(1),
  counterpartyCompanyId: z.string().trim().min(1),
  counterpartyCompany: z.string().trim().min(2),
  counterpartyContact: z.string().trim().min(2),
  counterpartyLocation: z.string().trim().min(2),
  counterpartyVerified: z.boolean().default(true),
  quantityLabel: z.string().trim().min(1),
  incoterms: z.string().trim().min(1),
  initialMessage: z.string().trim().min(2).max(2000),
});
export type CreateInquiryPayload = z.infer<typeof CreateInquiryPayloadSchema>;
