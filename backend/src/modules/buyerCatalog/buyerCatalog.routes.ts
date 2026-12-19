import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import {
  UpdateRequirementStatusSchema,
  UpsertRequirementRequestSchema,
} from '../../contracts/buyerCatalog.js';
import { requireAuth } from '../../shared/authGuard.js';
import {
  createBuyerRequirement,
  deleteBuyerRequirement,
  listBuyerRequirements,
  updateBuyerRequirement,
  updateBuyerRequirementStatus,
} from './buyerCatalog.service.js';

const IdParamSchema = z.object({ id: z.string().trim().min(1) });

export async function registerBuyerCatalogRoutes(app: FastifyInstance): Promise<void> {
  app.get('/requirements', { preHandler: [requireAuth] }, async (request, reply) => {
    const auth = request.auth!;
    const data = await listBuyerRequirements(auth.companyId);
    return reply.code(200).send({ data });
  });

  app.post('/requirements', { preHandler: [requireAuth] }, async (request, reply) => {
    const auth = request.auth!;
    const payload = UpsertRequirementRequestSchema.parse(request.body);
    const requirement = await createBuyerRequirement(auth.companyId, payload);
    return reply.code(201).send({ requirement });
  });

  app.patch('/requirements/:id', { preHandler: [requireAuth] }, async (request, reply) => {
    const auth = request.auth!;
    const { id } = IdParamSchema.parse(request.params);
    const payload = UpsertRequirementRequestSchema.parse(request.body);
    const requirement = await updateBuyerRequirement(auth.companyId, id, payload);
    return reply.code(200).send({ requirement });
  });

  app.patch('/requirements/:id/status', { preHandler: [requireAuth] }, async (request, reply) => {
    const auth = request.auth!;
    const { id } = IdParamSchema.parse(request.params);
    const { status } = UpdateRequirementStatusSchema.parse(request.body);
    const requirement = await updateBuyerRequirementStatus(auth.companyId, id, status);
    return reply.code(200).send({ requirement });
  });

  app.delete('/requirements/:id', { preHandler: [requireAuth] }, async (request, reply) => {
    const auth = request.auth!;
    const { id } = IdParamSchema.parse(request.params);
    await deleteBuyerRequirement(auth.companyId, id);
    return reply.code(204).send();
  });
}
