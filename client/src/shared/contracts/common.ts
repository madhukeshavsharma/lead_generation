import { z } from 'zod';

export const APP_CONFIG = {
  NAME: 'Sofons',
  DOMAIN: 'sofons.tech',
  COMPANY: {
    NAME: 'zcel India LLP',
    ADDRESS: 'Bengaluru, India',
    MOBILE: '+91 9522990120',
    INFO_EMAIL: 'info@sofons.tech',
    SALES_EMAIL: 'sales@sofons.tech',
  },
  SOCIAL: {
    WHATSAPP: 'https://wa.me/919522990120',
    LINKEDIN: 'https://www.linkedin.com/company/sofons',
    X: 'https://x.com/sofonstech',
    INSTAGRAM: 'https://www.instagram.com/sofonstech',
    YOUTUBE: 'https://www.youtube.com/@sofonstech',
  },
  API_PREFIX: '/api/v1',
  VERSION: '0.1.0',
} as const;

export const ThemeModeSchema = z.enum(['light', 'dark', 'system']);
export type ThemeMode = z.infer<typeof ThemeModeSchema>;

export const HealthResponseSchema = z.object({
  status: z.enum(['ok', 'degraded']),
  service: z.string(),
  version: z.string(),
  environment: z.string(),
  timestamp: z.string(),
  uptimeSeconds: z.number(),
});

export type HealthResponse = z.infer<typeof HealthResponseSchema>;

export const QuotaTypeSchema = z.enum([
  'BUYER_LEAD',
  'SUPPLIER_LEAD',
  'COMPANY_CONTACT',
  'COMPANY_VIEW',
]);
export type QuotaType = z.infer<typeof QuotaTypeSchema>;

export const ProblemDetailsSchema = z.object({
  type: z.string(),
  title: z.string(),
  status: z.number().int(),
  detail: z.string(),
  code: z.string(),
  quotaType: QuotaTypeSchema.optional(),
  requestId: z.string().optional(),
  errors: z
    .array(
      z.object({
        field: z.string(),
        message: z.string(),
      }),
    )
    .optional(),
});

export type ProblemDetails = z.infer<typeof ProblemDetailsSchema>;
