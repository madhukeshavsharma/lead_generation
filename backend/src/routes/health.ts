import { APP_CONFIG, type HealthResponse, type ReadinessResponse } from '../contracts/common.js';
import type { FastifyInstance } from 'fastify';
import { env } from '../config/env.js';
import { checkDatabaseHealth } from '../db/index.js';

export async function registerHealthRoutes(app: FastifyInstance): Promise<void> {
  app.get('/health', async (): Promise<HealthResponse> => {
    return {
      status: 'ok',
      service: APP_CONFIG.SERVICE,
      version: APP_CONFIG.VERSION,
      environment: env.NODE_ENV,
      timestamp: new Date().toISOString(),
      uptimeSeconds: Math.floor(process.uptime()),
    };
  });

  app.get('/ready', async (_request, reply): Promise<ReadinessResponse> => {
    const database = await checkDatabaseHealth();
    const isReady = database === 'up';

    return reply.code(isReady ? 200 : 503).send({
      status: isReady ? 'ready' : 'not_ready',
      checks: { database },
      timestamp: new Date().toISOString(),
    });
  });
}
