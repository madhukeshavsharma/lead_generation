import { z } from 'zod';

export const APP_CONFIG = {
  NAME: 'Sofons Admin',
  DOMAIN: 'sofons.tech',
  COMPANY_NAME: 'zcel India LLP',
  API_PREFIX: '/api/v1',
} as const;

export const ThemeModeSchema = z.enum(['light', 'dark', 'system']);
export type ThemeMode = z.infer<typeof ThemeModeSchema>;

export const ProblemDetailsSchema = z.object({
  type: z.string(),
  title: z.string(),
  status: z.number().int(),
  detail: z.string(),
  code: z.string(),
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
