import type { AuthGateway } from '@/shared/api/authGateway.types';
import { ApiRequestError, setAccessToken } from '@/shared/api/httpClient';
import type {
  AuthSessionResponse,
  ChangePasswordPayload,
  ForgotPasswordPayload,
  LoginPayload,
  MessageResponse,
  ResetPasswordPayload,
  SignupPayload,
  UpdateProfilePayload,
  UserProfile,
} from '@/shared/contracts/auth';

/**
 * Isolated V1 Mock Adapter.
 * Delete `frontend/src/shared/api/mocks/` and set `VITE_USE_MOCK_API=false`
 * once the real Fastify backend V1 endpoints are ready.
 */

interface MockUserRecord extends UserProfile {
  password: string;
}

interface MockResetRecord {
  token: string;
  email: string;
  expiresAt: number;
}

interface MockDatabase {
  users: MockUserRecord[];
  activeUserId: string | null;
  resetTokens: MockResetRecord[];
}

const STORAGE_KEY = 'sofons_mock_v2_db';

function createInitialDb(): MockDatabase {
  const now = new Date().toISOString();
  return {
    users: [
      {
        id: 'usr_demo_01',
        fullName: 'Aarav Mehta',
        email: 'demo@sofons.tech',
        password: 'Password123',
        phone: '+91 9876543210',
        companyName: 'AuroSynth Chemicals & APIs Pvt Ltd',
        city: 'Bengaluru',
        country: 'India',
        bio: 'WHO-GMP & ISO 9001 certified API, pharma intermediate, and specialty chemical buyer & supplier.',
        emailVerified: true,
        createdAt: now,
        updatedAt: now,
      },
    ],
    activeUserId: null,
    resetTokens: [],
  };
}

function readDb(): MockDatabase {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = createInitialDb();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    return JSON.parse(raw) as MockDatabase;
  } catch {
    return createInitialDb();
  }
}

function writeDb(db: MockDatabase): void {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(db));
}

function toPublicUser(record: MockUserRecord): UserProfile {
  const { password: _ignored, ...profile } = record;
  void _ignored;
  return profile;
}

function delay(ms = 280): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

function throwProblem(status: number, code: string, detail: string): never {
  throw new ApiRequestError({
    type: `https://api.sofons.tech/errors/${code}`,
    title: code,
    status,
    detail,
    code,
  });
}

export const mockAuthClient: AuthGateway = {
  async signup(payload: SignupPayload): Promise<AuthSessionResponse> {
    await delay();
    const db = readDb();
    const normalizedEmail = payload.email.toLowerCase();

    if (db.users.some((u) => u.email.toLowerCase() === normalizedEmail)) {
      throwProblem(409, 'CONFLICT', 'An account with this email already exists.');
    }

    const now = new Date().toISOString();
    const newRecord: MockUserRecord = {
      id: `usr_${Date.now().toString(36)}`,
      fullName: payload.fullName,
      email: normalizedEmail,
      password: payload.password,
      phone: payload.phone ?? null,
      companyName: payload.companyName,
      city: null,
      country: 'India',
      bio: null,
      emailVerified: false,
      createdAt: now,
      updatedAt: now,
    };

    db.users.push(newRecord);
    db.activeUserId = newRecord.id;
    writeDb(db);

    const accessToken = `mock_jwt_${newRecord.id}_${Date.now()}`;
    setAccessToken(accessToken);
    return { accessToken, user: toPublicUser(newRecord) };
  },

  async login(payload: LoginPayload): Promise<AuthSessionResponse> {
    await delay();
    const db = readDb();
    const normalizedEmail = payload.email.toLowerCase();
    const user = db.users.find((u) => u.email.toLowerCase() === normalizedEmail);

    if (!user || user.password !== payload.password) {
      throwProblem(401, 'UNAUTHORIZED', 'Invalid email or password.');
    }

    db.activeUserId = user.id;
    writeDb(db);

    const accessToken = `mock_jwt_${user.id}_${Date.now()}`;
    setAccessToken(accessToken);
    return { accessToken, user: toPublicUser(user) };
  },

  async refreshSession(): Promise<AuthSessionResponse | null> {
    await delay(120);
    const db = readDb();
    if (!db.activeUserId) {
      setAccessToken(null);
      return null;
    }
    const user = db.users.find((u) => u.id === db.activeUserId);
    if (!user) {
      db.activeUserId = null;
      writeDb(db);
      setAccessToken(null);
      return null;
    }
    const accessToken = `mock_jwt_${user.id}_${Date.now()}`;
    setAccessToken(accessToken);
    return { accessToken, user: toPublicUser(user) };
  },

  async logout(): Promise<void> {
    await delay(100);
    const db = readDb();
    db.activeUserId = null;
    writeDb(db);
    setAccessToken(null);
  },

  async forgotPassword(payload: ForgotPasswordPayload): Promise<MessageResponse> {
    await delay();
    const db = readDb();
    const normalizedEmail = payload.email.toLowerCase();
    const user = db.users.find((u) => u.email.toLowerCase() === normalizedEmail);

    let devResetToken: string | undefined;
    if (user) {
      devResetToken = `rst_${Math.random().toString(36).slice(2, 10)}${Date.now().toString(36)}`;
      db.resetTokens = db.resetTokens.filter((item) => item.email !== normalizedEmail);
      db.resetTokens.push({
        token: devResetToken,
        email: normalizedEmail,
        expiresAt: Date.now() + 30 * 60 * 1000,
      });
      writeDb(db);
    }

    return {
      message:
        'If an account exists for that email, a password reset link has been sent.',
      ...(devResetToken ? { devResetToken } : {}),
    };
  },

  async resetPassword(payload: ResetPasswordPayload): Promise<MessageResponse> {
    await delay();
    const db = readDb();
    const record = db.resetTokens.find((item) => item.token === payload.token);

    if (!record || record.expiresAt < Date.now()) {
      throwProblem(400, 'VALIDATION_ERROR', 'Reset token is invalid or has expired.');
    }

    const user = db.users.find((u) => u.email.toLowerCase() === record.email);
    if (!user) {
      throwProblem(404, 'NOT_FOUND', 'Associated account was not found.');
    }

    user.password = payload.newPassword;
    user.updatedAt = new Date().toISOString();
    db.resetTokens = db.resetTokens.filter((item) => item.token !== payload.token);
    writeDb(db);

    return { message: 'Your password has been reset. You can now sign in.' };
  },

  async getProfile(): Promise<UserProfile> {
    await delay(150);
    const db = readDb();
    const user = db.users.find((u) => u.id === db.activeUserId);
    if (!user) {
      throwProblem(401, 'UNAUTHORIZED', 'Please sign in to view your profile.');
    }
    return toPublicUser(user);
  },

  async updateProfile(payload: UpdateProfilePayload): Promise<UserProfile> {
    await delay();
    const db = readDb();
    const user = db.users.find((u) => u.id === db.activeUserId);
    if (!user) {
      throwProblem(401, 'UNAUTHORIZED', 'Session expired. Please sign in again.');
    }

    user.fullName = payload.fullName;
    user.companyName = payload.companyName;
    if (payload.phone !== undefined) user.phone = payload.phone || null;
    if (payload.city !== undefined) user.city = payload.city || null;
    if (payload.country !== undefined) user.country = payload.country || null;
    if (payload.bio !== undefined) user.bio = payload.bio || null;
    user.updatedAt = new Date().toISOString();

    writeDb(db);
    return toPublicUser(user);
  },

  async changePassword(payload: ChangePasswordPayload): Promise<MessageResponse> {
    await delay();
    const db = readDb();
    const user = db.users.find((u) => u.id === db.activeUserId);
    if (!user) {
      throwProblem(401, 'UNAUTHORIZED', 'Session expired. Please sign in again.');
    }
    if (user.password !== payload.currentPassword) {
      throwProblem(400, 'VALIDATION_ERROR', 'Current password is incorrect.');
    }
    user.password = payload.newPassword;
    user.updatedAt = new Date().toISOString();
    writeDb(db);
    return { message: 'Password updated successfully.' };
  },
};
