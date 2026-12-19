import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { requireAuth } from '../../shared/authGuard.js';
import {
  getDynamicCompanyProfileById,
  getUnlockedCompaniesForViewer,
} from './companies.service.js';

const CompanyParamSchema = z.object({ companyId: z.string().trim().min(1) });

export async function registerCompaniesRoutes(app: FastifyInstance): Promise<void> {
  app.get('/companies/unlocked', { preHandler: [requireAuth] }, async (request, reply) => {
    const auth = request.auth!;
    const data = await getUnlockedCompaniesForViewer(auth.companyId);
    return reply.code(200).send({ data });
  });

  app.get('/companies/:companyId', { preHandler: [requireAuth] }, async (request, reply) => {
    const auth = request.auth!;
    const { companyId } = CompanyParamSchema.parse(request.params);
    const data = await getDynamicCompanyProfileById(companyId, auth.companyId);
    return reply.code(200).send({ data });
  });
}
