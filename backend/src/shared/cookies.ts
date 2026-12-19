import { APP_CONFIG } from '../contracts/common.js';
import { env } from '../config/env.js';

export const REFRESH_COOKIE_NAME = 'sofons_refresh_token';

export function parseCookieHeader(cookieHeader: string | undefined): Record<string, string> {
  if (!cookieHeader) {
    return {};
  }
  const result: Record<string, string> = {};
  for (const part of cookieHeader.split(';')) {
    const eqIndex = part.indexOf('=');
    if (eqIndex <= 0) continue;
    const key = part.slice(0, eqIndex).trim();
    const rawVal = part.slice(eqIndex + 1).trim();
    if (!key) continue;
    try {
      result[key] = decodeURIComponent(rawVal);
    } catch {
      result[key] = rawVal;
    }
  }
  return result;
}

export function buildRefreshCookieHeader(token: string, maxAgeSeconds: number): string {
  const parts = [
    `${REFRESH_COOKIE_NAME}=${encodeURIComponent(token)}`,
    'HttpOnly',
    'SameSite=Lax',
    `Path=${APP_CONFIG.API_PREFIX}/auth`,
    `Max-Age=${maxAgeSeconds}`,
  ];
  if (env.isCookieSecure) {
    parts.push('Secure');
  }
  return parts.join('; ');
}

export function buildClearRefreshCookieHeader(): string {
  const parts = [
    `${REFRESH_COOKIE_NAME}=`,
    'HttpOnly',
    'SameSite=Lax',
    `Path=${APP_CONFIG.API_PREFIX}/auth`,
    'Max-Age=0',
  ];
  if (env.isCookieSecure) {
    parts.push('Secure');
  }
  return parts.join('; ');
}
