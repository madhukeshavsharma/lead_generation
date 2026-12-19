import {
  createHash,
  createHmac,
  randomBytes,
  randomUUID,
  scrypt as scryptCallback,
  timingSafeEqual,
} from 'node:crypto';
import { promisify } from 'node:util';

const scryptAsync = promisify(scryptCallback);

const SCRYPT_KEY_LEN = 64;

export interface AccessTokenClaims {
  sub: string;
  companyId: string;
  iat: number;
  exp: number;
}

export function generatePrefixedId(prefix: string): string {
  const shortUuid = randomUUID().replace(/-/g, '').slice(0, 16);
  return `${prefix}_${shortUuid}`;
}

export function generateOpaqueToken(prefix: string): string {
  return `${prefix}_${randomBytes(32).toString('base64url')}`;
}

export function sha256Hex(value: string): string {
  return createHash('sha256').update(value, 'utf8').digest('hex');
}

export async function hashPassword(password: string): Promise<string> {
  const salt = randomBytes(16).toString('hex');
  const derived = (await scryptAsync(password, salt, SCRYPT_KEY_LEN)) as Buffer;
  return `scrypt:${salt}:${derived.toString('hex')}`;
}

export async function verifyPassword(password: string, storedHash: string): Promise<boolean> {
  const parts = storedHash.split(':');
  if (parts.length !== 3 || parts[0] !== 'scrypt') {
    return false;
  }
  const salt = parts[1];
  const hexDigest = parts[2];
  if (!salt || !hexDigest) {
    return false;
  }
  const expected = Buffer.from(hexDigest, 'hex');
  const derived = (await scryptAsync(password, salt, expected.length)) as Buffer;
  if (derived.length !== expected.length) {
    return false;
  }
  return timingSafeEqual(derived, expected);
}

function encodeBase64UrlJson(obj: unknown): string {
  return Buffer.from(JSON.stringify(obj), 'utf8').toString('base64url');
}

export function signAccessToken(
  userId: string,
  companyId: string,
  secret: string,
  ttlSeconds: number,
): string {
  const now = Math.floor(Date.now() / 1000);
  const header = encodeBase64UrlJson({ alg: 'HS256', typ: 'JWT' });
  const payload = encodeBase64UrlJson({
    sub: userId,
    companyId,
    iat: now,
    exp: now + ttlSeconds,
  } satisfies AccessTokenClaims);

  const signingInput = `${header}.${payload}`;
  const signature = createHmac('sha256', secret).update(signingInput, 'utf8').digest('base64url');
  return `${signingInput}.${signature}`;
}

export function verifyAccessToken(token: string, secret: string): AccessTokenClaims | null {
  const segments = token.split('.');
  if (segments.length !== 3) {
    return null;
  }
  const header = segments[0];
  const payload = segments[1];
  const signature = segments[2];
  if (!header || !payload || !signature) {
    return null;
  }

  const signingInput = `${header}.${payload}`;
  const expectedSig = createHmac('sha256', secret).update(signingInput, 'utf8').digest();
  let providedSig: Buffer;
  try {
    providedSig = Buffer.from(signature, 'base64url');
  } catch {
    return null;
  }

  if (providedSig.length !== expectedSig.length || !timingSafeEqual(providedSig, expectedSig)) {
    return null;
  }

  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf8')) as Partial<AccessTokenClaims>;
    if (
      typeof decoded.sub !== 'string' ||
      typeof decoded.companyId !== 'string' ||
      typeof decoded.exp !== 'number' ||
      typeof decoded.iat !== 'number'
    ) {
      return null;
    }
    const now = Math.floor(Date.now() / 1000);
    if (decoded.exp <= now) {
      return null;
    }
    return {
      sub: decoded.sub,
      companyId: decoded.companyId,
      iat: decoded.iat,
      exp: decoded.exp,
    };
  } catch {
    return null;
  }
}
