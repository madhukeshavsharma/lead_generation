import { and, desc, eq, ne } from 'drizzle-orm';
import type { ALLOWED_BUSINESS_CATEGORIES } from '../../contracts/auth.js';
import type { ProductSpec } from '../../contracts/catalog.js';
import type {
  ActivityFeedEvent,
  LeadsQuery,
  TradeLeadItem,
} from '../../contracts/leads.js';
import { requireDb } from '../../db/index.js';
import { buyerRequirements, companies, inquiries, supplierProducts, users } from '../../db/schema.js';

type AllowedCategory = (typeof ALLOWED_BUSINESS_CATEGORIES)[number];

function extractCasNumber(specs: ProductSpec[]): string {
  const casSpec = specs.find((s) => s.key.toLowerCase().includes('cas'));
  return casSpec?.value ?? '';
}

function formatLocation(city: string | null, fallbackCountry: string | null): string {
  return [city, fallbackCountry].filter(Boolean).join(', ') || 'Global Hub';
}

function formatRelativeAge(date: Date): string {
  const diffMinutes = Math.max(0, Math.floor((Date.now() - date.getTime()) / 60_000));
  if (diffMinutes < 1) return 'Just now';
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  return `${Math.floor(diffHours / 24)}d ago`;
}

export async function listMarketplaceLeads(
  query: LeadsQuery,
  viewerCompanyId?: string,
): Promise<TradeLeadItem[]> {
  const db = requireDb();

  const productCondition = viewerCompanyId
    ? and(eq(supplierProducts.status, 'PUBLISHED'), ne(supplierProducts.companyId, viewerCompanyId))
    : eq(supplierProducts.status, 'PUBLISHED');
  const requirementCondition = viewerCompanyId
    ? and(eq(buyerRequirements.status, 'OPEN'), ne(buyerRequirements.companyId, viewerCompanyId))
    : eq(buyerRequirements.status, 'OPEN');

  const [productRows, requirementRows, existingInquiryRows] = await Promise.all([
    db
      .select()
      .from(supplierProducts)
      .innerJoin(companies, eq(supplierProducts.companyId, companies.id))
      .leftJoin(users, eq(companies.id, users.companyId))
      .where(productCondition)
      .orderBy(desc(supplierProducts.updatedAt)),
    db
      .select()
      .from(buyerRequirements)
      .innerJoin(companies, eq(buyerRequirements.companyId, companies.id))
      .leftJoin(users, eq(companies.id, users.companyId))
      .where(requirementCondition)
      .orderBy(desc(buyerRequirements.updatedAt)),
    viewerCompanyId
      ? db
          .select({ sourceLeadId: inquiries.sourceLeadId })
          .from(inquiries)
          .where(eq(inquiries.ownerCompanyId, viewerCompanyId))
      : Promise.resolve([]),
  ]);

  const connectedLeadIds = new Set(
    existingInquiryRows.map((r) => r.sourceLeadId).filter((id): id is string => Boolean(id)),
  );

  const leadsById = new Map<string, TradeLeadItem>();

  for (const row of productRows) {
    const p = row.supplier_products;
    if (leadsById.has(p.id)) continue;
    const c = row.companies;
    const u = row.users;

    leadsById.set(p.id, {
      id: p.id,
      kind: 'SUPPLIER_OFFER',
      title: p.title,
      category: p.category as AllowedCategory,
      casNumber: extractCasNumber(p.specs),
      gradeOrFiling:
        c.certifications.slice(0, 3).join(' / ') ||
        c.pharmacopeiaGrades.slice(0, 3).join(' / ') ||
        'COA Certified',
      quantityLabel: `MOQ ${p.moq.toLocaleString()} ${p.unit}`,
      location: formatLocation(c.city, p.originCountry || c.country),
      incoterms: c.incoterms.slice(0, 2).join(' / ') || 'FOB / CIF',
      timeline: `${p.leadTimeDays}d dispatch`,
      verified: c.verified,
      summary: p.description,
      highlights: p.specs.slice(0, 3).map((s) => `${s.key}: ${s.value}`),
      partnerUserId: u?.id ?? `usr_${c.id}`,
      partnerCompanyId: c.id,
      partnerCompany: c.name,
      partnerContact: u?.fullName ?? `${c.name} Trade Desk`,
      alreadyConnected: connectedLeadIds.has(p.id),
    });
  }

  for (const row of requirementRows) {
    const r = row.buyer_requirements;
    if (leadsById.has(r.id)) continue;
    const c = row.companies;
    const u = row.users;

    leadsById.set(r.id, {
      id: r.id,
      kind: 'BUYER_NEED',
      title: r.title,
      category: r.category as AllowedCategory,
      casNumber: extractCasNumber(r.requiredSpecs),
      gradeOrFiling:
        c.certifications.slice(0, 3).join(' / ') || r.urgency || 'Standard Specification',
      quantityLabel: `${r.requiredQty.toLocaleString()} ${r.unit}`,
      location: formatLocation(c.city, r.deliveryCountry || c.country),
      incoterms: r.incoterms,
      timeline: `By ${r.neededBy}`,
      verified: c.verified,
      summary: r.description,
      highlights: r.requiredSpecs.slice(0, 3).map((s) => `${s.key}: ${s.value}`),
      partnerUserId: u?.id ?? `usr_${c.id}`,
      partnerCompanyId: c.id,
      partnerCompany: c.name,
      partnerContact: u?.fullName ?? `${c.name} Procurement`,
      alreadyConnected: connectedLeadIds.has(r.id),
    });
  }

  const q = query.q.trim().toLowerCase();
  return Array.from(leadsById.values()).filter((item) => {
    if (query.kind !== 'ALL' && item.kind !== query.kind) return false;
    if (query.category !== 'ALL' && item.category !== query.category) return false;
    if (!q) return true;
    return (
      item.title.toLowerCase().includes(q) ||
      item.category.toLowerCase().includes(q) ||
      item.casNumber.toLowerCase().includes(q) ||
      item.gradeOrFiling.toLowerCase().includes(q) ||
      item.location.toLowerCase().includes(q) ||
      item.summary.toLowerCase().includes(q)
    );
  });
}

export async function listPublicActivityFeed(): Promise<ActivityFeedEvent[]> {
  const db = requireDb();

  const [recentProducts, recentRequirements] = await Promise.all([
    db
      .select()
      .from(supplierProducts)
      .where(eq(supplierProducts.status, 'PUBLISHED'))
      .orderBy(desc(supplierProducts.updatedAt))
      .limit(5),
    db
      .select()
      .from(buyerRequirements)
      .where(eq(buyerRequirements.status, 'OPEN'))
      .orderBy(desc(buyerRequirements.updatedAt))
      .limit(5),
  ]);

  const events: Array<ActivityFeedEvent & { sortAt: number }> = [
    ...recentProducts.map((p) => ({
      id: `act_prd_${p.id}`,
      kind: 'SUPPLIER_LEAD' as const,
      badge: 'New Supplier Lead Posted',
      title: p.title,
      detail: `${p.originCountry} · MOQ ${p.moq.toLocaleString()} ${p.unit} · ${p.leadTimeDays}d dispatch`,
      timeAgo: formatRelativeAge(p.updatedAt),
      targetRoute: '/leads',
      sortAt: p.updatedAt.getTime(),
    })),
    ...recentRequirements.map((r) => ({
      id: `act_req_${r.id}`,
      kind: 'BUYER_LEAD' as const,
      badge: 'New Buying Lead Posted',
      title: r.title,
      detail: `${r.deliveryCountry} · ${r.requiredQty.toLocaleString()} ${r.unit} · ${r.incoterms}`,
      timeAgo: formatRelativeAge(r.updatedAt),
      targetRoute: '/leads',
      sortAt: r.updatedAt.getTime(),
    })),
  ];

  events.sort((a, b) => b.sortAt - a.sortAt);
  return events.slice(0, 8).map((item) => {
    const { sortAt: _ignored, ...rest } = item;
    void _ignored;
    return rest;
  });
}
