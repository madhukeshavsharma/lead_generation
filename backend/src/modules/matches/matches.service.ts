import { and, desc, eq, ne } from 'drizzle-orm';
import type { ALLOWED_BUSINESS_CATEGORIES } from '../../contracts/auth.js';
import type { ProductCurrency, ProductSpec, ProductUnit } from '../../contracts/catalog.js';
import { ERROR_CODES } from '../../contracts/common.js';
import type {
  MatchDirection,
  MatchFactor,
  MatchStatus,
  TradeMatch,
} from '../../contracts/matches.js';
import { requireDb } from '../../db/index.js';
import {
  buyerRequirements,
  companies,
  supplierProducts,
  tradeMatches,
  users,
} from '../../db/schema.js';
import { generatePrefixedId } from '../../shared/crypto.js';
import { AppError } from '../../shared/errors.js';

type AllowedCategory = (typeof ALLOWED_BUSINESS_CATEGORIES)[number];
type MatchRow = typeof tradeMatches.$inferSelect;

function mapMatchRow(row: MatchRow): TradeMatch {
  return {
    id: row.id,
    direction: row.direction as MatchDirection,
    status: row.status as MatchStatus,
    overallScore: row.overallScore,
    category: row.category as AllowedCategory,
    counterpartyUserId: row.counterpartyUserId,
    counterpartyCompanyId: row.counterpartyCompanyId,
    counterpartyCompany: row.counterpartyCompany,
    counterpartyLocation: row.counterpartyLocation,
    counterpartyVerified: row.counterpartyVerified,
    requirementTitle: row.requirementTitle,
    requirementRef: row.requirementRef,
    requiredQty: row.requiredQty,
    unit: row.unit as ProductUnit,
    targetUnitPrice: row.targetUnitPrice,
    currency: row.currency as ProductCurrency,
    neededBy: row.neededBy,
    productTitle: row.productTitle,
    productSku: row.productSku,
    productMoq: row.productMoq,
    productMinPrice: row.productMinPrice,
    productMaxPrice: row.productMaxPrice,
    leadTimeDays: row.leadTimeDays,
    factors: row.factors,
    computedAt: row.computedAt.toISOString(),
  };
}

function extractCas(specs: ProductSpec[]): string {
  const found = specs.find((s) => s.key.toLowerCase().includes('cas'));
  return found?.value.trim().toLowerCase() ?? '';
}

function computeCompatibility(params: {
  reqTitle: string;
  reqSpecs: ProductSpec[];
  reqQty: number;
  reqTargetPrice: number;
  prdTitle: string;
  prdSpecs: ProductSpec[];
  prdMoq: number;
  prdMinPrice: number;
  prdLeadTimeDays: number;
  verified: boolean;
}): { overallScore: number; factors: MatchFactor[] } {
  const reqCas = extractCas(params.reqSpecs);
  const prdCas = extractCas(params.prdSpecs);
  const exactCas = Boolean(reqCas && prdCas && reqCas === prdCas);

  let purityScore = 76;
  if (exactCas) {
    purityScore = 98;
  } else if (
    params.reqTitle
      .toLowerCase()
      .split(/\s+/)
      .some((w) => w.length >= 4 && params.prdTitle.toLowerCase().includes(w))
  ) {
    purityScore = 91;
  }

  let commercialScore = 78;
  const moqFits = params.reqQty >= params.prdMoq;
  const priceFits = params.prdMinPrice <= params.reqTargetPrice * 1.05;
  if (moqFits && priceFits) commercialScore = 95;
  else if (moqFits || priceFits) commercialScore = 85;

  const logisticsScore = Math.min(
    99,
    (params.prdLeadTimeDays <= 14 ? 90 : 80) + (params.verified ? 6 : 0),
  );

  const overallScore = Math.round(
    purityScore * 0.45 + commercialScore * 0.3 + logisticsScore * 0.25,
  );

  const factors: MatchFactor[] = [
    {
      label: 'Purity & Spec Fit',
      weight: 45,
      score: purityScore,
      detail: exactCas
        ? `Exact CAS ${reqCas} match and aligned category standards`
        : 'Aligned category classification and specification profile',
    },
    {
      label: 'MOQ & Price Fit',
      weight: 30,
      score: commercialScore,
      detail: `${params.reqQty.toLocaleString()} vs ${params.prdMoq.toLocaleString()} MOQ & price alignment`,
    },
    {
      label: 'Logistics & Compliance',
      weight: 25,
      score: logisticsScore,
      detail: `${params.prdLeadTimeDays}-day dispatch lead time${params.verified ? ' · Verified partner' : ''}`,
    },
  ];

  return { overallScore, factors };
}

export async function recomputeAndListMatches(companyId: string): Promise<TradeMatch[]> {
  const db = requireDb();
  const now = new Date();

  const [myReqs, myProducts, otherProducts, otherReqs] = await Promise.all([
    db
      .select()
      .from(buyerRequirements)
      .where(and(eq(buyerRequirements.companyId, companyId), eq(buyerRequirements.status, 'OPEN'))),
    db
      .select()
      .from(supplierProducts)
      .where(
        and(eq(supplierProducts.companyId, companyId), eq(supplierProducts.status, 'PUBLISHED')),
      ),
    db
      .select()
      .from(supplierProducts)
      .innerJoin(companies, eq(supplierProducts.companyId, companies.id))
      .leftJoin(users, eq(companies.id, users.companyId))
      .where(
        and(ne(supplierProducts.companyId, companyId), eq(supplierProducts.status, 'PUBLISHED')),
      ),
    db
      .select()
      .from(buyerRequirements)
      .innerJoin(companies, eq(buyerRequirements.companyId, companies.id))
      .leftJoin(users, eq(companies.id, users.companyId))
      .where(and(ne(buyerRequirements.companyId, companyId), eq(buyerRequirements.status, 'OPEN'))),
  ]);

  const candidates: Array<{
    direction: MatchDirection;
    req: typeof buyerRequirements.$inferSelect;
    prd: typeof supplierProducts.$inferSelect;
    counterpartyCompany: typeof companies.$inferSelect;
    counterpartyUser: typeof users.$inferSelect | null;
  }> = [];

  for (const req of myReqs) {
    for (const row of otherProducts) {
      if (row.supplier_products.category !== req.category) continue;
      candidates.push({
        direction: 'FOR_BUYER',
        req,
        prd: row.supplier_products,
        counterpartyCompany: row.companies,
        counterpartyUser: row.users,
      });
    }
  }

  for (const prd of myProducts) {
    for (const row of otherReqs) {
      if (row.buyer_requirements.category !== prd.category) continue;
      candidates.push({
        direction: 'FOR_SUPPLIER',
        req: row.buyer_requirements,
        prd,
        counterpartyCompany: row.companies,
        counterpartyUser: row.users,
      });
    }
  }

  for (const c of candidates) {
    const { overallScore, factors } = computeCompatibility({
      reqTitle: c.req.title,
      reqSpecs: c.req.requiredSpecs,
      reqQty: c.req.requiredQty,
      reqTargetPrice: c.req.targetUnitPrice,
      prdTitle: c.prd.title,
      prdSpecs: c.prd.specs,
      prdMoq: c.prd.moq,
      prdMinPrice: c.prd.minUnitPrice,
      prdLeadTimeDays: c.prd.leadTimeDays,
      verified: c.counterpartyCompany.verified,
    });

    const location =
      [c.counterpartyCompany.city, c.counterpartyCompany.country].filter(Boolean).join(', ') ||
      c.prd.originCountry;

    const existing = await db
      .select({ id: tradeMatches.id })
      .from(tradeMatches)
      .where(
        and(
          eq(tradeMatches.ownerCompanyId, companyId),
          eq(tradeMatches.direction, c.direction),
          eq(tradeMatches.requirementId, c.req.id),
          eq(tradeMatches.productId, c.prd.id),
        ),
      )
      .limit(1);

    const existingRow = existing[0];
    if (existingRow) {
      await db
        .update(tradeMatches)
        .set({
          overallScore,
          counterpartyCompany: c.counterpartyCompany.name,
          counterpartyLocation: location,
          counterpartyVerified: c.counterpartyCompany.verified,
          factors,
          computedAt: now,
        })
        .where(eq(tradeMatches.id, existingRow.id));
    } else {
      await db.insert(tradeMatches).values({
        id: generatePrefixedId('mtc'),
        ownerCompanyId: companyId,
        requirementId: c.req.id,
        productId: c.prd.id,
        direction: c.direction,
        status: 'NEW',
        overallScore,
        category: c.req.category,
        counterpartyUserId: c.counterpartyUser?.id ?? `usr_${c.counterpartyCompany.id}`,
        counterpartyCompanyId: c.counterpartyCompany.id,
        counterpartyCompany: c.counterpartyCompany.name,
        counterpartyLocation: location,
        counterpartyVerified: c.counterpartyCompany.verified,
        requirementTitle: c.req.title,
        requirementRef: c.req.referenceCode,
        requiredQty: c.req.requiredQty,
        unit: c.req.unit,
        targetUnitPrice: c.req.targetUnitPrice,
        currency: c.req.currency,
        neededBy: c.req.neededBy,
        productTitle: c.prd.title,
        productSku: c.prd.sku,
        productMoq: c.prd.moq,
        productMinPrice: c.prd.minUnitPrice,
        productMaxPrice: c.prd.maxUnitPrice,
        leadTimeDays: c.prd.leadTimeDays,
        factors,
        computedAt: now,
      });
    }
  }

  const rows = await db
    .select()
    .from(tradeMatches)
    .where(
      and(
        eq(tradeMatches.ownerCompanyId, companyId),
        ne(tradeMatches.counterpartyCompanyId, companyId),
      ),
    )
    .orderBy(desc(tradeMatches.overallScore), desc(tradeMatches.computedAt));

  return rows.map(mapMatchRow);
}

export async function updateMatchStatus(
  companyId: string,
  matchId: string,
  status: MatchStatus,
): Promise<TradeMatch> {
  const db = requireDb();
  const [existing] = await db
    .select()
    .from(tradeMatches)
    .where(eq(tradeMatches.id, matchId))
    .limit(1);

  if (!existing) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Smart match not found.');
  }
  if (existing.ownerCompanyId !== companyId) {
    throw new AppError(403, ERROR_CODES.FORBIDDEN, 'You do not have access to this match.');
  }

  const [updated] = await db
    .update(tradeMatches)
    .set({ status })
    .where(and(eq(tradeMatches.id, matchId), eq(tradeMatches.ownerCompanyId, companyId)))
    .returning();

  if (!updated) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Smart match not found.');
  }
  return mapMatchRow(updated);
}
