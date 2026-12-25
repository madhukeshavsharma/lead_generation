import { eq } from 'drizzle-orm';
import { ERROR_CODES } from '../contracts/common.js';
import type { FastifyRequest } from 'fastify';
import { env } from '../config/env.js';
import { requireDb } from '../db/index.js';
import { companies, users } from '../db/schema.js';
import { verifyAccessToken } from './crypto.js';
import { AppError } from './errors.js';

export interface AuthContext {
  userId: string;
  companyId: string;
}

declare module 'fastify' {
  interface FastifyRequest {
    auth?: AuthContext;
  }
}

export async function requireAuth(request: FastifyRequest): Promise<void> {
  const header = request.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Authentication required.');
  }

  const token = header.slice('Bearer '.length).trim();
  const claims = verifyAccessToken(token, env.JWT_ACCESS_SECRET);
  if (!claims) {
    throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Access token is invalid or expired.');
  }

  const db = requireDb();
  const [companyRow] = await db
    .select({
      verified: companies.verified,
      accountStatus: companies.accountStatus,
    })
    .from(companies)
    .where(eq(companies.id, claims.companyId))
    .limit(1);

  if (!companyRow) {
    throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Associated company not found.');
  }
  if (companyRow.accountStatus === 'SUSPENDED') {
    throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Your account has been suspended.');
  }
  if (!companyRow.verified && companyRow.accountStatus !== 'ACTIVE') {
    throw new AppError(
      403,
      ERROR_CODES.ACCOUNT_PENDING_VERIFICATION,
      'Your account is currently on hold pending verification by Sofons admin.',
    );
  }

  request.auth = {
    userId: claims.sub,
    companyId: claims.companyId,
  };
}

export async function optionalAuth(request: FastifyRequest): Promise<void> {
  const header = request.headers.authorization;
  if (!header || !header.startsWith('Bearer ')) {
    return;
  }
  const token = header.slice('Bearer '.length).trim();
  const claims = verifyAccessToken(token, env.JWT_ACCESS_SECRET);
  if (claims) {
    request.auth = {
      userId: claims.sub,
      companyId: claims.companyId,
    };
  }
}

export async function requireAdmin(request: FastifyRequest): Promise<void> {
  await requireAuth(request);
  const auth = request.auth!;
  const db = requireDb();
  const [userRow] = await db
    .select({ role: users.role })
    .from(users)
    .where(eq(users.id, auth.userId))
    .limit(1);

  if (!userRow || userRow.role !== 'ADMIN') {
    throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Administrator privileges required.');
  }
}
