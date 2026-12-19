import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import {
  ChangePasswordRequestSchema,
  UpdateProfileRequestSchema,
  UploadProfileDocumentSchema,
} from '../../contracts/auth.js';
import { requireAuth } from '../../shared/authGuard.js';
import {
  changeUserPassword,
  deleteCompanyDocument,
  getProfileByUserId,
  updateProfileByUserId,
  uploadCompanyDocument,
} from './profile.service.js';

const DocParamSchema = z.object({ docId: z.string().trim().min(1) });

export async function registerProfileRoutes(app: FastifyInstance): Promise<void> {
  app.get('/profile', { preHandler: [requireAuth] }, async (request, reply) => {
    const auth = request.auth!;
    const user = await getProfileByUserId(auth.userId);
    return reply.code(200).send({ user });
  });

  app.patch('/profile', { preHandler: [requireAuth] }, async (request, reply) => {
    const auth = request.auth!;
    const payload = UpdateProfileRequestSchema.parse(request.body);
    const user = await updateProfileByUserId(auth.userId, auth.companyId, payload);
    return reply.code(200).send({ user });
  });

  app.post('/profile/change-password', { preHandler: [requireAuth] }, async (request, reply) => {
    const auth = request.auth!;
    const payload = ChangePasswordRequestSchema.parse(request.body);
    const result = await changeUserPassword(auth.userId, payload);
    return reply.code(200).send(result);
  });

  app.post('/profile/documents', { preHandler: [requireAuth] }, async (request, reply) => {
    const auth = request.auth!;
    const payload = UploadProfileDocumentSchema.parse(request.body);
    const document = await uploadCompanyDocument(auth.userId, auth.companyId, payload);
    return reply.code(201).send({ document });
  });

  app.delete('/profile/documents/:docId', { preHandler: [requireAuth] }, async (request, reply) => {
    const auth = request.auth!;
    const { docId } = DocParamSchema.parse(request.params);
    await deleteCompanyDocument(auth.companyId, docId);
    return reply.code(204).send();
  });
}
