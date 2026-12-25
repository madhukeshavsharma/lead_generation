import type { FastifyInstance } from 'fastify';
import {
  AdminVerifyAndQuotaSchema,
  SUBSCRIPTION_PLANS,
  UpgradeSubscriptionRequestSchema,
} from '../../contracts/subscription.js';
import { requireAdmin, requireAuth } from '../../shared/authGuard.js';
import {
  adminVerifyAndSetSubscription,
  getCompanySubscription,
  upgradeCompanySubscription,
} from './subscription.service.js';

export async function registerSubscriptionRoutes(app: FastifyInstance): Promise<void> {
  app.get('/subscription/plans', async (_request, reply) => {
    return reply.code(200).send({ plans: SUBSCRIPTION_PLANS });
  });

  app.get('/subscription', { preHandler: [requireAuth] }, async (request, reply) => {
    const auth = request.auth!;
    const result = await getCompanySubscription(auth.companyId);
    return reply.code(200).send({ data: result.summary, plans: result.plans });
  });

  app.post('/subscription/upgrade', { preHandler: [requireAuth] }, async (request, reply) => {
    const auth = request.auth!;
    const payload = UpgradeSubscriptionRequestSchema.parse(request.body);
    const updated = await upgradeCompanySubscription(auth.userId, auth.companyId, payload);
    return reply.code(200).send({ data: updated });
  });

  app.patch(
    '/admin/subscriptions/:companyId',
    { preHandler: [requireAdmin] },
    async (request, reply) => {
      const auth = request.auth!;
      const { companyId } = request.params as { companyId: string };
      const payload = AdminVerifyAndQuotaSchema.parse(request.body);
      const updated = await adminVerifyAndSetSubscription(auth.userId, companyId, payload);
      return reply.code(200).send({ data: updated });
    },
  );
}
