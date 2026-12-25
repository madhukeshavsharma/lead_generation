import { randomInt } from 'node:crypto';
import { and, asc, desc, eq, inArray, or } from 'drizzle-orm';
import type { ALLOWED_BUSINESS_CATEGORIES } from '../../contracts/auth.js';
import { ERROR_CODES } from '../../contracts/common.js';
import type {
  CreateInquiryPayload,
  DealStatus,
  InquiryDecision,
  InquiryReportReason,
  InquirySourceType,
  InquiryStatus,
  TradeInquiry,
} from '../../contracts/inquiries.js';
import { requireDb } from '../../db/index.js';
import {
  companies,
  contactUnlocks,
  inquiries,
  inquiryMessages,
  tradeMatches,
  users,
} from '../../db/schema.js';
import { generatePrefixedId } from '../../shared/crypto.js';
import { AppError } from '../../shared/errors.js';
import { emitCompanyNotification, recordAuditLog } from '../events/notifications.service.js';
import { consumeCompanyQuota } from '../subscription/subscription.service.js';

type AllowedCategory = (typeof ALLOWED_BUSINESS_CATEGORIES)[number];
type InquiryRow = typeof inquiries.$inferSelect;
type MessageRow = typeof inquiryMessages.$inferSelect;

function maskNameWithStars(value: string): string {
  const trimmed = value.trim();
  if (!trimmed) return '****';
  if (trimmed.includes('*')) return trimmed;
  return trimmed
    .split(/\s+/)
    .map((word) => {
      if (word.length <= 1) return '*';
      const starCount = Math.min(Math.max(word.length - 1, 3), 6);
      return `${word[0]}${'*'.repeat(starCount)}`;
    })
    .join(' ');
}

function extractCountryOnly(location: string): string {
  const parts = location
    .split(',')
    .map((part) => part.trim())
    .filter(Boolean);
  return parts.at(-1) ?? location;
}

function mapInquiryRow(
  row: InquiryRow,
  messages: MessageRow[],
  viewerCompanyId: string,
): TradeInquiry {
  const isInitiator = row.ownerCompanyId === viewerCompanyId;
  const unlocked = Boolean(row.contactUnlocked);

  return {
    id: row.id,
    referenceCode: row.referenceCode,
    subject: row.subject,
    casNumber: row.casNumber,
    category: row.category as AllowedCategory,
    counterpartyUserId: isInitiator ? row.counterpartyUserId : row.ownerUserId,
    counterpartyCompanyId: isInitiator ? row.counterpartyCompanyId : row.ownerCompanyId,
    counterpartyCompany: unlocked
      ? row.counterpartyCompany
      : maskNameWithStars(row.counterpartyCompany),
    counterpartyContact: unlocked
      ? row.counterpartyContact
      : maskNameWithStars(row.counterpartyContact),
    counterpartyLocation: unlocked
      ? row.counterpartyLocation
      : extractCountryOnly(row.counterpartyLocation),
    ...(unlocked && row.counterpartyEmail ? { counterpartyEmail: row.counterpartyEmail } : {}),
    ...(unlocked && row.counterpartyPhone ? { counterpartyPhone: row.counterpartyPhone } : {}),
    contactUnlocked: unlocked,
    counterpartyVerified: row.counterpartyVerified,
    sourceType: row.sourceType as InquirySourceType,
    ...(row.sourceLeadId ? { sourceLeadId: row.sourceLeadId } : {}),
    quantityLabel: row.quantityLabel,
    incoterms: row.incoterms,
    status: row.status as InquiryStatus,
    dealStatus: row.dealStatus as DealStatus,
    responseDecision: row.responseDecision as InquiryDecision,
    hasUnreadReply: row.hasUnreadReply,
    isBlocked: row.isBlocked,
    isReported: row.isReported,
    reportReason: (row.reportReason as InquiryReportReason | null) ?? null,
    connectedAt: row.connectedAt.toISOString(),
    lastActivityAt: row.lastActivityAt.toISOString(),
    messages: messages.map((m) => {
      const mappedSender = isInitiator
        ? (m.sender as 'YOU' | 'COUNTERPARTY')
        : m.sender === 'COUNTERPARTY'
          ? 'YOU'
          : 'COUNTERPARTY';
      return {
        id: m.id,
        sender: mappedSender,
        ...(m.senderId ? { senderId: m.senderId } : {}),
        senderName:
          !unlocked && mappedSender === 'COUNTERPARTY'
            ? maskNameWithStars(m.senderName)
            : m.senderName,
        body: m.body,
        sentAt: m.sentAt.toISOString(),
      };
    }),
  };
}

async function getAuthorizedInquiry(
  inquiryId: string,
  companyId: string,
  options: { ownerOnly?: boolean } = {},
): Promise<{ row: InquiryRow; messages: MessageRow[]; isInitiator: boolean }> {
  const db = requireDb();
  const [row] = await db.select().from(inquiries).where(eq(inquiries.id, inquiryId)).limit(1);

  if (!row) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Inquiry not found.');
  }

  const isInitiator = row.ownerCompanyId === companyId;
  const isCounterparty = row.counterpartyCompanyId === companyId;
  if (!isInitiator && !isCounterparty) {
    throw new AppError(403, ERROR_CODES.FORBIDDEN, 'You do not have access to this inquiry.');
  }
  if (options.ownerOnly && !isInitiator) {
    throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Only the inquiry owner can perform this action.');
  }

  const messages = await db
    .select()
    .from(inquiryMessages)
    .where(eq(inquiryMessages.inquiryId, row.id))
    .orderBy(asc(inquiryMessages.sentAt));

  return { row, messages, isInitiator };
}

export async function listCompanyInquiries(companyId: string): Promise<TradeInquiry[]> {
  const db = requireDb();
  const rows = await db
    .select()
    .from(inquiries)
    .where(or(eq(inquiries.ownerCompanyId, companyId), eq(inquiries.counterpartyCompanyId, companyId)))
    .orderBy(desc(inquiries.lastActivityAt));

  if (rows.length === 0) return [];

  const allMessages = await db
    .select()
    .from(inquiryMessages)
    .where(
      inArray(
        inquiryMessages.inquiryId,
        rows.map((r) => r.id),
      ),
    )
    .orderBy(asc(inquiryMessages.sentAt));

  const messagesByInquiry = new Map<string, MessageRow[]>();
  for (const m of allMessages) {
    const bucket = messagesByInquiry.get(m.inquiryId) ?? [];
    bucket.push(m);
    messagesByInquiry.set(m.inquiryId, bucket);
  }

  return rows.map((row) => mapInquiryRow(row, messagesByInquiry.get(row.id) ?? [], companyId));
}

export async function createOrGetInquiry(
  userId: string,
  companyId: string,
  payload: CreateInquiryPayload,
): Promise<{ inquiry: TradeInquiry; created: boolean }> {
  const db = requireDb();

  // Prevent duplicate connect from same company on the same leadId
  const [existing] = await db
    .select()
    .from(inquiries)
    .where(and(eq(inquiries.ownerCompanyId, companyId), eq(inquiries.sourceLeadId, payload.leadId)))
    .limit(1);

  if (existing) {
    const msgs = await db
      .select()
      .from(inquiryMessages)
      .where(eq(inquiryMessages.inquiryId, existing.id))
      .orderBy(asc(inquiryMessages.sentAt));
    return { inquiry: mapInquiryRow(existing, msgs, companyId), created: false };
  }

  const [initiatorUserRows, counterpartyUserRows] = await Promise.all([
    db.select().from(users).where(eq(users.id, userId)).limit(1),
    db
      .select()
      .from(users)
      .innerJoin(companies, eq(users.companyId, companies.id))
      .where(eq(users.companyId, payload.counterpartyCompanyId))
      .limit(1),
  ]);

  const initiatorName = initiatorUserRows[0]?.fullName ?? 'Trade Representative';
  const targetRecord = counterpartyUserRows[0];
  const resolvedEmail = targetRecord?.users.email ?? null;
  const resolvedPhone = targetRecord?.users.phone ?? null;

  const now = new Date();
  const inquiryId = generatePrefixedId('inq');
  const referenceCode = `INQ-${now.getUTCFullYear()}-${randomInt(1000, 9999)}`;

  await db.transaction(async (tx) => {
    await consumeCompanyQuota(tx, companyId, 'COMPANY_CONTACT');

    await tx.insert(inquiries).values({
      id: inquiryId,
      referenceCode,
      ownerCompanyId: companyId,
      ownerUserId: userId,
      subject: payload.subject,
      casNumber: payload.casNumber,
      category: payload.category,
      counterpartyUserId: targetRecord?.users.id ?? payload.counterpartyUserId,
      counterpartyCompanyId: payload.counterpartyCompanyId,
      counterpartyCompany: targetRecord?.companies.name ?? payload.counterpartyCompany,
      counterpartyContact: targetRecord?.users.fullName ?? payload.counterpartyContact,
      counterpartyLocation: payload.counterpartyLocation,
      counterpartyEmail: resolvedEmail,
      counterpartyPhone: resolvedPhone,
      contactUnlocked: false,
      counterpartyVerified: targetRecord?.companies.verified ?? payload.counterpartyVerified,
      sourceType: payload.sourceType,
      sourceLeadId: payload.leadId,
      quantityLabel: payload.quantityLabel,
      incoterms: payload.incoterms,
      status: 'SENT',
      dealStatus: 'ACTIVE',
      responseDecision: 'PENDING',
      hasUnreadReply: false,
      isBlocked: false,
      isReported: false,
      reportReason: null,
      connectedAt: now,
      lastActivityAt: now,
    });

    await tx.insert(inquiryMessages).values({
      id: generatePrefixedId('msg'),
      inquiryId,
      sender: 'YOU',
      senderId: userId,
      senderName: initiatorName,
      body: payload.initialMessage,
      sentAt: now,
    });

    if (payload.sourceType === 'SMART_MATCH') {
      await tx
        .update(tradeMatches)
        .set({ status: 'CONTACTED' })
        .where(and(eq(tradeMatches.id, payload.leadId), eq(tradeMatches.ownerCompanyId, companyId)));
    }
  });

  const loaded = await getAuthorizedInquiry(inquiryId, companyId);
  await emitCompanyNotification({
    companyId: payload.counterpartyCompanyId,
    kind: 'INQUIRY_NEW',
    title: 'New Trade Inquiry Received',
    body: `${initiatorName} sent an inquiry for ${payload.subject}.`,
    targetRoute: '/inquiries',
    entityId: inquiryId,
  });
  return { inquiry: mapInquiryRow(loaded.row, loaded.messages, companyId), created: true };
}

export async function replyToInquiry(
  userId: string,
  companyId: string,
  inquiryId: string,
  body: string,
): Promise<TradeInquiry> {
  const db = requireDb();
  const { row, messages, isInitiator } = await getAuthorizedInquiry(inquiryId, companyId);

  if (row.isBlocked) {
    throw new AppError(403, ERROR_CODES.FORBIDDEN, 'Unblock this partner before sending replies.');
  }
  if (row.dealStatus === 'DEAL_CLOSED' || row.dealStatus === 'DEAL_DECLINED') {
    throw new AppError(
      409,
      ERROR_CODES.CONFLICT,
      'This deal has already been closed or declined and cannot receive new replies.',
    );
  }

  if (isInitiator) {
    if (row.responseDecision === 'ON_HOLD' || row.responseDecision === 'DECLINED') {
      throw new AppError(
        403,
        ERROR_CODES.FORBIDDEN,
        'Accept the partner inquiry before replying.',
      );
    }
    const hasCounterpartyMessage = messages.some((m) => m.sender === 'COUNTERPARTY');
    if (!hasCounterpartyMessage) {
      throw new AppError(
        403,
        ERROR_CODES.FORBIDDEN,
        'You cannot reply until the partner responds first.',
      );
    }
  }

  const [senderRow] = await db.select().from(users).where(eq(users.id, userId)).limit(1);
  const senderName = senderRow?.fullName ?? (isInitiator ? 'Trade Desk' : row.counterpartyContact);
  const now = new Date();
  const messageSender = isInitiator ? 'YOU' : 'COUNTERPARTY';
  const nextStatus: InquiryStatus = isInitiator
    ? 'NEGOTIATING'
    : messages.some((m) => m.sender === 'YOU')
      ? 'REPLIED'
      : 'REPLIED';

  await db.transaction(async (tx) => {
    await tx.insert(inquiryMessages).values({
      id: generatePrefixedId('msg'),
      inquiryId: row.id,
      sender: messageSender,
      senderId: userId,
      senderName,
      body: body.trim(),
      sentAt: now,
    });

    await tx
      .update(inquiries)
      .set({
        status: nextStatus,
        hasUnreadReply: !isInitiator,
        lastActivityAt: now,
      })
      .where(eq(inquiries.id, row.id));
  });

  const updated = await getAuthorizedInquiry(inquiryId, companyId);
  const recipientCompanyId = isInitiator ? row.counterpartyCompanyId : row.ownerCompanyId;
  await emitCompanyNotification({
    companyId: recipientCompanyId,
    kind: 'INQUIRY_REPLY',
    title: 'New Reply in Trade Inquiry',
    body: `${senderName}: ${body.trim().slice(0, 120)}`,
    targetRoute: '/inquiries',
    entityId: row.id,
  });
  return mapInquiryRow(updated.row, updated.messages, companyId);
}

export async function markInquiryRead(companyId: string, inquiryId: string): Promise<TradeInquiry> {
  await getAuthorizedInquiry(inquiryId, companyId);
  const db = requireDb();

  await db
    .update(inquiries)
    .set({ hasUnreadReply: false })
    .where(eq(inquiries.id, inquiryId));

  const updated = await getAuthorizedInquiry(inquiryId, companyId);
  return mapInquiryRow(updated.row, updated.messages, companyId);
}

export async function updateInquiryDealStatus(
  companyId: string,
  inquiryId: string,
  dealStatus: DealStatus,
): Promise<TradeInquiry> {
  const { row } = await getAuthorizedInquiry(inquiryId, companyId);

  if (
    (row.dealStatus === 'DEAL_CLOSED' || row.dealStatus === 'DEAL_DECLINED') &&
    row.dealStatus !== dealStatus
  ) {
    throw new AppError(
      409,
      ERROR_CODES.CONFLICT,
      'Deal status is irreversible once marked Deal Closed or Deal Declined.',
    );
  }

  const db = requireDb();
  await db
    .update(inquiries)
    .set({ dealStatus, lastActivityAt: new Date() })
    .where(eq(inquiries.id, inquiryId));

  const updated = await getAuthorizedInquiry(inquiryId, companyId);
  return mapInquiryRow(updated.row, updated.messages, companyId);
}

export async function setInquiryResponseDecision(
  companyId: string,
  inquiryId: string,
  decision: Exclude<InquiryDecision, 'PENDING'>,
): Promise<TradeInquiry> {
  const { row } = await getAuthorizedInquiry(inquiryId, companyId);
  const db = requireDb();

  const nextStatus =
    decision === 'ACCEPTED' && row.status === 'SENT' ? 'REPLIED' : row.status;

  await db
    .update(inquiries)
    .set({
      responseDecision: decision,
      status: nextStatus,
      hasUnreadReply: false,
      lastActivityAt: new Date(),
    })
    .where(eq(inquiries.id, inquiryId));

  const updated = await getAuthorizedInquiry(inquiryId, companyId);
  return mapInquiryRow(updated.row, updated.messages, companyId);
}

export async function setInquiryBlocked(
  companyId: string,
  inquiryId: string,
  blocked: boolean,
): Promise<TradeInquiry> {
  await getAuthorizedInquiry(inquiryId, companyId);
  const db = requireDb();

  await db
    .update(inquiries)
    .set({ isBlocked: blocked, lastActivityAt: new Date() })
    .where(eq(inquiries.id, inquiryId));

  const updated = await getAuthorizedInquiry(inquiryId, companyId);
  return mapInquiryRow(updated.row, updated.messages, companyId);
}

export async function reportInquiryPartner(
  companyId: string,
  inquiryId: string,
  reason: InquiryReportReason,
): Promise<TradeInquiry> {
  await getAuthorizedInquiry(inquiryId, companyId);
  const db = requireDb();

  await db
    .update(inquiries)
    .set({
      isReported: true,
      reportReason: reason,
      lastActivityAt: new Date(),
    })
    .where(eq(inquiries.id, inquiryId));

  const updated = await getAuthorizedInquiry(inquiryId, companyId);
  return mapInquiryRow(updated.row, updated.messages, companyId);
}

export async function unlockInquiryContactDetails(
  userId: string,
  companyId: string,
  inquiryId: string,
): Promise<TradeInquiry> {
  const db = requireDb();
  const { row, isInitiator } = await getAuthorizedInquiry(inquiryId, companyId);
  const targetCompanyId = isInitiator ? row.counterpartyCompanyId : row.ownerCompanyId;

  await db.transaction(async (tx) => {
    const [existingUnlock] = await tx
      .select()
      .from(contactUnlocks)
      .where(
        and(
          eq(contactUnlocks.viewerCompanyId, companyId),
          eq(contactUnlocks.inquiryId, row.id),
        ),
      )
      .limit(1);

    if (!existingUnlock) {
      await consumeCompanyQuota(tx, companyId, 'COMPANY_VIEW');

      await tx.insert(contactUnlocks).values({
        id: generatePrefixedId('unl'),
        viewerCompanyId: companyId,
        viewerUserId: userId,
        inquiryId: row.id,
        targetCompanyId,
        creditsDeducted: 1,
      });
    }

    const [partnerUser] = await tx
      .select()
      .from(users)
      .where(eq(users.companyId, targetCompanyId))
      .limit(1);

    await tx
      .update(inquiries)
      .set({
        contactUnlocked: true,
        ...(isInitiator && partnerUser
          ? {
              counterpartyEmail: row.counterpartyEmail ?? partnerUser.email,
              counterpartyPhone: row.counterpartyPhone ?? partnerUser.phone ?? null,
            }
          : {}),
      })
      .where(eq(inquiries.id, row.id));
  });

  const updated = await getAuthorizedInquiry(inquiryId, companyId);
  await recordAuditLog({
    companyId,
    actorUserId: userId,
    action: 'CONTACT_UNLOCKED',
    targetType: 'COMPANY',
    targetId: targetCompanyId,
    metadata: { inquiryId: row.id, creditsDeducted: 1 },
  });
  return mapInquiryRow(updated.row, updated.messages, companyId);
}
