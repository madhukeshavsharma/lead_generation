import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { CreateFavoriteSchema } from '../../contracts/favorites.js';
import { requireAuth } from '../../shared/authGuard.js';
import {
  addCompanyFavorite,
  listCompanyFavorites,
  removeCompanyFavorite,
} from './favorites.service.js';

const FavoriteParamSchema = z.object({ id: z.string().trim().min(1) });

export async function registerFavoritesRoutes(app: FastifyInstance): Promise<void> {
  app.get('/favorites', { preHandler: [requireAuth] }, async (request, reply) => {
    const auth = request.auth!;
    const data = await listCompanyFavorites(auth.companyId);
    return reply.code(200).send({ data });
  });

  app.post('/favorites', { preHandler: [requireAuth] }, async (request, reply) => {
    const auth = request.auth!;
    const payload = CreateFavoriteSchema.parse(request.body);
    const { item, created } = await addCompanyFavorite(auth.userId, auth.companyId, payload);
    return reply.code(created ? 201 : 200).send({ data: item });
  });

  app.delete('/favorites/:id', { preHandler: [requireAuth] }, async (request, reply) => {
    const auth = request.auth!;
    const { id } = FavoriteParamSchema.parse(request.params);
    await removeCompanyFavorite(auth.companyId, id);
    return reply.code(204).send();
  });
}
