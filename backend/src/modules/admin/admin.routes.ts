import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import {
  AdminAccountsQuerySchema,
  AdminListingsQuerySchema,
  AdminPublicContactsQuerySchema,
  AdminSupportTicketsQuerySchema,
  CreateAdminAccountSchema,
  CreateAdminSupportTicketSchema,
  ResolveAdminReportSchema,
  UpdateAdminAccountStatusSchema,
  UpdateAdminListingStatusSchema,
  UpdateAdminSupportTicketSchema,
} from '../../contracts/admin.js';
import { ChangePasswordRequestSchema } from '../../contracts/auth.js';
import { requireAdmin } from '../../shared/authGuard.js';
import { createRateLimiter } from '../../shared/rateLimit.js';
import {
  changeAdminPassword,
  createAdminSupportTicket,
  createSingleAdminAccount,
  getAdminCompanyDossier,
  getAdminOverviewMetrics,
  hasAdminAccount,
  listAdminAccounts,
  listAdminAuditLogs,
  listAdminListings,
  listAdminPublicContacts,
  listAdminReportedInquiries,
  listAdminSupportTickets,
  resolveAdminReport,
  updateAdminAccountStatus,
  updateAdminListingStatus,
  updateAdminSupportTicket,
} from './admin.service.js';

const CompanyIdParamSchema = z.object({ companyId: z.string().trim().min(1) });
const IdParamSchema = z.object({ id: z.string().trim().min(1) });
const ListingParamSchema = z.object({
  kind: z.enum(['PRODUCT', 'REQUIREMENT']),
  id: z.string().trim().min(1),
});

export async function registerAdminRoutes(app: FastifyInstance): Promise<void> {
  const adminCreateRateLimit = createRateLimiter({
    namespace: 'admin-create',
    maxRequests: 15,
    windowMs: 60_000,
  });

  app.get('/admin/exists', async (_request, reply) => {
    const exists = await hasAdminAccount();
    return reply.code(200).send({ exists });
  });

  app.post('/admin/create', { preHandler: [adminCreateRateLimit] }, async (request, reply) => {
    const payload = CreateAdminAccountSchema.parse(request.body);
    const result = await createSingleAdminAccount(payload);
    return reply.code(201).send(result);
  });

  app.post('/admin/change-password', { preHandler: [requireAdmin] }, async (request, reply) => {
    const auth = request.auth!;
    const payload = ChangePasswordRequestSchema.parse(request.body);
    const result = await changeAdminPassword(auth.userId, auth.companyId, payload);
    return reply.code(200).send(result);
  });

  app.get('/admin/overview', { preHandler: [requireAdmin] }, async (_request, reply) => {
    const data = await getAdminOverviewMetrics();
    return reply.code(200).send({ data });
  });

  app.get('/admin/accounts', { preHandler: [requireAdmin] }, async (request, reply) => {
    const query = AdminAccountsQuerySchema.parse(request.query);
    const data = await listAdminAccounts(query);
    return reply.code(200).send({ data });
  });

  app.get('/admin/accounts/:companyId', { preHandler: [requireAdmin] }, async (request, reply) => {
    const { companyId } = CompanyIdParamSchema.parse(request.params);
    const data = await getAdminCompanyDossier(companyId);
    return reply.code(200).send({ data });
  });

  app.patch(
    '/admin/accounts/:companyId/status',
    { preHandler: [requireAdmin] },
    async (request, reply) => {
      const auth = request.auth!;
      const { companyId } = CompanyIdParamSchema.parse(request.params);
      const payload = UpdateAdminAccountStatusSchema.parse(request.body);
      const data = await updateAdminAccountStatus(
        auth.userId,
        companyId,
        payload,
        auth.companyId,
      );
      return reply.code(200).send({ data });
    },
  );

  app.get('/admin/listings', { preHandler: [requireAdmin] }, async (request, reply) => {
    const query = AdminListingsQuerySchema.parse(request.query);
    const data = await listAdminListings(query);
    return reply.code(200).send({ data });
  });

  app.patch(
    '/admin/listings/:kind/:id/status',
    { preHandler: [requireAdmin] },
    async (request, reply) => {
      const auth = request.auth!;
      const { kind, id } = ListingParamSchema.parse(request.params);
      const { status, reason } = UpdateAdminListingStatusSchema.parse(request.body);
      const data = await updateAdminListingStatus(auth.userId, kind, id, status, reason);
      return reply.code(200).send({ data });
    },
  );

  app.get('/admin/moderation/reports', { preHandler: [requireAdmin] }, async (_request, reply) => {
    const data = await listAdminReportedInquiries();
    return reply.code(200).send({ data });
  });

  app.patch(
    '/admin/moderation/reports/:id',
    { preHandler: [requireAdmin] },
    async (request, reply) => {
      const auth = request.auth!;
      const { id } = IdParamSchema.parse(request.params);
      const { action, notes } = ResolveAdminReportSchema.parse(request.body);
      const data = await resolveAdminReport(auth.userId, id, action, notes);
      return reply.code(200).send({ data });
    },
  );

  app.get('/admin/support/tickets', { preHandler: [requireAdmin] }, async (request, reply) => {
    const query = AdminSupportTicketsQuerySchema.parse(request.query);
    const data = await listAdminSupportTickets(query);
    return reply.code(200).send({ data });
  });

  app.post('/admin/support/tickets', { preHandler: [requireAdmin] }, async (request, reply) => {
    const auth = request.auth!;
    const payload = CreateAdminSupportTicketSchema.parse(request.body);
    const data = await createAdminSupportTicket(auth.userId, auth.companyId, payload);
    return reply.code(201).send({ data });
  });

  app.get('/admin/support/contacts', { preHandler: [requireAdmin] }, async (request, reply) => {
    const query = AdminPublicContactsQuerySchema.parse(request.query);
    const data = await listAdminPublicContacts(query);
    return reply.code(200).send({ data });
  });

  app.patch('/admin/support/tickets/:id', { preHandler: [requireAdmin] }, async (request, reply) => {
    const auth = request.auth!;
    const { id } = IdParamSchema.parse(request.params);
    const { status, latestResponse } = UpdateAdminSupportTicketSchema.parse(request.body);
    const data = await updateAdminSupportTicket(auth.userId, id, status, latestResponse);
    return reply.code(200).send({ data });
  });

  app.get('/admin/audit-logs', { preHandler: [requireAdmin] }, async (request, reply) => {
    const query = z
      .object({
        companyId: z.string().trim().optional(),
        action: z.string().trim().optional(),
      })
      .parse(request.query);
    const data = await listAdminAuditLogs(query);
    return reply.code(200).send({ data });
  });
}
