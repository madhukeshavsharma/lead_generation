import { z } from 'zod';

export const ContactTopicSchema = z.enum(['GENERAL', 'SALES', 'PARTNERSHIP', 'SUPPORT']);
export type ContactTopic = z.infer<typeof ContactTopicSchema>;

export const ContactInquiryRequestSchema = z.object({
  fullName: z.string().trim().min(2, 'Full name is required').max(100),
  email: z.string().trim().email('Enter a valid email address'),
  companyName: z
    .string()
    .trim()
    .max(120)
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
  phone: z
    .string()
    .trim()
    .max(20)
    .optional()
    .transform((val) => (val && val.length > 0 ? val : undefined)),
  topic: ContactTopicSchema,
  message: z
    .string()
    .trim()
    .min(10, 'Please include at least 10 characters in your message')
    .max(1500, 'Message must be 1500 characters or fewer'),
});

export type ContactInquiryFormInput = z.input<typeof ContactInquiryRequestSchema>;
export type ContactInquiryPayload = z.infer<typeof ContactInquiryRequestSchema>;

export interface ContactInquiryResponse {
  referenceId: string;
  message: string;
}
