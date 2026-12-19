import type { FastifyInstance } from 'fastify';
import { ContactInquiryRequestSchema } from '../../contracts/contact.js';
import { createRateLimiter } from '../../shared/rateLimit.js';
import { submitPublicContactInquiry } from './contact.service.js';

export async function registerContactRoutes(app: FastifyInstance): Promise<void> {
  const contactRateLimit = createRateLimiter({
    namespace: 'public-contact',
    maxRequests: 15,
    windowMs: 60_000,
  });

  app.post('/contact', { preHandler: [contactRateLimit] }, async (request, reply) => {
    const payload = ContactInquiryRequestSchema.parse(request.body);
    const result = await submitPublicContactInquiry(payload);
    return reply.code(201).send(result);
  });
}
