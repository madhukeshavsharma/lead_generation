import { and, desc, eq } from 'drizzle-orm';
import { ERROR_CODES } from '../../contracts/common.js';
import type {
  AuditLogEntry,
  NotificationItem,
  NotificationKind,
} from '../../contracts/v5.js';
import { requireDb } from '../../db/index.js';
import { auditLogs, companies, notifications } from '../../db/schema.js';
import { generatePrefixedId } from '../../shared/crypto.js';
import { AppError } from '../../shared/errors.js';
import { platformEventBus } from '../../shared/eventBus.js';

function mapNotification(row: typeof notifications.$inferSelect): NotificationItem {
  return {
    id: row.id,
    kind: row.kind as NotificationKind,
    title: row.title,
    body: row.body,
    targetRoute: row.targetRoute,
    ...(row.entityId ? { entityId: row.entityId } : {}),
    isRead: row.isRead,
    createdAt: row.createdAt.toISOString(),
  };
}

export async function emitCompanyNotification(params: {
  companyId: string;
  userId?: string;
  kind: NotificationKind;
  title: string;
  body: string;
  targetRoute: string;
  entityId?: string;
}): Promise<NotificationItem | null> {
  const db = requireDb();

  // Skip persisting if counterparty company is an external placeholder not registered in companies table
  const [compExists] = await db
    .select({ id: companies.id })
    .from(companies)
    .where(eq(companies.id, params.companyId))
    .limit(1);

  if (!compExists) {
    return null;
  }

  const now = new Date();
  const [created] = await db
    .insert(notifications)
    .values({
      id: generatePrefixedId('ntf'),
      companyId: params.companyId,
      userId: params.userId ?? null,
      kind: params.kind,
      title: params.title,
      body: params.body,
      targetRoute: params.targetRoute,
      entityId: params.entityId ?? null,
      isRead: false,
      createdAt: now,
    })
    .returning();

  if (!created) return null;
  const dto = mapNotification(created);
  platformEventBus.emitCompanyEvent({
    type: 'notification',
    companyId: params.companyId,
    data: dto,
  });
  return dto;
}

export async function recordAuditLog(params: {
  companyId: string;
  actorUserId: string;
  action: string;
  targetType: string;
  targetId: string;
  metadata?: Record<string, unknown>;
}): Promise<void> {
  const db = requireDb();
  await db.insert(auditLogs).values({
    id: generatePrefixedId('aud'),
    companyId: params.companyId,
    actorUserId: params.actorUserId,
    action: params.action,
    targetType: params.targetType,
    targetId: params.targetId,
    metadata: params.metadata ?? {},
    createdAt: new Date(),
  });
}

export async function listCompanyNotifications(
  companyId: string,
): Promise<{ data: NotificationItem[]; unreadCount: number }> {
  const db = requireDb();
  const rows = await db
    .select()
    .from(notifications)
    .where(eq(notifications.companyId, companyId))
    .orderBy(desc(notifications.createdAt))
    .limit(50);

  const data = rows.map(mapNotification);
  const unreadCount = data.filter((item) => !item.isRead).length;
  return { data, unreadCount };
}

export async function markNotificationRead(
  companyId: string,
  notificationId: string,
): Promise<NotificationItem> {
  const db = requireDb();
  const [existing] = await db
    .select()
    .from(notifications)
    .where(eq(notifications.id, notificationId))
    .limit(1);

  if (!existing) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Notification not found.');
  }
  if (existing.companyId !== companyId) {
    throw new AppError(403, ERROR_CODES.FORBIDDEN, 'You do not have access to this notification.');
  }

  const [updated] = await db
    .update(notifications)
    .set({ isRead: true })
    .where(and(eq(notifications.id, notificationId), eq(notifications.companyId, companyId)))
    .returning();

  if (!updated) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Notification not found.');
  }
  return mapNotification(updated);
}

export async function markAllNotificationsRead(companyId: string): Promise<number> {
  const db = requireDb();
  const updated = await db
    .update(notifications)
    .set({ isRead: true })
    .where(and(eq(notifications.companyId, companyId), eq(notifications.isRead, false)))
    .returning({ id: notifications.id });
  return updated.length;
}

export async function listCompanyAuditLogs(companyId: string): Promise<AuditLogEntry[]> {
  const db = requireDb();
  const rows = await db
    .select()
    .from(auditLogs)
    .where(eq(auditLogs.companyId, companyId))
    .orderBy(desc(auditLogs.createdAt))
    .limit(100);

  return rows.map((row) => ({
    id: row.id,
    actorUserId: row.actorUserId,
    action: row.action,
    targetType: row.targetType,
    targetId: row.targetId,
    metadata: row.metadata,
    createdAt: row.createdAt.toISOString(),
  }));
}
