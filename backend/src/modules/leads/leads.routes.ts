import type { FastifyInstance } from 'fastify';
import { LeadsQuerySchema } from '../../contracts/leads.js';
import { optionalAuth } from '../../shared/authGuard.js';
import { listMarketplaceLeads, listPublicActivityFeed } from './leads.service.js';

export async function registerLeadsRoutes(app: FastifyInstance): Promise<void> {
  app.get('/leads', { preHandler: [optionalAuth] }, async (request, reply) => {
    const query = LeadsQuerySchema.parse(request.query ?? {});
    const data = await listMarketplaceLeads(query, request.auth?.companyId);
    return reply.code(200).send({ data });
  });

  app.get('/activity-feed', async (_request, reply) => {
    const data = await listPublicActivityFeed();
    return reply.code(200).send({ data });
  });
}
