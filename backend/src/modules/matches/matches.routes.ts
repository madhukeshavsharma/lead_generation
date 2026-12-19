import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { UpdateMatchStatusSchema } from '../../contracts/matches.js';
import { requireAuth } from '../../shared/authGuard.js';
import { recomputeAndListMatches, updateMatchStatus } from './matches.service.js';

const IdParamSchema = z.object({ id: z.string().trim().min(1) });

export async function registerMatchesRoutes(app: FastifyInstance): Promise<void> {
  app.get('/matches', { preHandler: [requireAuth] }, async (request, reply) => {
    const auth = request.auth!;
    const data = await recomputeAndListMatches(auth.companyId);
    return reply.code(200).send({ data });
  });

  app.patch('/matches/:id/status', { preHandler: [requireAuth] }, async (request, reply) => {
    const auth = request.auth!;
    const { id } = IdParamSchema.parse(request.params);
    const { status } = UpdateMatchStatusSchema.parse(request.body);
    const match = await updateMatchStatus(auth.companyId, id, status);
    return reply.code(200).send({ match });
  });
}
