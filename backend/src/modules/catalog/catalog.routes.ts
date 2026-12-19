import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import {
  UpdateProductStatusSchema,
  UpsertProductRequestSchema,
} from '../../contracts/catalog.js';
import { requireAuth } from '../../shared/authGuard.js';
import {
  createSupplierProduct,
  deleteSupplierProduct,
  listSupplierProducts,
  updateSupplierProduct,
  updateSupplierProductStatus,
} from './catalog.service.js';

const IdParamSchema = z.object({ id: z.string().trim().min(1) });

export async function registerCatalogRoutes(app: FastifyInstance): Promise<void> {
  app.get('/products', { preHandler: [requireAuth] }, async (request, reply) => {
    const auth = request.auth!;
    const data = await listSupplierProducts(auth.companyId);
    return reply.code(200).send({ data });
  });

  app.post('/products', { preHandler: [requireAuth] }, async (request, reply) => {
    const auth = request.auth!;
    const payload = UpsertProductRequestSchema.parse(request.body);
    const product = await createSupplierProduct(auth.companyId, payload);
    return reply.code(201).send({ product });
  });

  app.patch('/products/:id', { preHandler: [requireAuth] }, async (request, reply) => {
    const auth = request.auth!;
    const { id } = IdParamSchema.parse(request.params);
    const payload = UpsertProductRequestSchema.parse(request.body);
    const product = await updateSupplierProduct(auth.companyId, id, payload);
    return reply.code(200).send({ product });
  });

  app.patch('/products/:id/status', { preHandler: [requireAuth] }, async (request, reply) => {
    const auth = request.auth!;
    const { id } = IdParamSchema.parse(request.params);
    const { status } = UpdateProductStatusSchema.parse(request.body);
    const product = await updateSupplierProductStatus(auth.companyId, id, status);
    return reply.code(200).send({ product });
  });

  app.delete('/products/:id', { preHandler: [requireAuth] }, async (request, reply) => {
    const auth = request.auth!;
    const { id } = IdParamSchema.parse(request.params);
    await deleteSupplierProduct(auth.companyId, id);
    return reply.code(204).send();
  });
}
