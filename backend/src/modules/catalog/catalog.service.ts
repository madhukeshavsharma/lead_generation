import { and, desc, eq } from 'drizzle-orm';
import type {
  ProductCurrency,
  ProductStatus,
  ProductUnit,
  SupplierProduct,
  UpsertProductPayload,
} from '../../contracts/catalog.js';
import type { ALLOWED_BUSINESS_CATEGORIES } from '../../contracts/auth.js';
import { ERROR_CODES } from '../../contracts/common.js';
import { requireDb } from '../../db/index.js';
import { supplierProducts } from '../../db/schema.js';
import { generatePrefixedId } from '../../shared/crypto.js';
import { AppError } from '../../shared/errors.js';
import { consumeCompanyQuota } from '../subscription/subscription.service.js';

type ProductRow = typeof supplierProducts.$inferSelect;
type AllowedCategory = (typeof ALLOWED_BUSINESS_CATEGORIES)[number];

function mapProductRow(row: ProductRow): SupplierProduct {
  return {
    id: row.id,
    title: row.title,
    sku: row.sku,
    category: row.category as AllowedCategory,
    description: row.description,
    moq: row.moq,
    unit: row.unit as ProductUnit,
    minUnitPrice: row.minUnitPrice,
    maxUnitPrice: row.maxUnitPrice,
    currency: row.currency as ProductCurrency,
    leadTimeDays: row.leadTimeDays,
    originCountry: row.originCountry,
    hsCode: row.hsCode ?? null,
    specs: row.specs,
    status: row.status as ProductStatus,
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

async function assertProductOwnership(productId: string, companyId: string): Promise<ProductRow> {
  const db = requireDb();
  const [existing] = await db
    .select()
    .from(supplierProducts)
    .where(eq(supplierProducts.id, productId))
    .limit(1);

  if (!existing) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Supplier product not found.');
  }
  if (existing.companyId !== companyId) {
    throw new AppError(403, ERROR_CODES.FORBIDDEN, 'You do not have access to this product.');
  }
  return existing;
}

export async function listSupplierProducts(companyId: string): Promise<SupplierProduct[]> {
  const db = requireDb();
  const rows = await db
    .select()
    .from(supplierProducts)
    .where(eq(supplierProducts.companyId, companyId))
    .orderBy(desc(supplierProducts.updatedAt));
  return rows.map(mapProductRow);
}

export async function createSupplierProduct(
  companyId: string,
  payload: UpsertProductPayload,
): Promise<SupplierProduct> {
  const db = requireDb();
  const now = new Date();
  const id = generatePrefixedId('prd');

  try {
    const created = await db.transaction(async (tx) => {
      await consumeCompanyQuota(tx, companyId, 'SUPPLIER_LEAD');

      const [row] = await tx
        .insert(supplierProducts)
        .values({
          id,
          companyId,
          title: payload.title,
          sku: payload.sku,
          category: payload.category,
          description: payload.description,
          moq: payload.moq,
          unit: payload.unit,
          minUnitPrice: payload.minUnitPrice,
          maxUnitPrice: payload.maxUnitPrice,
          currency: payload.currency,
          leadTimeDays: payload.leadTimeDays,
          originCountry: payload.originCountry,
          hsCode: payload.hsCode ?? null,
          specs: payload.specs,
          status: payload.status,
          createdAt: now,
          updatedAt: now,
        })
        .returning();

      return row;
    });

    if (!created) {
      throw new AppError(500, ERROR_CODES.INTERNAL_ERROR, 'Failed to create product.');
    }
    return mapProductRow(created);
  } catch (err) {
    if (isPgUniqueViolation(err)) {
      throw new AppError(
        409,
        ERROR_CODES.CONFLICT,
        `A product with SKU "${payload.sku}" already exists in your catalog.`,
      );
    }
    throw err;
  }
}

export async function updateSupplierProduct(
  companyId: string,
  productId: string,
  payload: UpsertProductPayload,
): Promise<SupplierProduct> {
  await assertProductOwnership(productId, companyId);
  const db = requireDb();

  try {
    const [updated] = await db
      .update(supplierProducts)
      .set({
        title: payload.title,
        sku: payload.sku,
        category: payload.category,
        description: payload.description,
        moq: payload.moq,
        unit: payload.unit,
        minUnitPrice: payload.minUnitPrice,
        maxUnitPrice: payload.maxUnitPrice,
        currency: payload.currency,
        leadTimeDays: payload.leadTimeDays,
        originCountry: payload.originCountry,
        hsCode: payload.hsCode ?? null,
        specs: payload.specs,
        status: payload.status,
        updatedAt: new Date(),
      })
      .where(and(eq(supplierProducts.id, productId), eq(supplierProducts.companyId, companyId)))
      .returning();

    if (!updated) {
      throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Supplier product not found.');
    }
    return mapProductRow(updated);
  } catch (err) {
    if (isPgUniqueViolation(err)) {
      throw new AppError(
        409,
        ERROR_CODES.CONFLICT,
        `A product with SKU "${payload.sku}" already exists in your catalog.`,
      );
    }
    throw err;
  }
}

export async function updateSupplierProductStatus(
  companyId: string,
  productId: string,
  status: ProductStatus,
): Promise<SupplierProduct> {
  await assertProductOwnership(productId, companyId);
  const db = requireDb();

  const [updated] = await db
    .update(supplierProducts)
    .set({ status, updatedAt: new Date() })
    .where(and(eq(supplierProducts.id, productId), eq(supplierProducts.companyId, companyId)))
    .returning();

  if (!updated) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Supplier product not found.');
  }
  return mapProductRow(updated);
}

export async function deleteSupplierProduct(companyId: string, productId: string): Promise<void> {
  await assertProductOwnership(productId, companyId);
  const db = requireDb();
  await db
    .delete(supplierProducts)
    .where(and(eq(supplierProducts.id, productId), eq(supplierProducts.companyId, companyId)));
}
