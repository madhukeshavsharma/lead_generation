import cors from '@fastify/cors';
import helmet from '@fastify/helmet';
import { APP_CONFIG, ERROR_CODES } from './contracts/common.js';
import Fastify, { type FastifyInstance } from 'fastify';
import { env } from './config/env.js';
import { loggerOptions } from './config/logger.js';
import { registerHealthRoutes } from './routes/health.js';
import { buildProblemDetails, registerErrorHandler } from './shared/errors.js';

export async function buildApp(): Promise<FastifyInstance> {
  const app = Fastify({
    logger: loggerOptions,
    disableRequestLogging: false,
  });

  await app.register(helmet, {
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        objectSrc: ["'none'"],
        frameAncestors: ["'none'"],
      },
    },
  });

  const allowedOrigins = env.CORS_ORIGIN.split(',').map((origin) => origin.trim());
  await app.register(cors, {
    origin: allowedOrigins,
    credentials: true,
    methods: ['GET', 'POST', 'PUT', 'PATCH', 'DELETE', 'OPTIONS'],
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

  return app;
}
