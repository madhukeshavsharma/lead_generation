import { z } from 'zod';

export const APP_CONFIG = {
  NAME: 'Sofons',
  SERVICE: 'sofons-api',
  DOMAIN: 'sofons.tech',
  ERROR_TYPE_BASE: 'https://api.sofons.tech/errors',
  COMPANY: {
    NAME: 'zcel India LLP',
    ADDRESS: 'Bengaluru, India',
    MOBILE: '+91 9522990120',
    INFO_EMAIL: 'info@sofons.tech',
    SALES_EMAIL: 'sales@sofons.tech',
  },
  API_PREFIX: '/api/v1',
  VERSION: '0.1.0',
} as const;

export const ERROR_CODES = {
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  UNAUTHORIZED: 'UNAUTHORIZED',
  FORBIDDEN: 'FORBIDDEN',
  ACCOUNT_PENDING_VERIFICATION: 'ACCOUNT_PENDING_VERIFICATION',
  QUOTA_EXCEEDED: 'QUOTA_EXCEEDED',
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  RATE_LIMITED: 'RATE_LIMITED',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
  SERVICE_UNAVAILABLE: 'SERVICE_UNAVAILABLE',
} as const;

export const QuotaTypeSchema = z.enum([
  'BUYER_LEAD',
  'SUPPLIER_LEAD',
  'COMPANY_CONTACT',
  'COMPANY_VIEW',
]);
export type QuotaType = z.infer<typeof QuotaTypeSchema>;

export type ErrorCode = (typeof ERROR_CODES)[keyof typeof ERROR_CODES];

export const FieldErrorSchema = z.object({
  field: z.string(),
  message: z.string(),
});

export const ProblemDetailsSchema = z.object({
  type: z.string(),
  title: z.string(),
  status: z.number().int(),
  detail: z.string(),
  code: z.string(),
  quotaType: QuotaTypeSchema.optional(),
  requestId: z.string().optional(),
  errors: z.array(FieldErrorSchema).optional(),
});

export type FieldError = z.infer<typeof FieldErrorSchema>;
export type ProblemDetails = z.infer<typeof ProblemDetailsSchema>;

export const HealthResponseSchema = z.object({
  status: z.enum(['ok', 'degraded']),
  service: z.string(),
  version: z.string(),
  environment: z.string(),
  timestamp: z.string(),
  uptimeSeconds: z.number(),
});

export type HealthResponse = z.infer<typeof HealthResponseSchema>;

export const ReadinessResponseSchema = z.object({
  status: z.enum(['ready', 'not_ready']),
  checks: z.object({
    database: z.enum(['up', 'down', 'unconfigured']),
  }),
  timestamp: z.string(),
});

export type ReadinessResponse = z.infer<typeof ReadinessResponseSchema>;
