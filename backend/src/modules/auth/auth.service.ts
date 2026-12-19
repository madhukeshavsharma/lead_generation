import { eq } from 'drizzle-orm';
import { env } from '../../config/env.js';
import type {
  AuthSessionResponse,
  ForgotPasswordPayload,
  LoginPayload,
  MessageResponse,
  ResetPasswordPayload,
  SignupPayload,
} from '../../contracts/auth.js';
import { ERROR_CODES } from '../../contracts/common.js';
import { requireDb } from '../../db/index.js';
import {
  companies,
  passwordResetTokens,
  refreshSessions,
  users,
} from '../../db/schema.js';
import {
  generateOpaqueToken,
  generatePrefixedId,
  hashPassword,
  sha256Hex,
  signAccessToken,
  verifyPassword,
} from '../../shared/crypto.js';
import { AppError } from '../../shared/errors.js';
import {
  createRefreshSession,
  findRefreshSessionByHash,
  findResetTokenByHash,
  findUserWithCompanyByEmail,
  findUserWithCompanyById,
  mapToUserProfile,
  revokeRefreshSessionByHash,
  revokeRefreshSessionFamily,
} from './auth.repository.js';

export interface AuthSessionResult {
  response: AuthSessionResponse;
  refreshToken: string;
  refreshMaxAgeSeconds: number;
}

function getRefreshTtlSeconds(): number {
  return env.REFRESH_TOKEN_TTL_DAYS * 24 * 60 * 60;
}

export async function signupUser(payload: SignupPayload): Promise<AuthSessionResult> {
  const db = requireDb();
  const normalizedEmail = payload.email.trim().toLowerCase();

  const existing = await findUserWithCompanyByEmail(normalizedEmail);
  if (existing) {
    throw new AppError(409, ERROR_CODES.CONFLICT, 'An account with this email already exists.');
  }

  const passwordHash = await hashPassword(payload.password);
  const companyId = generatePrefixedId('cmp');
  const userId = generatePrefixedId('usr');
  const sessionId = generatePrefixedId('ses');
  const familyId = generatePrefixedId('fam');
  const rawRefreshToken = generateOpaqueToken('rtk');
  const refreshTtlSeconds = getRefreshTtlSeconds();
  const expiresAt = new Date(Date.now() + refreshTtlSeconds * 1000);
  const now = new Date();

  const created = await db.transaction(async (tx) => {
    const [companyRow] = await tx
      .insert(companies)
      .values({
        id: companyId,
        name: payload.companyName.trim(),
        country: 'India',
        createdAt: now,
        updatedAt: now,
      })
      .returning();

    const [userRow] = await tx
      .insert(users)
      .values({
        id: userId,
        companyId,
        fullName: payload.fullName.trim(),
        email: normalizedEmail,
        passwordHash,
        phone: payload.phone ?? null,
        emailVerified: false,
        createdAt: now,
        updatedAt: now,
      })
      .returning();

    await tx.insert(refreshSessions).values({
      id: sessionId,
      userId,
      familyId,
      tokenHash: sha256Hex(rawRefreshToken),
      expiresAt,
    });

    if (!companyRow || !userRow) {
      throw new AppError(500, ERROR_CODES.INTERNAL_ERROR, 'Failed to create account.');
    }

    return { companyRow, userRow };
  });

  const accessToken = signAccessToken(
    created.userRow.id,
    created.companyRow.id,
    env.JWT_ACCESS_SECRET,
    env.ACCESS_TOKEN_TTL_SECONDS,
  );

  return {
    response: {
      accessToken,
      user: mapToUserProfile(created.userRow, created.companyRow, []),
    },
    refreshToken: rawRefreshToken,
    refreshMaxAgeSeconds: refreshTtlSeconds,
  };
}

export async function loginUser(payload: LoginPayload): Promise<AuthSessionResult> {
  const normalizedEmail = payload.email.trim().toLowerCase();
  const found = await findUserWithCompanyByEmail(normalizedEmail);

  if (!found || !(await verifyPassword(payload.password, found.user.passwordHash))) {
    throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Invalid email or password.');
  }

  const refreshTtlSeconds = getRefreshTtlSeconds();
  const rawRefreshToken = generateOpaqueToken('rtk');
  const familyId = generatePrefixedId('fam');

  await createRefreshSession({
    id: generatePrefixedId('ses'),
    userId: found.user.id,
    familyId,
    tokenHash: sha256Hex(rawRefreshToken),
    expiresAt: new Date(Date.now() + refreshTtlSeconds * 1000),
  });

  const accessToken = signAccessToken(
    found.user.id,
    found.company.id,
    env.JWT_ACCESS_SECRET,
    env.ACCESS_TOKEN_TTL_SECONDS,
  );

  return {
    response: {
      accessToken,
      user: mapToUserProfile(found.user, found.company, found.documents),
    },
    refreshToken: rawRefreshToken,
    refreshMaxAgeSeconds: refreshTtlSeconds,
  };
}

export async function refreshUserSession(
  rawRefreshToken: string | undefined,
): Promise<AuthSessionResult> {
  if (!rawRefreshToken) {
    throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Refresh token is missing.');
  }

  const tokenHash = sha256Hex(rawRefreshToken);
  const session = await findRefreshSessionByHash(tokenHash);
  if (!session) {
    throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Invalid refresh session.');
  }

  // Reuse detection: if an already-revoked refresh token is presented, revoke its entire family
  if (session.revokedAt !== null) {
    await revokeRefreshSessionFamily(session.familyId);
    throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Refresh session has been revoked.');
  }

  if (session.expiresAt.getTime() <= Date.now()) {
    await revokeRefreshSessionByHash(tokenHash);
    throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Refresh session has expired.');
  }

  const found = await findUserWithCompanyById(session.userId);
  if (!found) {
    await revokeRefreshSessionFamily(session.familyId);
    throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Associated user no longer exists.');
  }

  const refreshTtlSeconds = getRefreshTtlSeconds();
  const nextRefreshToken = generateOpaqueToken('rtk');
  const db = requireDb();

  await db.transaction(async (tx) => {
    await tx
      .update(refreshSessions)
      .set({ revokedAt: new Date() })
      .where(eq(refreshSessions.id, session.id));

    await tx.insert(refreshSessions).values({
      id: generatePrefixedId('ses'),
      userId: found.user.id,
      familyId: session.familyId,
      tokenHash: sha256Hex(nextRefreshToken),
      expiresAt: new Date(Date.now() + refreshTtlSeconds * 1000),
    });
  });

  const accessToken = signAccessToken(
    found.user.id,
    found.company.id,
    env.JWT_ACCESS_SECRET,
    env.ACCESS_TOKEN_TTL_SECONDS,
  );

  return {
    response: {
      accessToken,
      user: mapToUserProfile(found.user, found.company, found.documents),
    },
    refreshToken: nextRefreshToken,
    refreshMaxAgeSeconds: refreshTtlSeconds,
  };
}

export async function logoutUser(rawRefreshToken: string | undefined): Promise<void> {
  if (!rawRefreshToken) {
    return;
  }
  await revokeRefreshSessionByHash(sha256Hex(rawRefreshToken));
}

export async function requestPasswordReset(
  payload: ForgotPasswordPayload,
): Promise<MessageResponse> {
  const found = await findUserWithCompanyByEmail(payload.email);
  let devResetToken: string | undefined;

  if (found) {
    const db = requireDb();
    const rawToken = generateOpaqueToken('rst');
    const expiresAt = new Date(Date.now() + 30 * 60 * 1000);

    await db.transaction(async (tx) => {
      await tx.delete(passwordResetTokens).where(eq(passwordResetTokens.userId, found.user.id));
      await tx.insert(passwordResetTokens).values({
        id: generatePrefixedId('pwr'),
        userId: found.user.id,
        tokenHash: sha256Hex(rawToken),
        expiresAt,
      });
    });

    if (env.NODE_ENV !== 'production') {
      devResetToken = rawToken;
    }
  }

  return {
    message: 'If an account exists for that email, a password reset link has been sent.',
    ...(devResetToken ? { devResetToken } : {}),
  };
}

export async function resetUserPassword(
  payload: ResetPasswordPayload,
): Promise<MessageResponse> {
  const tokenHash = sha256Hex(payload.token.trim());
  const record = await findResetTokenByHash(tokenHash);

  if (!record || record.usedAt !== null || record.expiresAt.getTime() <= Date.now()) {
    throw new AppError(400, ERROR_CODES.VALIDATION_ERROR, 'Reset token is invalid or has expired.');
  }

  const passwordHash = await hashPassword(payload.newPassword);
  const db = requireDb();
  const now = new Date();

  await db.transaction(async (tx) => {
    await tx
      .update(users)
      .set({ passwordHash, updatedAt: now })
      .where(eq(users.id, record.userId));

    await tx
      .update(passwordResetTokens)
      .set({ usedAt: now })
      .where(eq(passwordResetTokens.id, record.id));

    await tx
      .update(refreshSessions)
      .set({ revokedAt: now })
      .where(eq(refreshSessions.userId, record.userId));
  });

  return { message: 'Your password has been reset. You can now sign in.' };
}
