import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import {
  ReviewKycDocumentSchema,
  SubmitKycSchema,
  VerifyCompanySchema,
} from '../../contracts/v5.js';
import { requireAdmin, requireAuth } from '../../shared/authGuard.js';
import {
  getCompanyKycStatus,
  listAdminKycQueue,
  reviewKycDocument,
  submitCompanyKyc,
  verifyCompanyAccount,
} from './kyc.service.js';

const DocReviewParamSchema = z.object({
  companyId: z.string().trim().min(1),
  docId: z.string().trim().min(1),
});

const CompanyParamSchema = z.object({
  companyId: z.string().trim().min(1),
});

export async function registerKycRoutes(app: FastifyInstance): Promise<void> {
  app.get('/kyc/status', { preHandler: [requireAuth] }, async (request, reply) => {
    const auth = request.auth!;
    const data = await getCompanyKycStatus(auth.companyId);
    return reply.code(200).send({ data });
  });

  app.post('/kyc/submit', { preHandler: [requireAuth] }, async (request, reply) => {
    const auth = request.auth!;
    const { notes } = SubmitKycSchema.parse(request.body ?? {});
    const data = await submitCompanyKyc(auth.userId, auth.companyId, notes);
    return reply.code(200).send({ data });
  });

  app.get('/admin/kyc/queue', { preHandler: [requireAdmin] }, async (_request, reply) => {
    const data = await listAdminKycQueue();
    return reply.code(200).send({ data });
  });

  app.patch(
    '/admin/kyc/documents/:companyId/:docId',
    { preHandler: [requireAdmin] },
    async (request, reply) => {
      const auth = request.auth!;
      const { companyId, docId } = DocReviewParamSchema.parse(request.params);
      const { status, notes } = ReviewKycDocumentSchema.parse(request.body);
      const data = await reviewKycDocument({
        adminUserId: auth.userId,
        companyId,
        docId,
        status,
        notes,
      });
      return reply.code(200).send({ data });
    },
  );

  app.patch(
    '/admin/kyc/companies/:companyId/verify',
    { preHandler: [requireAdmin] },
    async (request, reply) => {
      const auth = request.auth!;
      const { companyId } = CompanyParamSchema.parse(request.params);
      const { verified, notes } = VerifyCompanySchema.parse(request.body);
      const data = await verifyCompanyAccount({
        adminUserId: auth.userId,
        companyId,
        verified,
        notes,
      });
      return reply.code(200).send({ data });
    },
  );
}
