import { existsSync } from 'node:fs';
import { resolve } from 'node:path';
import { config as loadDotenv } from 'dotenv';
import { z } from 'zod';

const localEnvPath = resolve(process.cwd(), '.env');
if (existsSync(localEnvPath)) {
  loadDotenv({ path: localEnvPath });
}

const DEFAULT_DEV_ACCESS_SECRET = 'dev-only-access-secret-change-before-production-32chars';
const DEFAULT_DEV_REFRESH_SECRET = 'dev-only-refresh-secret-change-before-production-32chars';

const EnvSchema = z
  .object({
    NODE_ENV: z.enum(['development', 'test', 'production']).default('development'),
    PORT: z.coerce.number().int().min(1).max(65535).default(4000),
    LOG_LEVEL: z
      .enum(['fatal', 'error', 'warn', 'info', 'debug', 'trace', 'silent'])
      .default('info'),
    CORS_ORIGIN: z.string().default('http://localhost:5173,http://localhost:3000'),
    DATABASE_URL: z.string().url().optional(),
    REDIS_URL: z.string().url().optional(),
    JWT_ACCESS_SECRET: z.string().min(32).default(DEFAULT_DEV_ACCESS_SECRET),
    JWT_REFRESH_SECRET: z.string().min(32).default(DEFAULT_DEV_REFRESH_SECRET),
    ACCESS_TOKEN_TTL_SECONDS: z.coerce.number().int().positive().default(900),
    REFRESH_TOKEN_TTL_DAYS: z.coerce.number().int().positive().default(30),
    COOKIE_SECURE: z
      .enum(['true', 'false'])
      .optional()
      .transform((val) => val === 'true'),
  })
  .superRefine((data, ctx) => {
    if (data.NODE_ENV === 'production') {
      if (data.JWT_ACCESS_SECRET === DEFAULT_DEV_ACCESS_SECRET) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['JWT_ACCESS_SECRET'],
          message: 'JWT_ACCESS_SECRET must not use the development default in production',
        });
      }
      if (data.JWT_REFRESH_SECRET === DEFAULT_DEV_REFRESH_SECRET) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['JWT_REFRESH_SECRET'],
          message: 'JWT_REFRESH_SECRET must not use the development default in production',
        });
      }
    }
  });

const parsed = EnvSchema.safeParse(process.env);

if (!parsed.success) {
  console.error('Invalid backend environment configuration:', parsed.error.flatten().fieldErrors);
  process.exit(1);
}

export const env = {
  ...parsed.data,
  isCookieSecure: parsed.data.COOKIE_SECURE || parsed.data.NODE_ENV === 'production',
};
export type Env = typeof env;
