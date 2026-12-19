import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { CreateSupportTicketSchema } from '../../contracts/support.js';
import { requireAuth } from '../../shared/authGuard.js';
import {
  createSupportTicket,
  listCompanySupportTickets,
  resolveSupportTicket,
} from './support.service.js';

const IdParamSchema = z.object({ id: z.string().trim().min(1) });

export async function registerSupportRoutes(app: FastifyInstance): Promise<void> {
  app.get('/support/tickets', { preHandler: [requireAuth] }, async (request, reply) => {
    const auth = request.auth!;
    const data = await listCompanySupportTickets(auth.companyId);
    return reply.code(200).send({ data });
  });

  app.post('/support/tickets', { preHandler: [requireAuth] }, async (request, reply) => {
    const auth = request.auth!;
    const payload = CreateSupportTicketSchema.parse(request.body);
    const data = await createSupportTicket(auth.userId, auth.companyId, payload);
    return reply.code(201).send({ data });
  });

  app.patch('/support/tickets/:id/resolve', { preHandler: [requireAuth] }, async (request, reply) => {
    const auth = request.auth!;
    const { id } = IdParamSchema.parse(request.params);
    const data = await resolveSupportTicket(auth.companyId, id);
    return reply.code(200).send({ data });
  });
}
