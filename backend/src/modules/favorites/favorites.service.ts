import { and, desc, eq, or } from 'drizzle-orm';
import type { ALLOWED_BUSINESS_CATEGORIES } from '../../contracts/auth.js';
import { ERROR_CODES } from '../../contracts/common.js';
import type {
  CreateFavoritePayload,
  FavoriteItemKind,
  FavoriteLeadItem,
  FavoriteSourceType,
} from '../../contracts/favorites.js';
import { requireDb } from '../../db/index.js';
import { favoriteLeads, inquiries } from '../../db/schema.js';
import { generatePrefixedId } from '../../shared/crypto.js';
import { AppError } from '../../shared/errors.js';

type AllowedCategory = (typeof ALLOWED_BUSINESS_CATEGORIES)[number];
type FavoriteRow = typeof favoriteLeads.$inferSelect;

function mapFavoriteRow(row: FavoriteRow, connectedIds: Set<string>): FavoriteLeadItem {
  return {
    id: row.id,
    sourceType: row.sourceType as FavoriteSourceType,
    itemId: row.itemId,
    itemKind: row.itemKind as FavoriteItemKind,
    title: row.title,
    category: row.category as AllowedCategory,
    casNumber: row.casNumber,
    gradeOrFiling: row.gradeOrFiling,
    quantityLabel: row.quantityLabel,
    location: row.location,
    incoterms: row.incoterms,
    timeline: row.timeline,
    verified: row.verified,
    summary: row.summary,
    highlights: row.highlights,
    partnerUserId: row.partnerUserId,
    partnerCompanyId: row.partnerCompanyId,
    partnerCompany: row.partnerCompany,
    partnerContact: row.partnerContact,
    matchScore: row.matchScore ?? null,
    alreadyConnected: connectedIds.has(row.itemId),
    createdAt: row.createdAt.toISOString(),
  };
}

async function getConnectedLeadIds(companyId: string): Promise<Set<string>> {
  const db = requireDb();
  const rows = await db
    .select({ sourceLeadId: inquiries.sourceLeadId })
    .from(inquiries)
    .where(eq(inquiries.ownerCompanyId, companyId));

  return new Set(rows.map((r) => r.sourceLeadId).filter((id): id is string => Boolean(id)));
}

export async function listCompanyFavorites(companyId: string): Promise<FavoriteLeadItem[]> {
  const db = requireDb();
  const [rows, connectedIds] = await Promise.all([
    db
      .select()
      .from(favoriteLeads)
      .where(eq(favoriteLeads.companyId, companyId))
      .orderBy(desc(favoriteLeads.createdAt)),
    getConnectedLeadIds(companyId),
  ]);

  return rows.map((row) => mapFavoriteRow(row, connectedIds));
}

export async function addCompanyFavorite(
  userId: string,
  companyId: string,
  payload: CreateFavoritePayload,
): Promise<{ item: FavoriteLeadItem; created: boolean }> {
  if (payload.partnerCompanyId === companyId) {
    throw new AppError(
      400,
      ERROR_CODES.VALIDATION_ERROR,
      'You cannot favorite your own company listing.',
    );
  }

  const db = requireDb();
  const [existing] = await db
    .select()
    .from(favoriteLeads)
    .where(
      and(
        eq(favoriteLeads.companyId, companyId),
        eq(favoriteLeads.sourceType, payload.sourceType),
        eq(favoriteLeads.itemId, payload.itemId),
      ),
    )
    .limit(1);

  const connectedIds = await getConnectedLeadIds(companyId);

  if (existing) {
    return { item: mapFavoriteRow(existing, connectedIds), created: false };
  }

  const [inserted] = await db
    .insert(favoriteLeads)
    .values({
      id: generatePrefixedId('fav'),
      companyId,
      userId,
      sourceType: payload.sourceType,
      itemId: payload.itemId,
      itemKind: payload.itemKind,
      title: payload.title,
      category: payload.category,
      casNumber: payload.casNumber,
      gradeOrFiling: payload.gradeOrFiling,
      quantityLabel: payload.quantityLabel,
      location: payload.location,
      incoterms: payload.incoterms,
      timeline: payload.timeline,
      verified: payload.verified,
      summary: payload.summary,
      highlights: payload.highlights,
      partnerUserId: payload.partnerUserId,
      partnerCompanyId: payload.partnerCompanyId,
      partnerCompany: payload.partnerCompany,
      partnerContact: payload.partnerContact,
      matchScore: payload.matchScore ?? null,
      createdAt: new Date(),
    })
    .returning();

  if (!inserted) {
    throw new AppError(500, ERROR_CODES.INTERNAL_ERROR, 'Failed to save favorite lead.');
  }

  return { item: mapFavoriteRow(inserted, connectedIds), created: true };
}

export async function removeCompanyFavorite(companyId: string, idOrItemId: string): Promise<void> {
  const db = requireDb();
  const deleted = await db
    .delete(favoriteLeads)
    .where(
      and(
        eq(favoriteLeads.companyId, companyId),
        or(eq(favoriteLeads.id, idOrItemId), eq(favoriteLeads.itemId, idOrItemId)),
      ),
    )
    .returning({ id: favoriteLeads.id });

  if (deleted.length === 0) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Favorite item not found.');
  }
}
