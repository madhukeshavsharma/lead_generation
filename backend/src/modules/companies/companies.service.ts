import { and, desc, eq, or } from 'drizzle-orm';
import type { ProductSpec } from '../../contracts/catalog.js';
import { ERROR_CODES } from '../../contracts/common.js';
import type { CompanyProductLine, DynamicCompanyProfile } from '../../contracts/company.js';
import { requireDb } from '../../db/index.js';
import {
  buyerRequirements,
  companies,
  contactUnlocks,
  inquiries,
  supplierProducts,
  tradeMatches,
  users,
} from '../../db/schema.js';
import { AppError } from '../../shared/errors.js';

const COMPLIANCE_PATTERNS = [
  'WHO-GMP',
  'EU-GMP',
  'USDMF',
  'CEP',
  'ISO 9001',
  'IPEC-GMP',
  'EXCiPACT',
  'ICH Q3C',
  'ICH Q3D',
  'USP',
  'EP',
  'Ph.Eur',
  'DMF',
];

function extractCas(specs: ProductSpec[]): string {
  return specs.find((s) => s.key.toLowerCase().includes('cas'))?.value ?? '';
}

function extractRegulatoryTags(texts: string[], explicitCerts: string[]): string[] {
  const combined = texts.join(' ').toLowerCase();
  const matched = COMPLIANCE_PATTERNS.filter((p) => combined.includes(p.toLowerCase()));
  return Array.from(new Set([...explicitCerts, ...matched]));
}

export async function getDynamicCompanyProfileById(
  targetCompanyId: string,
  viewerCompanyId: string,
): Promise<DynamicCompanyProfile> {
  const trimmedId = targetCompanyId.trim();
  const db = requireDb();

  const [
    companyRows,
    partnerUsers,
    publishedProducts,
    openRequirements,
    sharedInquiries,
    sharedMatches,
    unlockRows,
  ] = await Promise.all([
    db.select().from(companies).where(eq(companies.id, trimmedId)).limit(1),
    db.select().from(users).where(eq(users.companyId, trimmedId)).limit(1),
    db
      .select()
      .from(supplierProducts)
      .where(and(eq(supplierProducts.companyId, trimmedId), eq(supplierProducts.status, 'PUBLISHED')))
      .orderBy(desc(supplierProducts.updatedAt)),
    db
      .select()
      .from(buyerRequirements)
      .where(and(eq(buyerRequirements.companyId, trimmedId), eq(buyerRequirements.status, 'OPEN')))
      .orderBy(desc(buyerRequirements.updatedAt)),
    db
      .select()
      .from(inquiries)
      .where(
        and(
          or(
            eq(inquiries.ownerCompanyId, viewerCompanyId),
            eq(inquiries.counterpartyCompanyId, viewerCompanyId),
          ),
          or(
            eq(inquiries.ownerCompanyId, trimmedId),
            eq(inquiries.counterpartyCompanyId, trimmedId),
          ),
        ),
      ),
    db
      .select()
      .from(tradeMatches)
      .where(
        and(
          eq(tradeMatches.ownerCompanyId, viewerCompanyId),
          eq(tradeMatches.counterpartyCompanyId, trimmedId),
        ),
      ),
    db
      .select()
      .from(contactUnlocks)
      .where(
        and(
          eq(contactUnlocks.viewerCompanyId, viewerCompanyId),
          eq(contactUnlocks.targetCompanyId, trimmedId),
        ),
      )
      .limit(1),
  ]);

  const companyRow = companyRows[0];
  const partnerUser = partnerUsers[0];
  if (
    !companyRow &&
    sharedInquiries.length === 0 &&
    sharedMatches.length === 0 &&
    publishedProducts.length === 0
  ) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Company profile not found.');
  }

  const companyName =
    companyRow?.name ??
    sharedInquiries[0]?.counterpartyCompany ??
    sharedMatches[0]?.counterpartyCompany ??
    trimmedId;

  const location =
    (companyRow ? [companyRow.city, companyRow.country].filter(Boolean).join(', ') : '') ||
    sharedInquiries[0]?.counterpartyLocation ||
    sharedMatches[0]?.counterpartyLocation ||
    'Global Trade Hub';

  const country =
    companyRow?.country ?? location.split(',').map((s) => s.trim()).filter(Boolean).at(-1) ?? location;

  const verified = Boolean(
    companyRow?.verified ||
      sharedInquiries.some((i) => i.counterpartyVerified) ||
      sharedMatches.some((m) => m.counterpartyVerified),
  );

  const contactUnlocked =
    unlockRows.length > 0 || sharedInquiries.some((i) => i.contactUnlocked === true);

  const categories = Array.from(
    new Set([
      ...(companyRow?.businessSegments ?? []),
      ...publishedProducts.map((p) => p.category),
      ...openRequirements.map((r) => r.category),
      ...sharedInquiries.map((i) => i.category),
      ...sharedMatches.map((m) => m.category),
    ]),
  );

  const casNumbers = Array.from(
    new Set([
      ...publishedProducts.map((p) => extractCas(p.specs)).filter(Boolean),
      ...openRequirements.map((r) => extractCas(r.requiredSpecs)).filter(Boolean),
      ...sharedInquiries.map((i) => i.casNumber).filter(Boolean),
    ]),
  );

  const incoterms = Array.from(
    new Set([
      ...(companyRow?.incoterms ?? []),
      ...openRequirements.map((r) => r.incoterms),
      ...sharedInquiries.map((i) => i.incoterms),
    ]),
  );

  const regulatoryTags = extractRegulatoryTags(
    [
      companyRow?.bio ?? '',
      ...publishedProducts.map((p) => `${p.title} ${p.description}`),
      ...openRequirements.map((r) => `${r.title} ${r.description}`),
      ...sharedInquiries.map((i) => i.subject),
      ...sharedMatches.map((m) => `${m.productTitle} ${m.requirementTitle}`),
    ],
    companyRow?.certifications ?? [],
  );

  const productPortfolio: CompanyProductLine[] = [
    ...publishedProducts.map((p) => ({
      id: `prd_${p.id}`,
      title: p.title,
      category: p.category,
      casNumber: extractCas(p.specs),
      incoterms: companyRow?.incoterms.slice(0, 2).join(' / ') || 'FOB / CIF',
    })),
    ...openRequirements.map((r) => ({
      id: `req_${r.id}`,
      title: r.title,
      category: r.category,
      casNumber: extractCas(r.requiredSpecs),
      incoterms: r.incoterms,
    })),
    ...sharedInquiries.map((i) => ({
      id: `inq_${i.id}`,
      title: i.subject,
      category: i.category,
      casNumber: i.casNumber,
      incoterms: i.incoterms,
    })),
  ];

  const overviewSummary =
    companyRow?.bio?.trim() ||
    `${companyName} operates out of ${location} across ${categories.join(' and ') || 'Chemical, APIs & Pharma'} supply corridors.`;

  const tradeHighlights = [
    { id: `${trimmedId}_hub`, text: `Active global trade hub in ${location}` },
    regulatoryTags.length > 0
      ? {
          id: `${trimmedId}_reg`,
          text: `Supports ${regulatoryTags.join(', ')} quality & regulatory filings`,
        }
      : {
          id: `${trimmedId}_reg`,
          text: 'Standard Certificate of Analysis (COA) & technical documentation',
        },
    incoterms.length > 0
      ? {
          id: `${trimmedId}_terms`,
          text: `Supports ${incoterms.join(' / ')} international dispatch terms`,
        }
      : {
          id: `${trimmedId}_terms`,
          text: 'Flexible international CIF / FOB trade terms',
        },
  ];

  return {
    companyId: trimmedId,
    companyName,
    location,
    country,
    verified,
    contactUnlocked,
    ...(contactUnlocked
      ? {
          contactUserId: partnerUser?.id ?? sharedInquiries[0]?.counterpartyUserId,
          contactPerson: partnerUser?.fullName ?? sharedInquiries[0]?.counterpartyContact,
          contactEmail: partnerUser?.email ?? sharedInquiries[0]?.counterpartyEmail ?? undefined,
          contactPhone: partnerUser?.phone ?? sharedInquiries[0]?.counterpartyPhone ?? undefined,
        }
      : {}),
    overviewSummary,
    categories,
    casNumbers,
    incoterms,
    regulatoryTags,
    productPortfolio,
    tradeHighlights,
  };
}

export async function getUnlockedCompaniesForViewer(
  viewerCompanyId: string,
): Promise<DynamicCompanyProfile[]> {
  const db = requireDb();

  const [unlocks, unlockedInqs] = await Promise.all([
    db
      .select({ targetCompanyId: contactUnlocks.targetCompanyId })
      .from(contactUnlocks)
      .where(eq(contactUnlocks.viewerCompanyId, viewerCompanyId))
      .orderBy(desc(contactUnlocks.unlockedAt)),
    db
      .select({ counterpartyCompanyId: inquiries.counterpartyCompanyId })
      .from(inquiries)
      .where(and(eq(inquiries.ownerCompanyId, viewerCompanyId), eq(inquiries.contactUnlocked, true))),
  ]);

  const targetIds = Array.from(
    new Set([
      ...unlocks.map((u) => u.targetCompanyId),
      ...unlockedInqs.map((i) => i.counterpartyCompanyId),
    ]),
  );

  const profiles: DynamicCompanyProfile[] = [];
  for (const targetId of targetIds) {
    try {
      const profile = await getDynamicCompanyProfileById(targetId, viewerCompanyId);
      profiles.push(profile);
    } catch {
      // Skip if referenced company no longer exists
    }
  }
  return profiles;
}
