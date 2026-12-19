import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import {
  CreateInquiryPayloadSchema,
  ReportInquirySchema,
  SendInquiryReplySchema,
  SetInquiryBlockSchema,
  SetInquiryDecisionSchema,
  UpdateDealStatusSchema,
} from '../../contracts/inquiries.js';
import { requireAuth } from '../../shared/authGuard.js';
import {
  createOrGetInquiry,
  listCompanyInquiries,
  markInquiryRead,
  replyToInquiry,
  reportInquiryPartner,
  setInquiryBlocked,
  setInquiryResponseDecision,
  unlockInquiryContactDetails,
  updateInquiryDealStatus,
} from './inquiries.service.js';

const IdParamSchema = z.object({ id: z.string().trim().min(1) });

export async function registerInquiriesRoutes(app: FastifyInstance): Promise<void> {
  app.get('/inquiries', { preHandler: [requireAuth] }, async (request, reply) => {
    const auth = request.auth!;
    const data = await listCompanyInquiries(auth.companyId);
    return reply.code(200).send({ data });
  });

  app.post('/inquiries', { preHandler: [requireAuth] }, async (request, reply) => {
    const auth = request.auth!;
    const payload = CreateInquiryPayloadSchema.parse(request.body);
    const { inquiry, created } = await createOrGetInquiry(auth.userId, auth.companyId, payload);
    return reply.code(created ? 201 : 200).send({ data: inquiry });
  });

  app.post('/inquiries/:id/replies', { preHandler: [requireAuth] }, async (request, reply) => {
    const auth = request.auth!;
    const { id } = IdParamSchema.parse(request.params);
    const { body } = SendInquiryReplySchema.parse(request.body);
    const data = await replyToInquiry(auth.userId, auth.companyId, id, body);
    return reply.code(200).send({ data });
  });

  app.patch('/inquiries/:id/read', { preHandler: [requireAuth] }, async (request, reply) => {
    const auth = request.auth!;
    const { id } = IdParamSchema.parse(request.params);
    const data = await markInquiryRead(auth.companyId, id);
    return reply.code(200).send({ data });
  });

  app.patch('/inquiries/:id/deal-status', { preHandler: [requireAuth] }, async (request, reply) => {
    const auth = request.auth!;
    const { id } = IdParamSchema.parse(request.params);
    const { dealStatus } = UpdateDealStatusSchema.parse(request.body);
    const data = await updateInquiryDealStatus(auth.companyId, id, dealStatus);
    return reply.code(200).send({ data });
  });

  app.patch('/inquiries/:id/decision', { preHandler: [requireAuth] }, async (request, reply) => {
    const auth = request.auth!;
    const { id } = IdParamSchema.parse(request.params);
    const { decision } = SetInquiryDecisionSchema.parse(request.body);
    const data = await setInquiryResponseDecision(auth.companyId, id, decision);
    return reply.code(200).send({ data });
  });

  app.patch('/inquiries/:id/block', { preHandler: [requireAuth] }, async (request, reply) => {
    const auth = request.auth!;
    const { id } = IdParamSchema.parse(request.params);
    const { blocked } = SetInquiryBlockSchema.parse(request.body);
    const data = await setInquiryBlocked(auth.companyId, id, blocked);
    return reply.code(200).send({ data });
  });

  app.post('/inquiries/:id/report', { preHandler: [requireAuth] }, async (request, reply) => {
    const auth = request.auth!;
    const { id } = IdParamSchema.parse(request.params);
    const { reason } = ReportInquirySchema.parse(request.body);
    const data = await reportInquiryPartner(auth.companyId, id, reason);
    return reply.code(200).send({ data });
  });

  app.post('/inquiries/:id/unlock-contact', { preHandler: [requireAuth] }, async (request, reply) => {
    const auth = request.auth!;
    const { id } = IdParamSchema.parse(request.params);
    const data = await unlockInquiryContactDetails(auth.userId, auth.companyId, id);
    return reply.code(200).send({ data });
  });
}
