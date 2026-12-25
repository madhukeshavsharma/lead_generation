import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import { APP_CONFIG, ERROR_CODES } from './contracts/common.js';
import Fastify, { type FastifyInstance } from 'fastify';
import { env } from './config/env.js';
import { loggerOptions } from './config/logger.js';
import { registerAdminRoutes } from './modules/admin/admin.routes.js';
import { registerAuthRoutes } from './modules/auth/auth.routes.js';
import { registerBuyerCatalogRoutes } from './modules/buyerCatalog/buyerCatalog.routes.js';
import { registerCatalogRoutes } from './modules/catalog/catalog.routes.js';
import { registerCompaniesRoutes } from './modules/companies/companies.routes.js';
import { registerContactRoutes } from './modules/contact/contact.routes.js';
import { registerEventsRoutes } from './modules/events/events.routes.js';
import { registerFavoritesRoutes } from './modules/favorites/favorites.routes.js';
import { registerInquiriesRoutes } from './modules/inquiries/inquiries.routes.js';
import { registerKycRoutes } from './modules/kyc/kyc.routes.js';
import { registerLeadsRoutes } from './modules/leads/leads.routes.js';
import { registerMatchesRoutes } from './modules/matches/matches.routes.js';
import { registerProfileRoutes } from './modules/profile/profile.routes.js';
import { registerSubscriptionRoutes } from './modules/subscription/subscription.routes.js';
import { registerSupportRoutes } from './modules/support/support.routes.js';
import { registerHealthRoutes } from './routes/health.js';
import { buildProblemDetails, registerErrorHandler } from './shared/errors.js';

export async function buildApp(): Promise<FastifyInstance> {
  const app = Fastify({
    logger: loggerOptions,
  });

  await app.register(helmet, {
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        objectSrc: ["'none'"],
        frameAncestors: ["'none'"],
      },
    },
  });

  const allowedOrigins = env.CORS_ORIGIN.split(',')
    .map((origin) => origin.trim().replace(/\/+$/, ''))
    .filter(Boolean);
  await app.register(cors, {
    origin: allowedOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Authorization', 'Accept'],
    maxAge: 86400,
  });

  app.setErrorHandler(registerErrorHandler);

  app.setNotFoundHandler((request, reply) => {
    return reply
      .code(404)
      .type('application/problem+json')
      .send(
        buildProblemDetails(
          404,
          ERROR_CODES.NOT_FOUND,
          'Route Not Found',
          `Cannot ${request.method} ${request.url}`,
          request.id,
        ),
      );
  });

  await app.register(registerHealthRoutes, { prefix: APP_CONFIG.API_PREFIX });
  await app.register(registerAuthRoutes, { prefix: APP_CONFIG.API_PREFIX });
  await app.register(registerProfileRoutes, { prefix: APP_CONFIG.API_PREFIX });
  await app.register(registerContactRoutes, { prefix: APP_CONFIG.API_PREFIX });
  await app.register(registerCatalogRoutes, { prefix: APP_CONFIG.API_PREFIX });
  await app.register(registerBuyerCatalogRoutes, { prefix: APP_CONFIG.API_PREFIX });
  await app.register(registerLeadsRoutes, { prefix: APP_CONFIG.API_PREFIX });
  await app.register(registerMatchesRoutes, { prefix: APP_CONFIG.API_PREFIX });
  await app.register(registerFavoritesRoutes, { prefix: APP_CONFIG.API_PREFIX });
  await app.register(registerInquiriesRoutes, { prefix: APP_CONFIG.API_PREFIX });
  await app.register(registerCompaniesRoutes, { prefix: APP_CONFIG.API_PREFIX });
  await app.register(registerSupportRoutes, { prefix: APP_CONFIG.API_PREFIX });
  await app.register(registerSubscriptionRoutes, { prefix: APP_CONFIG.API_PREFIX });
  await app.register(registerEventsRoutes, { prefix: APP_CONFIG.API_PREFIX });
  await app.register(registerKycRoutes, { prefix: APP_CONFIG.API_PREFIX });
  await app.register(registerAdminRoutes, { prefix: APP_CONFIG.API_PREFIX });

  return app;
}
