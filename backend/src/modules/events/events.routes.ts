import type { FastifyInstance } from 'fastify';
import { z } from 'zod';
import { EVENTS_POLL_INTERVAL_MS, type EventsPollResponse } from '../../contracts/v5.js';
import { requireAuth } from '../../shared/authGuard.js';
import { platformEventBus } from '../../shared/eventBus.js';
import {
  listCompanyAuditLogs,
  listCompanyNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from './notifications.service.js';

const IdParamSchema = z.object({ id: z.string().trim().min(1) });

export async function registerEventsRoutes(app: FastifyInstance): Promise<void> {
  const activeStreamClosers = new Set<() => void>();

  app.addHook('onClose', async () => {
    for (const close of activeStreamClosers) {
      close();
    }
    activeStreamClosers.clear();
  });

  app.get('/notifications', { preHandler: [requireAuth] }, async (request, reply) => {
    const auth = request.auth!;
    const result = await listCompanyNotifications(auth.companyId);
    return reply.code(200).send(result);
  });

  app.patch('/notifications/read-all', { preHandler: [requireAuth] }, async (request, reply) => {
    const auth = request.auth!;
    const updatedCount = await markAllNotificationsRead(auth.companyId);
    return reply.code(200).send({ updatedCount });
  });

  app.patch('/notifications/:id/read', { preHandler: [requireAuth] }, async (request, reply) => {
    const auth = request.auth!;
    const { id } = IdParamSchema.parse(request.params);
    const data = await markNotificationRead(auth.companyId, id);
    return reply.code(200).send({ data });
  });

  app.get('/audit-logs', { preHandler: [requireAuth] }, async (request, reply) => {
    const auth = request.auth!;
    const data = await listCompanyAuditLogs(auth.companyId);
    return reply.code(200).send({ data });
  });

  app.get('/events', { preHandler: [requireAuth] }, async (request, reply) => {
    const auth = request.auth!;
    const acceptHeader = (request.headers.accept ?? '').toLowerCase();
    const wantsJsonPoll =
      acceptHeader.includes('application/json') && !acceptHeader.includes('text/event-stream');

    if (wantsJsonPoll) {
      const result = await listCompanyNotifications(auth.companyId);
      const payload: EventsPollResponse = {
        data: result.data,
        unreadCount: result.unreadCount,
        serverTime: new Date().toISOString(),
        pollIntervalMs: EVENTS_POLL_INTERVAL_MS,
      };
      return reply.code(200).header('Cache-Control', 'no-store').send(payload);
    }

    reply.hijack();

    const res = reply.raw;
    res.writeHead(200, {
      'Content-Type': 'text/event-stream; charset=utf-8',
      'Cache-Control': 'no-cache, no-transform',
      Connection: 'keep-alive',
    });

    const writeEvent = (eventName: string, payload: unknown) => {
      if (!res.writableEnded) {
        res.write(`event: ${eventName}\ndata: ${JSON.stringify(payload)}\n\n`);
      }
    };

    writeEvent('connected', {
      companyId: auth.companyId,
      connectedAt: new Date().toISOString(),
    });

    const unsubscribe = platformEventBus.subscribeCompany(auth.companyId, (event) => {
      writeEvent(event.type, event.data);
    });

    const heartbeat = setInterval(() => {
      if (!res.writableEnded) {
        res.write(': keepalive\n\n');
      }
    }, 25_000);
    heartbeat.unref();

    const cleanup = () => {
      clearInterval(heartbeat);
      unsubscribe();
      activeStreamClosers.delete(cleanup);
      if (!res.writableEnded) {
        res.end();
      }
    };

    activeStreamClosers.add(cleanup);
    request.raw.once('close', cleanup);
  });
}
