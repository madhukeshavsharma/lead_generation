import { randomInt } from 'node:crypto';
import { desc, eq } from 'drizzle-orm';
import { ERROR_CODES } from '../../contracts/common.js';
import type {
  CreateSupportTicketPayload,
  SupportCategory,
  SupportPriority,
  SupportTicket,
  SupportTicketStatus,
} from '../../contracts/support.js';
import { requireDb } from '../../db/index.js';
import { supportTickets } from '../../db/schema.js';
import { generatePrefixedId } from '../../shared/crypto.js';
import { AppError } from '../../shared/errors.js';
import { emitCompanyNotification } from '../events/notifications.service.js';

type TicketRow = typeof supportTickets.$inferSelect;

function mapTicketRow(row: TicketRow): SupportTicket {
  return {
    id: row.id,
    ticketNumber: row.ticketNumber,
    category: row.category as SupportCategory,
    priority: row.priority as SupportPriority,
    status: row.status as SupportTicketStatus,
    subject: row.subject,
    description: row.description,
    ...(row.referenceCode ? { referenceCode: row.referenceCode } : {}),
    ...(row.latestResponse ? { latestResponse: row.latestResponse } : {}),
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

export async function listCompanySupportTickets(companyId: string): Promise<SupportTicket[]> {
  const db = requireDb();
  const rows = await db
    .select()
    .from(supportTickets)
    .where(eq(supportTickets.companyId, companyId))
    .orderBy(desc(supportTickets.updatedAt));
  return rows.map(mapTicketRow);
}

export async function createSupportTicket(
  userId: string,
  companyId: string,
  payload: CreateSupportTicketPayload,
): Promise<SupportTicket> {
  const db = requireDb();
  const now = new Date();
  const id = generatePrefixedId('tkt');
  const ticketNumber = `SUP-${now.getUTCFullYear()}-${randomInt(1000, 9999)}`;

  const [created] = await db
    .insert(supportTickets)
    .values({
      id,
      ticketNumber,
      companyId,
      userId,
      category: payload.category,
      priority: payload.priority,
      status: 'OPEN',
      subject: payload.subject,
      description: payload.description,
      referenceCode: payload.referenceCode ?? null,
      latestResponse:
        'Ticket received by Sofons Partner Support. Target response within 4 business hours.',
      createdAt: now,
      updatedAt: now,
    })
    .returning();

  if (!created) {
    throw new AppError(500, ERROR_CODES.INTERNAL_ERROR, 'Failed to create support ticket.');
  }
  return mapTicketRow(created);
}

export async function resolveSupportTicket(
  companyId: string,
  ticketId: string,
): Promise<SupportTicket> {
  const db = requireDb();
  const [existing] = await db
    .select()
    .from(supportTickets)
    .where(eq(supportTickets.id, ticketId))
    .limit(1);

  if (!existing) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Support ticket not found.');
  }
  if (existing.companyId !== companyId) {
    throw new AppError(403, ERROR_CODES.FORBIDDEN, 'You do not have access to this ticket.');
  }

  const [updated] = await db
    .update(supportTickets)
    .set({
      status: 'RESOLVED',
      latestResponse: 'Marked as resolved by partner.',
      updatedAt: new Date(),
    })
    .where(eq(supportTickets.id, ticketId))
    .returning();

  if (!updated) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Support ticket not found.');
  }
  await emitCompanyNotification({
    companyId,
    kind: 'SUPPORT_UPDATE',
    title: `Support Ticket ${updated.ticketNumber} Resolved`,
    body: `${updated.subject} was marked resolved.`,
    targetRoute: '/support',
    entityId: updated.id,
  });
  return mapTicketRow(updated);
}
