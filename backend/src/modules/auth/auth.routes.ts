import type { FastifyInstance } from 'fastify';
import {
  ForgotPasswordRequestSchema,
  LoginRequestSchema,
  ResetPasswordRequestSchema,
  SignupRequestSchema,
} from '../../contracts/auth.js';
import {
  buildClearRefreshCookieHeader,
  buildRefreshCookieHeader,
  parseCookieHeader,
  REFRESH_COOKIE_NAME,
} from '../../shared/cookies.js';
import { createRateLimiter } from '../../shared/rateLimit.js';
import {
  loginUser,
  logoutUser,
  refreshUserSession,
  requestPasswordReset,
  resetUserPassword,
  signupUser,
} from './auth.service.js';

export async function registerAuthRoutes(app: FastifyInstance): Promise<void> {
  const authRateLimit = createRateLimiter({
    namespace: 'auth-sensitive',
    maxRequests: 25,
    windowMs: 60_000,
  });

  app.post('/auth/signup', { preHandler: [authRateLimit] }, async (request, reply) => {
    const payload = SignupRequestSchema.parse(request.body);
    const result = await signupUser(payload);
    return reply
      .code(201)
      .header('Set-Cookie', buildRefreshCookieHeader(result.refreshToken, result.refreshMaxAgeSeconds))
      .send(result.response);
  });

  app.post('/auth/login', { preHandler: [authRateLimit] }, async (request, reply) => {
    const payload = LoginRequestSchema.parse(request.body);
    const result = await loginUser(payload);
    return reply
      .code(200)
      .header('Set-Cookie', buildRefreshCookieHeader(result.refreshToken, result.refreshMaxAgeSeconds))
      .send(result.response);
  });

  app.post('/auth/refresh', async (request, reply) => {
    const cookies = parseCookieHeader(request.headers.cookie);
    const result = await refreshUserSession(cookies[REFRESH_COOKIE_NAME]);
    return reply
      .code(200)
      .header('Set-Cookie', buildRefreshCookieHeader(result.refreshToken, result.refreshMaxAgeSeconds))
      .send(result.response);
  });

  app.post('/auth/logout', async (request, reply) => {
    const cookies = parseCookieHeader(request.headers.cookie);
    await logoutUser(cookies[REFRESH_COOKIE_NAME]);
    return reply.code(204).header('Set-Cookie', buildClearRefreshCookieHeader()).send();
  });

  app.post('/auth/forgot-password', { preHandler: [authRateLimit] }, async (request, reply) => {
    const payload = ForgotPasswordRequestSchema.parse(request.body);
    const res = await requestPasswordReset(payload);
    return reply.code(200).send(res);
  });

  app.post('/auth/reset-password', { preHandler: [authRateLimit] }, async (request, reply) => {
    const payload = ResetPasswordRequestSchema.parse(request.body);
    const res = await resetUserPassword(payload);
    return reply.code(200).send(res);
  });
}
