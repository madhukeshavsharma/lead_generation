import { eq, gte, and, sql } from 'drizzle-orm';
import { ERROR_CODES, type QuotaType } from '../../contracts/common.js';
import {
  FREE_TIER_QUOTAS,
  SUBSCRIPTION_PLANS,
  type AdminVerifyAndQuotaPayload,
  type SubscriptionPlanSpec,
  type SubscriptionSummary,
  type SubscriptionTier,
  type UpgradeSubscriptionPayload,
} from '../../contracts/subscription.js';
import { requireDb } from '../../db/index.js';
import { companies } from '../../db/schema.js';
import { AppError } from '../../shared/errors.js';
import { emitCompanyNotification, recordAuditLog } from '../events/notifications.service.js';

type CompanyRow = typeof companies.$inferSelect;
type DbUpdater = Pick<ReturnType<typeof requireDb>, 'update'>;

function getPlanName(tier: SubscriptionTier): string {
  if (tier === 'PENDING') return 'Pending Verification';
  return SUBSCRIPTION_PLANS.find((p) => p.tier === tier)?.name ?? 'Free Tier';
}

export function mapCompanySubscriptionSummary(company: CompanyRow): SubscriptionSummary {
  const tier = (company.subscriptionTier as SubscriptionTier) || 'PENDING';
  const accountStatus =
    (company.accountStatus as SubscriptionSummary['accountStatus']) ||
    (company.verified ? 'ACTIVE' : 'PENDING_VERIFICATION');

  const counter = (limit: number, remaining: number) => ({
    limit,
    remaining,
    used: Math.max(0, limit - remaining),
  });

  return {
    accountStatus,
    verified: company.verified,
    tier,
    planName: getPlanName(tier),
    buyerLeads: counter(company.buyerLeadLimit, company.buyerLeadRemaining),
    supplierLeads: counter(company.supplierLeadLimit, company.supplierLeadRemaining),
    companyContacts: counter(company.companyContactLimit, company.companyContactRemaining),
    companyViews: counter(company.companyViewLimit, company.subscriptionUnlockCredits),
    updatedAt: company.subscriptionUpdatedAt.toISOString(),
  };
}

export function buildVerifiedFreeTierUpdate(now = new Date()) {
  return {
    verified: true,
    accountStatus: 'ACTIVE',
    subscriptionTier: 'FREE',
    buyerLeadLimit: FREE_TIER_QUOTAS.buyerLeads,
    buyerLeadRemaining: FREE_TIER_QUOTAS.buyerLeads,
    supplierLeadLimit: FREE_TIER_QUOTAS.supplierLeads,
    supplierLeadRemaining: FREE_TIER_QUOTAS.supplierLeads,
    companyContactLimit: FREE_TIER_QUOTAS.companyContacts,
    companyContactRemaining: FREE_TIER_QUOTAS.companyContacts,
    companyViewLimit: FREE_TIER_QUOTAS.companyViews,
    subscriptionUnlockCredits: FREE_TIER_QUOTAS.companyViews,
    subscriptionUpdatedAt: now,
    updatedAt: now,
  };
}

export async function consumeCompanyQuota(
  db: DbUpdater,
  companyId: string,
  quotaType: QuotaType,
): Promise<void> {
  const now = new Date();

  if (quotaType === 'BUYER_LEAD') {
    const rows = await db
      .update(companies)
      .set({
        buyerLeadRemaining: sql`${companies.buyerLeadRemaining} - 1`,
        subscriptionUpdatedAt: now,
      })
      .where(and(eq(companies.id, companyId), gte(companies.buyerLeadRemaining, 1)))
      .returning({ remaining: companies.buyerLeadRemaining });

    if (rows.length === 0) {
      throw new AppError(
        403,
        ERROR_CODES.QUOTA_EXCEEDED,
        'Your buyer lead limit is exhausted. Upgrade your subscription to post more buyer requirements.',
        undefined,
        'BUYER_LEAD',
      );
    }
    return;
  }

  if (quotaType === 'SUPPLIER_LEAD') {
    const rows = await db
      .update(companies)
      .set({
        supplierLeadRemaining: sql`${companies.supplierLeadRemaining} - 1`,
        subscriptionUpdatedAt: now,
      })
      .where(and(eq(companies.id, companyId), gte(companies.supplierLeadRemaining, 1)))
      .returning({ remaining: companies.supplierLeadRemaining });

    if (rows.length === 0) {
      throw new AppError(
        403,
        ERROR_CODES.QUOTA_EXCEEDED,
        'Your supplier lead limit is exhausted. Upgrade your subscription to publish more supplier products.',
        undefined,
        'SUPPLIER_LEAD',
      );
    }
    return;
  }

  if (quotaType === 'COMPANY_CONTACT') {
    const rows = await db
      .update(companies)
      .set({
        companyContactRemaining: sql`${companies.companyContactRemaining} - 1`,
        subscriptionUpdatedAt: now,
      })
      .where(and(eq(companies.id, companyId), gte(companies.companyContactRemaining, 1)))
      .returning({ remaining: companies.companyContactRemaining });

    if (rows.length === 0) {
      throw new AppError(
        403,
        ERROR_CODES.QUOTA_EXCEEDED,
        'Your company contact limit is exhausted. Upgrade your subscription to contact more companies.',
        undefined,
        'COMPANY_CONTACT',
      );
    }
    return;
  }

  const rows = await db
    .update(companies)
    .set({
      subscriptionUnlockCredits: sql`${companies.subscriptionUnlockCredits} - 1`,
      subscriptionUpdatedAt: now,
    })
    .where(and(eq(companies.id, companyId), gte(companies.subscriptionUnlockCredits, 1)))
    .returning({ remaining: companies.subscriptionUnlockCredits });

  if (rows.length === 0) {
    throw new AppError(
      403,
      ERROR_CODES.QUOTA_EXCEEDED,
      'Your company view credits are exhausted. Upgrade your subscription to unlock company contact and profile details.',
      undefined,
      'COMPANY_VIEW',
    );
  }
}

export async function getCompanySubscription(
  companyId: string,
): Promise<{ summary: SubscriptionSummary; plans: SubscriptionPlanSpec[] }> {
  const db = requireDb();
  const [company] = await db
    .select()
    .from(companies)
    .where(eq(companies.id, companyId))
    .limit(1);

  if (!company) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Company not found.');
  }

  return {
    summary: mapCompanySubscriptionSummary(company),
    plans: SUBSCRIPTION_PLANS,
  };
}

export async function upgradeCompanySubscription(
  userId: string,
  companyId: string,
  payload: UpgradeSubscriptionPayload,
): Promise<SubscriptionSummary> {
  const db = requireDb();
  const plan = SUBSCRIPTION_PLANS.find((item) => item.tier === payload.tier);
  if (!plan) {
    throw new AppError(400, ERROR_CODES.VALIDATION_ERROR, 'Unsupported subscription tier.');
  }

  const [existing] = await db
    .select()
    .from(companies)
    .where(eq(companies.id, companyId))
    .limit(1);

  if (!existing) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Company not found.');
  }
  if (!existing.verified && existing.accountStatus !== 'ACTIVE') {
    throw new AppError(
      403,
      ERROR_CODES.ACCOUNT_PENDING_VERIFICATION,
      'Account must be verified before upgrading subscription.',
    );
  }

  const now = new Date();
  const [updated] = await db
    .update(companies)
    .set({
      subscriptionTier: plan.tier,
      buyerLeadLimit: sql`${companies.buyerLeadLimit} + ${plan.buyerLeads}`,
      buyerLeadRemaining: sql`${companies.buyerLeadRemaining} + ${plan.buyerLeads}`,
      supplierLeadLimit: sql`${companies.supplierLeadLimit} + ${plan.supplierLeads}`,
      supplierLeadRemaining: sql`${companies.supplierLeadRemaining} + ${plan.supplierLeads}`,
      companyContactLimit: sql`${companies.companyContactLimit} + ${plan.companyContacts}`,
      companyContactRemaining: sql`${companies.companyContactRemaining} + ${plan.companyContacts}`,
      companyViewLimit: sql`${companies.companyViewLimit} + ${plan.companyViews}`,
      subscriptionUnlockCredits: sql`${companies.subscriptionUnlockCredits} + ${plan.companyViews}`,
      subscriptionUpdatedAt: now,
      updatedAt: now,
    })
    .where(eq(companies.id, companyId))
    .returning();

  if (!updated) {
    throw new AppError(500, ERROR_CODES.INTERNAL_ERROR, 'Failed to upgrade subscription.');
  }

  await recordAuditLog({
    companyId,
    actorUserId: userId,
    action: 'SUBSCRIPTION_UPGRADED',
    targetType: 'COMPANY',
    targetId: companyId,
    metadata: {
      tier: plan.tier,
      addedBuyerLeads: plan.buyerLeads,
      addedSupplierLeads: plan.supplierLeads,
      addedCompanyContacts: plan.companyContacts,
      addedCompanyViews: plan.companyViews,
    },
  });

  await emitCompanyNotification({
    companyId,
    kind: 'SUPPORT_UPDATE',
    title: `${plan.name} Activated`,
    body: `Added +${plan.buyerLeads} Buyer Leads, +${plan.supplierLeads} Supplier Leads, +${plan.companyContacts} Company Contacts, and +${plan.companyViews} Company Views.`,
    targetRoute: '/profile',
    entityId: companyId,
  });

  return mapCompanySubscriptionSummary(updated);
}

export async function adminVerifyAndSetSubscription(
  adminUserId: string,
  companyId: string,
  payload: AdminVerifyAndQuotaPayload,
): Promise<SubscriptionSummary> {
  const db = requireDb();
  const [existing] = await db
    .select()
    .from(companies)
    .where(eq(companies.id, companyId))
    .limit(1);

  if (!existing) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Company not found.');
  }

  const now = new Date();
  const selectedTier =
    payload.tier ?? (existing.subscriptionTier === 'PENDING' ? 'FREE' : (existing.subscriptionTier as Exclude<SubscriptionTier, 'PENDING'>));
  const plan = SUBSCRIPTION_PLANS.find((p) => p.tier === selectedTier) ?? SUBSCRIPTION_PLANS[0]!;

  const buyerQuota = payload.buyerLeads ?? (existing.subscriptionTier === 'PENDING' ? plan.buyerLeads : existing.buyerLeadRemaining);
  const supplierQuota = payload.supplierLeads ?? (existing.subscriptionTier === 'PENDING' ? plan.supplierLeads : existing.supplierLeadRemaining);
  const contactQuota = payload.companyContacts ?? (existing.subscriptionTier === 'PENDING' ? plan.companyContacts : existing.companyContactRemaining);
  const viewQuota = payload.companyViews ?? (existing.subscriptionTier === 'PENDING' ? plan.companyViews : existing.subscriptionUnlockCredits);

  const [updated] = await db
    .update(companies)
    .set({
      verified: payload.verified,
      accountStatus: payload.verified ? 'ACTIVE' : 'PENDING_VERIFICATION',
      kycStatus: payload.verified ? 'VERIFIED' : 'REJECTED',
      subscriptionTier: payload.verified ? selectedTier : 'PENDING',
      buyerLeadLimit: payload.buyerLeads ?? Math.max(existing.buyerLeadLimit, buyerQuota),
      buyerLeadRemaining: buyerQuota,
      supplierLeadLimit: payload.supplierLeads ?? Math.max(existing.supplierLeadLimit, supplierQuota),
      supplierLeadRemaining: supplierQuota,
      companyContactLimit: payload.companyContacts ?? Math.max(existing.companyContactLimit, contactQuota),
      companyContactRemaining: contactQuota,
      companyViewLimit: payload.companyViews ?? Math.max(existing.companyViewLimit, viewQuota),
      subscriptionUnlockCredits: viewQuota,
      subscriptionUpdatedAt: now,
      updatedAt: now,
    })
    .where(eq(companies.id, companyId))
    .returning();

  if (!updated) {
    throw new AppError(500, ERROR_CODES.INTERNAL_ERROR, 'Failed to update company subscription.');
  }

  await recordAuditLog({
    companyId,
    actorUserId: adminUserId,
    action: 'ADMIN_SUBSCRIPTION_UPDATED',
    targetType: 'COMPANY',
    targetId: companyId,
    metadata: {
      verified: payload.verified,
      tier: updated.subscriptionTier,
      notes: payload.notes ?? '',
    },
  });

  return mapCompanySubscriptionSummary(updated);
}
