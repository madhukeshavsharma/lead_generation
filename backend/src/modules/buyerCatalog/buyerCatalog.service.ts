import { and, desc, eq } from 'drizzle-orm';
import type { ALLOWED_BUSINESS_CATEGORIES } from '../../contracts/auth.js';
import type {
  BuyerRequirement,
  Incoterms,
  RequirementStatus,
  RequirementUrgency,
  UpsertRequirementPayload,
} from '../../contracts/buyerCatalog.js';
import type { ProductCurrency, ProductUnit } from '../../contracts/catalog.js';
import { ERROR_CODES } from '../../contracts/common.js';
import { requireDb } from '../../db/index.js';
import { buyerRequirements } from '../../db/schema.js';
import { generatePrefixedId } from '../../shared/crypto.js';
import { AppError } from '../../shared/errors.js';
import { consumeCompanyQuota } from '../subscription/subscription.service.js';

type RequirementRow = typeof buyerRequirements.$inferSelect;
type AllowedCategory = (typeof ALLOWED_BUSINESS_CATEGORIES)[number];

function mapRequirementRow(row: RequirementRow): BuyerRequirement {
  return {
    id: row.id,
    title: row.title,
    referenceCode: row.referenceCode,
    category: row.category as AllowedCategory,
    description: row.description,
    requiredQty: row.requiredQty,
    unit: row.unit as ProductUnit,
    targetUnitPrice: row.targetUnitPrice,
    currency: row.currency as ProductCurrency,
    neededBy: row.neededBy,
    deliveryCountry: row.deliveryCountry,
    incoterms: row.incoterms as Incoterms,
    urgency: row.urgency as RequirementUrgency,
    requiredSpecs: row.requiredSpecs,
    status: row.status as RequirementStatus,
    createdAt: row.createdAt.toISOString(),
    updatedAt: row.updatedAt.toISOString(),
  };
}

function isPgUniqueViolation(err: unknown): boolean {
  return (
    typeof err === 'object' &&
    err !== null &&
    'code' in err &&
    (err as { code?: string }).code === '23505'
  );
}

async function assertRequirementOwnership(
  requirementId: string,
  companyId: string,
): Promise<RequirementRow> {
  const db = requireDb();
  const [existing] = await db
    .select()
    .from(buyerRequirements)
    .where(eq(buyerRequirements.id, requirementId))
    .limit(1);

  if (!existing) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Buyer requirement not found.');
  }
  if (existing.companyId !== companyId) {
    throw new AppError(403, ERROR_CODES.FORBIDDEN, 'You do not have access to this requirement.');
  }
  return existing;
}

export async function listBuyerRequirements(companyId: string): Promise<BuyerRequirement[]> {
  const db = requireDb();
  const rows = await db
    .select()
    .from(buyerRequirements)
    .where(eq(buyerRequirements.companyId, companyId))
    .orderBy(desc(buyerRequirements.updatedAt));
  return rows.map(mapRequirementRow);
}

export async function createBuyerRequirement(
  companyId: string,
  payload: UpsertRequirementPayload,
): Promise<BuyerRequirement> {
  const db = requireDb();
  const now = new Date();
  const id = generatePrefixedId('req');

  try {
    const created = await db.transaction(async (tx) => {
      await consumeCompanyQuota(tx, companyId, 'BUYER_LEAD');

      const [row] = await tx
        .insert(buyerRequirements)
        .values({
          id,
          companyId,
          title: payload.title,
          referenceCode: payload.referenceCode,
          category: payload.category,
          description: payload.description,
          requiredQty: payload.requiredQty,
          unit: payload.unit,
          targetUnitPrice: payload.targetUnitPrice,
          currency: payload.currency,
          neededBy: payload.neededBy,
          deliveryCountry: payload.deliveryCountry,
          incoterms: payload.incoterms,
          urgency: payload.urgency,
          requiredSpecs: payload.requiredSpecs,
          status: payload.status,
          createdAt: now,
          updatedAt: now,
        })
        .returning();

      return row;
    });

    if (!created) {
      throw new AppError(500, ERROR_CODES.INTERNAL_ERROR, 'Failed to create requirement.');
    }
    return mapRequirementRow(created);
  } catch (err) {
    if (isPgUniqueViolation(err)) {
      throw new AppError(
        409,
        ERROR_CODES.CONFLICT,
        `An RFQ with reference code "${payload.referenceCode}" already exists.`,
      );
    }
    throw err;
  }
}

export async function updateBuyerRequirement(
  companyId: string,
  requirementId: string,
  payload: UpsertRequirementPayload,
): Promise<BuyerRequirement> {
  await assertRequirementOwnership(requirementId, companyId);
  const db = requireDb();

  try {
    const [updated] = await db
      .update(buyerRequirements)
      .set({
        title: payload.title,
        referenceCode: payload.referenceCode,
        category: payload.category,
        description: payload.description,
        requiredQty: payload.requiredQty,
        unit: payload.unit,
        targetUnitPrice: payload.targetUnitPrice,
        currency: payload.currency,
        neededBy: payload.neededBy,
        deliveryCountry: payload.deliveryCountry,
        incoterms: payload.incoterms,
        urgency: payload.urgency,
        requiredSpecs: payload.requiredSpecs,
        status: payload.status,
        updatedAt: new Date(),
      })
      .where(
        and(eq(buyerRequirements.id, requirementId), eq(buyerRequirements.companyId, companyId)),
      )
      .returning();

    if (!updated) {
      throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Buyer requirement not found.');
    }
    return mapRequirementRow(updated);
  } catch (err) {
    if (isPgUniqueViolation(err)) {
      throw new AppError(
        409,
        ERROR_CODES.CONFLICT,
        `An RFQ with reference code "${payload.referenceCode}" already exists.`,
      );
    }
    throw err;
  }
}

export async function updateBuyerRequirementStatus(
  companyId: string,
  requirementId: string,
  status: RequirementStatus,
): Promise<BuyerRequirement> {
  await assertRequirementOwnership(requirementId, companyId);
  const db = requireDb();

  const [updated] = await db
    .update(buyerRequirements)
    .set({ status, updatedAt: new Date() })
    .where(and(eq(buyerRequirements.id, requirementId), eq(buyerRequirements.companyId, companyId)))
    .returning();

  if (!updated) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Buyer requirement not found.');
  }
  return mapRequirementRow(updated);
}

export async function deleteBuyerRequirement(
  companyId: string,
  requirementId: string,
): Promise<void> {
  await assertRequirementOwnership(requirementId, companyId);
  const db = requireDb();
  await db
    .delete(buyerRequirements)
    .where(and(eq(buyerRequirements.id, requirementId), eq(buyerRequirements.companyId, companyId)));
}
