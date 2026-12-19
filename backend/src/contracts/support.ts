import { z } from 'zod';

export const SupportCategorySchema = z.enum([
  'SUBSCRIPTION_CREDITS',
  'ACCOUNT_VERIFICATION',
  'PARTNER_COMPLIANCE',
  'CATALOG_LEADS',
  'TECHNICAL_ISSUE',
]);
export type SupportCategory = z.infer<typeof SupportCategorySchema>;

export const SupportPrioritySchema = z.enum(['NORMAL', 'HIGH', 'URGENT']);
export type SupportPriority = z.infer<typeof SupportPrioritySchema>;

export const SupportTicketStatusSchema = z.enum(['OPEN', 'IN_REVIEW', 'RESOLVED']);
export type SupportTicketStatus = z.infer<typeof SupportTicketStatusSchema>;

export const SupportTicketSchema = z.object({
  id: z.string(),
  ticketNumber: z.string(),
  category: SupportCategorySchema,
  priority: SupportPrioritySchema,
  status: SupportTicketStatusSchema,
  subject: z.string(),
  description: z.string(),
  referenceCode: z.string().optional(),
  latestResponse: z.string().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type SupportTicket = z.infer<typeof SupportTicketSchema>;

export const CreateSupportTicketSchema = z.object({
  category: SupportCategorySchema,
  priority: SupportPrioritySchema,
  subject: z
    .string()
    .trim()
    .min(5, 'Subject must be at least 5 characters')
    .max(140, 'Subject must be under 140 characters'),
  description: z
    .string()
    .trim()
    .min(15, 'Please describe your issue in at least 15 characters')
    .max(2000, 'Description must be under 2000 characters'),
  referenceCode: z
    .string()
    .trim()
    .max(40)
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
});
export type CreateSupportTicketPayload = z.infer<typeof CreateSupportTicketSchema>;
