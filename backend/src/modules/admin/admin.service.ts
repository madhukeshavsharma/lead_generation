import { randomInt } from 'node:crypto';
import { desc, eq, inArray, sql } from 'drizzle-orm';
import type {
  AdminAccountSummary,
  AdminAuditLogItem,
  AdminCompanyDossier,
  AdminListingItem,
  AdminOverviewMetrics,
  AdminPublicContactItem,
  AdminReportedInquiryItem,
  AdminSupportTicketItem,
  CreateAdminAccountPayload,
  CreateAdminSupportTicketPayload,
  UpdateAdminAccountStatusPayload,
} from '../../contracts/admin.js';
import type { ChangePasswordPayload, MessageResponse, UserProfile } from '../../contracts/auth.js';
import { ERROR_CODES } from '../../contracts/common.js';
import type { VerificationStatus } from '../../contracts/v5.js';
import { requireDb } from '../../db/index.js';
import {
  auditLogs,
  buyerRequirements,
  companies,
  companyDocuments,
  inquiries,
  inquiryMessages,
  publicContactSubmissions,
  supplierProducts,
  supportTickets,
  users,
} from '../../db/schema.js';
import { generatePrefixedId, hashPassword } from '../../shared/crypto.js';
import { AppError } from '../../shared/errors.js';
import { findUserWithCompanyById, mapToUserProfile } from '../auth/auth.repository.js';
import { emitCompanyNotification, recordAuditLog } from '../events/notifications.service.js';
import { changeUserPassword } from '../profile/profile.service.js';
import {
  buildVerifiedFreeTierUpdate,
  mapCompanySubscriptionSummary,
} from '../subscription/subscription.service.js';

export async function getAdminOverviewMetrics(): Promise<AdminOverviewMetrics> {
  const db = requireDb();
  const [companyRows, productRows, reqRows, reportedRows, openTickets, publicContacts] =
    await Promise.all([
      db.select().from(companies),
      db.select({ status: supplierProducts.status }).from(supplierProducts),
      db.select({ status: buyerRequirements.status }).from(buyerRequirements),
      db.select({ id: inquiries.id, isReported: inquiries.isReported }).from(inquiries),
      db.select({ id: supportTickets.id, status: supportTickets.status }).from(supportTickets),
      db.select({ id: publicContactSubmissions.id }).from(publicContactSubmissions),
    ]);

  return {
    totalCompanies: companyRows.length,
    pendingVerificationCount: companyRows.filter(
      (c) => !c.verified && c.accountStatus === 'PENDING_VERIFICATION',
    ).length,
    activeCompaniesCount: companyRows.filter((c) => c.accountStatus === 'ACTIVE').length,
    suspendedCompaniesCount: companyRows.filter((c) => c.accountStatus === 'SUSPENDED').length,
    freeTierCount: companyRows.filter((c) => c.subscriptionTier === 'FREE').length,
    paidTierCount: companyRows.filter(
      (c) =>
        c.subscriptionTier === 'STARTER' ||
        c.subscriptionTier === 'GROWTH' ||
        c.subscriptionTier === 'ENTERPRISE',
    ).length,
    publishedProductsCount: productRows.filter((p) => p.status === 'PUBLISHED').length,
    openRequirementsCount: reqRows.filter((r) => r.status === 'OPEN').length,
    reportedInquiriesCount: reportedRows.filter((i) => i.isReported).length,
    openSupportTicketsCount: openTickets.filter((t) => t.status !== 'RESOLVED').length,
    publicContactsCount: publicContacts.length,
  };
}

export async function listAdminAccounts(filters: {
  accountStatus: string;
  tier: string;
  q: string;
}): Promise<AdminAccountSummary[]> {
  const db = requireDb();
  const [companyRows, userRows, docRows, productRows, reqRows] = await Promise.all([
    db.select().from(companies).orderBy(desc(companies.createdAt)),
    db.select().from(users),
    db.select({ companyId: companyDocuments.companyId }).from(companyDocuments),
    db.select({ companyId: supplierProducts.companyId }).from(supplierProducts),
    db.select({ companyId: buyerRequirements.companyId }).from(buyerRequirements),
  ]);

  const userByCompany = new Map<string, (typeof userRows)[number]>();
  for (const u of userRows) {
    if (!userByCompany.has(u.companyId)) {
      userByCompany.set(u.companyId, u);
    }
  }

  const countByCompany = (rows: Array<{ companyId: string }>) => {
    const map = new Map<string, number>();
    for (const row of rows) {
      map.set(row.companyId, (map.get(row.companyId) ?? 0) + 1);
    }
    return map;
  };

  const docCounts = countByCompany(docRows);
  const productCounts = countByCompany(productRows);
  const reqCounts = countByCompany(reqRows);
  const q = filters.q.trim().toLowerCase();

  return companyRows
    .map((company): AdminAccountSummary => {
      const subscription = mapCompanySubscriptionSummary(company);
      const primaryUser = userByCompany.get(company.id);
      return {
        companyId: company.id,
        companyName: company.name,
        city: company.city ?? null,
        country: company.country ?? null,
        verified: company.verified,
        accountStatus: subscription.accountStatus,
        kycStatus: company.kycStatus,
        subscription,
        primaryUserId: primaryUser?.id ?? null,
        primaryUserName: primaryUser?.fullName ?? null,
        primaryUserEmail: primaryUser?.email ?? null,
        primaryUserPhone: primaryUser?.phone ?? null,
        documentCount: docCounts.get(company.id) ?? 0,
        productCount: productCounts.get(company.id) ?? 0,
        requirementCount: reqCounts.get(company.id) ?? 0,
        createdAt: company.createdAt.toISOString(),
        updatedAt: company.updatedAt.toISOString(),
      };
    })
    .filter((item) => {
      if (filters.accountStatus !== 'ALL' && item.accountStatus !== filters.accountStatus) {
        return false;
      }
      if (filters.tier !== 'ALL' && item.subscription.tier !== filters.tier) {
        return false;
      }
      if (!q) return true;
      return (
        item.companyId.toLowerCase().includes(q) ||
        item.companyName.toLowerCase().includes(q) ||
        (item.primaryUserName ?? '').toLowerCase().includes(q) ||
        (item.primaryUserEmail ?? '').toLowerCase().includes(q) ||
        (item.country ?? '').toLowerCase().includes(q)
      );
    });
}

export async function getAdminCompanyDossier(companyId: string): Promise<AdminCompanyDossier> {
  const db = requireDb();
  const [company] = await db.select().from(companies).where(eq(companies.id, companyId)).limit(1);
  if (!company) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Company not found.');
  }

  const [companyUsers, docs, products, reqs] = await Promise.all([
    db.select().from(users).where(eq(users.companyId, companyId)),
    db
      .select()
      .from(companyDocuments)
      .where(eq(companyDocuments.companyId, companyId))
      .orderBy(desc(companyDocuments.uploadedAt)),
    db.select({ id: supplierProducts.id }).from(supplierProducts).where(eq(supplierProducts.companyId, companyId)),
    db.select({ id: buyerRequirements.id }).from(buyerRequirements).where(eq(buyerRequirements.companyId, companyId)),
  ]);

  const subscription = mapCompanySubscriptionSummary(company);
  const primaryUser = companyUsers[0];

  return {
    companyId: company.id,
    companyName: company.name,
    city: company.city ?? null,
    country: company.country ?? null,
    verified: company.verified,
    accountStatus: subscription.accountStatus,
    kycStatus: company.kycStatus,
    subscription,
    primaryUserId: primaryUser?.id ?? null,
    primaryUserName: primaryUser?.fullName ?? null,
    primaryUserEmail: primaryUser?.email ?? null,
    primaryUserPhone: primaryUser?.phone ?? null,
    documentCount: docs.length,
    productCount: products.length,
    requirementCount: reqs.length,
    createdAt: company.createdAt.toISOString(),
    updatedAt: company.updatedAt.toISOString(),
    bio: company.bio ?? null,
    tradeRole: company.tradeRole,
    legalEntityType: company.legalEntityType,
    yearEstablished: company.yearEstablished,
    website: company.website,
    gstVatNumber: company.gstVatNumber,
    cinRegistrationNo: company.cinRegistrationNo,
    iecCode: company.iecCode,
    dunsNumber: company.dunsNumber,
    drugLicenseNo: company.drugLicenseNo,
    cdscoReachNumber: company.cdscoReachNumber,
    plantAddress: company.plantAddress,
    businessSegments: company.businessSegments,
    certifications: company.certifications,
    pharmacopeiaGrades: company.pharmacopeiaGrades,
    incoterms: company.incoterms,
    annualCapacity: company.annualCapacity,
    cleanroomStandard: company.cleanroomStandard,
    packagingColdChain: company.packagingColdChain,
    primaryCasNumbers: company.primaryCasNumbers,
    users: companyUsers.map((u) => ({
      id: u.id,
      fullName: u.fullName,
      email: u.email,
      phone: u.phone ?? null,
      role: u.role,
      emailVerified: u.emailVerified,
      createdAt: u.createdAt.toISOString(),
    })),
    documents: docs.map((d) => ({
      id: d.id,
      docType: d.docType,
      fileName: d.fileName,
      mimeType: d.mimeType,
      sizeBytes: d.sizeBytes,
      certificateNumber: d.certificateNumber,
      expiryDate: d.expiryDate,
      verificationStatus: d.verificationStatus as VerificationStatus,
      reviewNotes: d.reviewNotes,
      reviewedAt: d.reviewedAt ? d.reviewedAt.toISOString() : null,
      uploadedAt: d.uploadedAt.toISOString(),
      ...(d.dataUrl ? { dataUrl: d.dataUrl } : {}),
    })),
  };
}

export async function updateAdminAccountStatus(
  adminUserId: string,
  companyId: string,
  payload: UpdateAdminAccountStatusPayload,
  adminCompanyId?: string,
): Promise<AdminAccountSummary> {
  const db = requireDb();
  const [existing] = await db.select().from(companies).where(eq(companies.id, companyId)).limit(1);
  if (!existing) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Company not found.');
  }

  if (
    adminCompanyId &&
    adminCompanyId === companyId &&
    payload.accountStatus !== 'ACTIVE'
  ) {
    throw new AppError(
      400,
      ERROR_CODES.VALIDATION_ERROR,
      'You cannot suspend or place your own administrator organization on verification hold.',
    );
  }

  const now = new Date();
  if (payload.accountStatus === 'ACTIVE') {
    const needsFreeTier = existing.subscriptionTier === 'PENDING';
    await db
      .update(companies)
      .set(
        needsFreeTier
          ? {
              ...buildVerifiedFreeTierUpdate(now),
              kycStatus: 'VERIFIED',
            }
          : {
              verified: true,
              accountStatus: 'ACTIVE',
              kycStatus: 'VERIFIED',
              updatedAt: now,
            },
      )
      .where(eq(companies.id, companyId));

    await db
      .update(users)
      .set({ emailVerified: true, updatedAt: now })
      .where(eq(users.companyId, companyId));
  } else {
    await db
      .update(companies)
      .set({
        accountStatus: payload.accountStatus,
        ...(payload.accountStatus === 'PENDING_VERIFICATION' ? { verified: false } : {}),
        updatedAt: now,
      })
      .where(eq(companies.id, companyId));
  }

  await recordAuditLog({
    companyId,
    actorUserId: adminUserId,
    action: `ACCOUNT_STATUS_${payload.accountStatus}`,
    targetType: 'COMPANY',
    targetId: companyId,
    metadata: { reason: payload.reason },
  });

  if (payload.accountStatus === 'ACTIVE') {
    await emitCompanyNotification({
      companyId,
      kind: 'KYC_VERIFIED',
      title: 'Account Verified & Free Tier Activated',
      body: 'Your organization account is active with Free Tier quotas (10 Buyer Leads, 1 Supplier Lead, 1 Company Contact).',
      targetRoute: '/profile',
      entityId: companyId,
    });
  }

  const all = await listAdminAccounts({ accountStatus: 'ALL', tier: 'ALL', q: companyId });
  const found = all.find((item) => item.companyId === companyId);
  if (!found) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Company not found after update.');
  }
  return found;
}

export async function listAdminListings(filters: {
  kind: 'ALL' | 'PRODUCT' | 'REQUIREMENT';
  category: string;
  q: string;
}): Promise<AdminListingItem[]> {
  const db = requireDb();
  const [companyRows, products, requirements] = await Promise.all([
    db.select({ id: companies.id, name: companies.name }).from(companies),
    filters.kind === 'REQUIREMENT'
      ? Promise.resolve([])
      : db.select().from(supplierProducts).orderBy(desc(supplierProducts.updatedAt)),
    filters.kind === 'PRODUCT'
      ? Promise.resolve([])
      : db.select().from(buyerRequirements).orderBy(desc(buyerRequirements.updatedAt)),
  ]);

  const companyNameMap = new Map(companyRows.map((c) => [c.id, c.name]));

  const combined: AdminListingItem[] = [
    ...products.map((p) => ({
      id: p.id,
      kind: 'PRODUCT' as const,
      companyId: p.companyId,
      companyName: companyNameMap.get(p.companyId) ?? p.companyId,
      title: p.title,
      code: p.sku,
      category: p.category,
      status: p.status,
      quantityLabel: `MOQ ${p.moq.toLocaleString()} ${p.unit}`,
      location: p.originCountry,
      updatedAt: p.updatedAt.toISOString(),
    })),
    ...requirements.map((r) => ({
      id: r.id,
      kind: 'REQUIREMENT' as const,
      companyId: r.companyId,
      companyName: companyNameMap.get(r.companyId) ?? r.companyId,
      title: r.title,
      code: r.referenceCode,
      category: r.category,
      status: r.status,
      quantityLabel: `${r.requiredQty.toLocaleString()} ${r.unit}`,
      location: r.deliveryCountry,
      updatedAt: r.updatedAt.toISOString(),
    })),
  ];

  const q = filters.q.trim().toLowerCase();
  return combined
    .filter((item) => {
      if (filters.category !== 'ALL' && item.category !== filters.category) return false;
      if (!q) return true;
      return (
        item.title.toLowerCase().includes(q) ||
        item.code.toLowerCase().includes(q) ||
        item.companyName.toLowerCase().includes(q) ||
        item.companyId.toLowerCase().includes(q)
      );
    })
    .sort((a, b) => b.updatedAt.localeCompare(a.updatedAt));
}

export async function updateAdminListingStatus(
  adminUserId: string,
  kind: 'PRODUCT' | 'REQUIREMENT',
  id: string,
  status: string,
  reason: string,
): Promise<{ id: string; kind: 'PRODUCT' | 'REQUIREMENT'; status: string }> {
  const db = requireDb();

  if (kind === 'PRODUCT') {
    const allowed = new Set(['DRAFT', 'PUBLISHED', 'PAUSED', 'ARCHIVED']);
    if (!allowed.has(status)) {
      throw new AppError(400, ERROR_CODES.VALIDATION_ERROR, `Invalid product status "${status}".`);
    }
    const [updated] = await db
      .update(supplierProducts)
      .set({ status, updatedAt: new Date() })
      .where(eq(supplierProducts.id, id))
      .returning();
    if (!updated) {
      throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Supplier product not found.');
    }
    await recordAuditLog({
      companyId: updated.companyId,
      actorUserId: adminUserId,
      action: 'ADMIN_PRODUCT_STATUS_UPDATED',
      targetType: 'SUPPLIER_PRODUCT',
      targetId: updated.id,
      metadata: { status, reason },
    });
    return { id: updated.id, kind: 'PRODUCT', status: updated.status };
  }

  const allowedReq = new Set(['DRAFT', 'OPEN', 'IN_REVIEW', 'AWARDED', 'CLOSED']);
  if (!allowedReq.has(status)) {
    throw new AppError(400, ERROR_CODES.VALIDATION_ERROR, `Invalid requirement status "${status}".`);
  }
  const [updated] = await db
    .update(buyerRequirements)
    .set({ status, updatedAt: new Date() })
    .where(eq(buyerRequirements.id, id))
    .returning();
  if (!updated) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Buyer requirement not found.');
  }
  await recordAuditLog({
    companyId: updated.companyId,
    actorUserId: adminUserId,
    action: 'ADMIN_REQUIREMENT_STATUS_UPDATED',
    targetType: 'BUYER_REQUIREMENT',
    targetId: updated.id,
    metadata: { status, reason },
  });
  return { id: updated.id, kind: 'REQUIREMENT', status: updated.status };
}

export async function listAdminReportedInquiries(): Promise<AdminReportedInquiryItem[]> {
  const db = requireDb();
  const [inqRows, companyRows] = await Promise.all([
    db.select().from(inquiries).orderBy(desc(inquiries.lastActivityAt)),
    db.select({ id: companies.id, name: companies.name }).from(companies),
  ]);

  const flagged = inqRows.filter((i) => i.isReported || i.isBlocked);
  if (flagged.length === 0) return [];

  const msgRows = await db
    .select({ inquiryId: inquiryMessages.inquiryId })
    .from(inquiryMessages)
    .where(
      inArray(
        inquiryMessages.inquiryId,
        flagged.map((f) => f.id),
      ),
    );
  const msgCountMap = new Map<string, number>();
  for (const m of msgRows) {
    msgCountMap.set(m.inquiryId, (msgCountMap.get(m.inquiryId) ?? 0) + 1);
  }
  const companyMap = new Map(companyRows.map((c) => [c.id, c.name]));

  return flagged.map((row) => ({
    id: row.id,
    referenceCode: row.referenceCode,
    subject: row.subject,
    category: row.category,
    ownerCompanyId: row.ownerCompanyId,
    ownerCompanyName: companyMap.get(row.ownerCompanyId) ?? row.ownerCompanyId,
    counterpartyCompanyId: row.counterpartyCompanyId,
    counterpartyCompanyName:
      companyMap.get(row.counterpartyCompanyId) ?? row.counterpartyCompany,
    isReported: row.isReported,
    isBlocked: row.isBlocked,
    reportReason: row.reportReason ?? null,
    dealStatus: row.dealStatus,
    messageCount: msgCountMap.get(row.id) ?? 0,
    lastActivityAt: row.lastActivityAt.toISOString(),
  }));
}

export async function resolveAdminReport(
  adminUserId: string,
  inquiryId: string,
  action: 'DISMISS_REPORT' | 'CLOSE_DEAL' | 'SUSPEND_TARGET',
  notes: string,
): Promise<{ id: string; action: string }> {
  const db = requireDb();
  const [inq] = await db.select().from(inquiries).where(eq(inquiries.id, inquiryId)).limit(1);
  if (!inq) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Inquiry not found.');
  }

  if (action === 'DISMISS_REPORT') {
    await db
      .update(inquiries)
      .set({ isReported: false, reportReason: null })
      .where(eq(inquiries.id, inquiryId));
  } else if (action === 'CLOSE_DEAL') {
    await db
      .update(inquiries)
      .set({ dealStatus: 'DEAL_DECLINED', isReported: false })
      .where(eq(inquiries.id, inquiryId));
  } else {
    await db
      .update(companies)
      .set({ accountStatus: 'SUSPENDED', updatedAt: new Date() })
      .where(eq(companies.id, inq.counterpartyCompanyId));
    await db
      .update(inquiries)
      .set({ dealStatus: 'DEAL_DECLINED' })
      .where(eq(inquiries.id, inquiryId));
  }

  await recordAuditLog({
    companyId: inq.ownerCompanyId,
    actorUserId: adminUserId,
    action: `ADMIN_MODERATION_${action}`,
    targetType: 'INQUIRY',
    targetId: inq.id,
    metadata: { counterpartyCompanyId: inq.counterpartyCompanyId, notes },
  });

  return { id: inq.id, action };
}

export async function listAdminSupportTickets(filters: {
  status: string;
  priority?: string;
  category?: string;
  q?: string;
}): Promise<AdminSupportTicketItem[]> {
  const db = requireDb();
  const [ticketRows, companyRows, userRows] = await Promise.all([
    db.select().from(supportTickets).orderBy(desc(supportTickets.updatedAt)),
    db.select({ id: companies.id, name: companies.name }).from(companies),
    db
      .select({
        id: users.id,
        fullName: users.fullName,
        email: users.email,
        phone: users.phone,
      })
      .from(users),
  ]);

  const companyMap = new Map(companyRows.map((c) => [c.id, c.name]));
  const userMap = new Map(userRows.map((u) => [u.id, u]));
  const q = (filters.q ?? '').trim().toLowerCase();

  return ticketRows
    .map((t): AdminSupportTicketItem => {
      const user = userMap.get(t.userId);
      const companyName = companyMap.get(t.companyId) ?? t.companyId;
      return {
        id: t.id,
        ticketNumber: t.ticketNumber,
        companyId: t.companyId,
        companyName,
        userId: t.userId,
        userName: t.createdByAdmin ? 'Admin' : (user?.fullName ?? 'Partner User'),
        userEmail: user?.email ?? t.userId,
        userPhone: user?.phone ?? null,
        category: t.category,
        priority: t.priority,
        status: t.status,
        subject: t.subject,
        description: t.description,
        referenceCode: t.referenceCode ?? null,
        latestResponse: t.latestResponse ?? null,
        createdByAdmin: Boolean(t.createdByAdmin),
        createdAt: t.createdAt.toISOString(),
        updatedAt: t.updatedAt.toISOString(),
      };
    })
    .filter((item) => {
      if (filters.status && filters.status !== 'ALL' && item.status !== filters.status) {
        return false;
      }
      if (filters.priority && filters.priority !== 'ALL' && item.priority !== filters.priority) {
        return false;
      }
      if (filters.category && filters.category !== 'ALL' && item.category !== filters.category) {
        return false;
      }
      if (!q) return true;
      return (
        item.ticketNumber.toLowerCase().includes(q) ||
        item.subject.toLowerCase().includes(q) ||
        item.description.toLowerCase().includes(q) ||
        item.companyName.toLowerCase().includes(q) ||
        item.companyId.toLowerCase().includes(q) ||
        item.userName.toLowerCase().includes(q) ||
        item.userEmail.toLowerCase().includes(q) ||
        (item.referenceCode ?? '').toLowerCase().includes(q)
      );
    });
}

export async function listAdminPublicContacts(filters: {
  topic: string;
  q: string;
}): Promise<AdminPublicContactItem[]> {
  const db = requireDb();
  const rows = await db
    .select()
    .from(publicContactSubmissions)
    .orderBy(desc(publicContactSubmissions.createdAt));

  const q = filters.q.trim().toLowerCase();

  return rows
    .filter((row) => {
      if (filters.topic !== 'ALL' && row.topic !== filters.topic) {
        return false;
      }
      if (!q) return true;
      return (
        row.referenceId.toLowerCase().includes(q) ||
        row.fullName.toLowerCase().includes(q) ||
        row.email.toLowerCase().includes(q) ||
        (row.companyName ?? '').toLowerCase().includes(q) ||
        row.message.toLowerCase().includes(q)
      );
    })
    .map((row) => ({
      id: row.id,
      referenceId: row.referenceId,
      fullName: row.fullName,
      email: row.email,
      companyName: row.companyName ?? null,
      phone: row.phone ?? null,
      topic: row.topic,
      message: row.message,
      createdAt: row.createdAt.toISOString(),
    }));
}

export async function createAdminSupportTicket(
  adminUserId: string,
  adminCompanyId: string,
  payload: CreateAdminSupportTicketPayload,
): Promise<AdminSupportTicketItem> {
  const db = requireDb();
  const targetCompanyId = payload.companyId ?? adminCompanyId;

  const [targetCompany] = await db
    .select({ id: companies.id, name: companies.name })
    .from(companies)
    .where(eq(companies.id, targetCompanyId))
    .limit(1);

  if (!targetCompany) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Target organization not found.');
  }

  const now = new Date();
  const id = generatePrefixedId('tkt');
  const ticketNumber = `SUP-${now.getUTCFullYear()}-${randomInt(1000, 9999)}`;
  const isCrossCompany = targetCompanyId !== adminCompanyId;

  await db.insert(supportTickets).values({
    id,
    ticketNumber,
    companyId: targetCompanyId,
    userId: adminUserId,
    category: payload.category,
    priority: payload.priority,
    status: payload.status ?? 'OPEN',
    subject: payload.subject.trim(),
    description: payload.description.trim(),
    referenceCode: payload.referenceCode ?? null,
    latestResponse: isCrossCompany ? 'Support ticket created by Admin.' : null,
    createdByAdmin: true,
    createdAt: now,
    updatedAt: now,
  });

  if (isCrossCompany) {
    await emitCompanyNotification({
      companyId: targetCompanyId,
      kind: 'SUPPORT_UPDATE',
      title: `New Admin Support Ticket ${ticketNumber}`,
      body: payload.subject.trim(),
      targetRoute: '/support',
      entityId: id,
    });
  }

  await recordAuditLog({
    companyId: targetCompanyId,
    actorUserId: adminUserId,
    action: 'ADMIN_SUPPORT_TICKET_CREATED',
    targetType: 'SUPPORT_TICKET',
    targetId: id,
    metadata: { ticketNumber, category: payload.category, priority: payload.priority },
  });

  const rows = await listAdminSupportTickets({ status: 'ALL' });
  const item = rows.find((r) => r.id === id);
  if (!item) {
    throw new AppError(500, ERROR_CODES.INTERNAL_ERROR, 'Created ticket could not be loaded.');
  }
  return item;
}

export async function updateAdminSupportTicket(
  adminUserId: string,
  ticketId: string,
  status: 'OPEN' | 'IN_REVIEW' | 'RESOLVED',
  latestResponse: string,
): Promise<AdminSupportTicketItem> {
  const db = requireDb();
  const [updated] = await db
    .update(supportTickets)
    .set({
      status,
      latestResponse: latestResponse.trim(),
      updatedAt: new Date(),
    })
    .where(eq(supportTickets.id, ticketId))
    .returning();

  if (!updated) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Support ticket not found.');
  }

  await emitCompanyNotification({
    companyId: updated.companyId,
    kind: 'SUPPORT_UPDATE',
    title: `Support Ticket ${updated.ticketNumber} Updated`,
    body: latestResponse.trim().slice(0, 140),
    targetRoute: '/support',
    entityId: updated.id,
  });

  await recordAuditLog({
    companyId: updated.companyId,
    actorUserId: adminUserId,
    action: 'ADMIN_SUPPORT_TICKET_UPDATED',
    targetType: 'SUPPORT_TICKET',
    targetId: updated.id,
    metadata: { status },
  });

  const rows = await listAdminSupportTickets({ status: 'ALL' });
  const item = rows.find((r) => r.id === updated.id);
  if (!item) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Support ticket not found.');
  }
  return item;
}

export async function listAdminAuditLogs(filters: {
  companyId?: string;
  action?: string;
}): Promise<AdminAuditLogItem[]> {
  const db = requireDb();
  const [logs, companyRows] = await Promise.all([
    db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(200),
    db.select({ id: companies.id, name: companies.name }).from(companies),
  ]);

  const companyMap = new Map(companyRows.map((c) => [c.id, c.name]));

  return logs
    .filter((entry) => {
      if (filters.companyId && entry.companyId !== filters.companyId) return false;
      if (filters.action && entry.action !== filters.action) return false;
      return true;
    })
    .map((entry) => ({
      id: entry.id,
      companyId: entry.companyId,
      companyName: companyMap.get(entry.companyId) ?? entry.companyId,
      actorUserId: entry.actorUserId,
      action: entry.action,
      targetType: entry.targetType,
      targetId: entry.targetId,
      metadata: entry.metadata,
      createdAt: entry.createdAt.toISOString(),
    }));
}

export async function hasAdminAccount(): Promise<boolean> {
  const db = requireDb();
  const rows = await db
    .select({ id: users.id })
    .from(users)
    .where(eq(users.role, 'ADMIN'))
    .limit(1);
  return rows.length > 0;
}

export async function createSingleAdminAccount(
  payload: CreateAdminAccountPayload,
): Promise<{ user: UserProfile; message: string }> {
  const db = requireDb();
  const emailLower = payload.email.trim().toLowerCase();
  const passwordHash = await hashPassword(payload.password);
  const companyId = generatePrefixedId('cmp');
  const userId = generatePrefixedId('usr');
  const now = new Date();

  await db.transaction(async (tx) => {
    // Serialize admin bootstrap checks across concurrent requests
    await tx.execute(sql`SELECT pg_advisory_xact_lock(90421001)`);

    const existingAdmins = await tx
      .select({ id: users.id })
      .from(users)
      .where(eq(users.role, 'ADMIN'))
      .limit(1);

    if (existingAdmins.length > 0) {
      throw new AppError(
        409,
        ERROR_CODES.CONFLICT,
        'An administrator account already exists. Maximum 1 admin account is allowed.',
      );
    }

    const existingEmail = await tx
      .select({ id: users.id })
      .from(users)
      .where(eq(sql`lower(${users.email})`, emailLower))
      .limit(1);

    if (existingEmail.length > 0) {
      throw new AppError(
        409,
        ERROR_CODES.CONFLICT,
        'An account with this email address already exists.',
      );
    }

    await tx.insert(companies).values({
      id: companyId,
      name: payload.companyName.trim(),
      city: 'Bengaluru',
      country: 'India',
      bio: 'Sofons Platform Administration Organization.',
      tradeRole: 'Platform Operations',
      legalEntityType: 'LLP',
      yearEstablished: String(now.getUTCFullYear()),
      website: 'https://admin.sofons.com',
      verified: true,
      accountStatus: 'ACTIVE',
      kycStatus: 'VERIFIED',
      subscriptionTier: 'ENTERPRISE',
      buyerLeadLimit: 100,
      buyerLeadRemaining: 100,
      supplierLeadLimit: 100,
      supplierLeadRemaining: 100,
      companyContactLimit: 100,
      companyContactRemaining: 100,
      companyViewLimit: 100,
      subscriptionUnlockCredits: 100,
      subscriptionUpdatedAt: now,
      createdAt: now,
      updatedAt: now,
    });

    await tx.insert(users).values({
      id: userId,
      companyId,
      fullName: payload.fullName.trim(),
      email: emailLower,
      passwordHash,
      phone: payload.phone ?? null,
      role: 'ADMIN',
      emailVerified: true,
      createdAt: now,
      updatedAt: now,
    });
  });

  await recordAuditLog({
    companyId,
    actorUserId: userId,
    action: 'ADMIN_ACCOUNT_CREATED',
    targetType: 'USER',
    targetId: userId,
    metadata: { email: emailLower },
  });

  const hydrated = await findUserWithCompanyById(userId);
  if (!hydrated) {
    throw new AppError(500, ERROR_CODES.INTERNAL_ERROR, 'Created admin account could not be loaded.');
  }

  return {
    user: mapToUserProfile(hydrated.user, hydrated.company, hydrated.documents),
    message: 'Admin account created successfully.',
  };
}

export async function changeAdminPassword(
  adminUserId: string,
  companyId: string,
  payload: ChangePasswordPayload,
): Promise<MessageResponse> {
  const result = await changeUserPassword(adminUserId, payload);
  await recordAuditLog({
    companyId,
    actorUserId: adminUserId,
    action: 'ADMIN_PASSWORD_CHANGED',
    targetType: 'USER',
    targetId: adminUserId,
    metadata: {},
  });
  return result;
}
