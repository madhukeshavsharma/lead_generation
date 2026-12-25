import { desc, eq } from 'drizzle-orm';
import {
  ALLOWED_BUSINESS_CATEGORIES,
  type BusinessDetails,
  type BusinessDocument,
  type UserProfile,
} from '../../contracts/auth.js';
import { requireDb } from '../../db/index.js';
import {
  companies,
  companyDocuments,
  passwordResetTokens,
  refreshSessions,
  users,
} from '../../db/schema.js';
import { mapCompanySubscriptionSummary } from '../subscription/subscription.service.js';

export type DbUserRow = typeof users.$inferSelect;
export type DbCompanyRow = typeof companies.$inferSelect;
export type DbDocumentRow = typeof companyDocuments.$inferSelect;

const ALLOWED_CATEGORY_SET = new Set<string>(ALLOWED_BUSINESS_CATEGORIES);

function toBusinessCategoryList(
  raw: string[],
): Array<(typeof ALLOWED_BUSINESS_CATEGORIES)[number]> {
  return raw.filter((item): item is (typeof ALLOWED_BUSINESS_CATEGORIES)[number] =>
    ALLOWED_CATEGORY_SET.has(item),
  );
}

export function mapToUserProfile(
  user: DbUserRow,
  company: DbCompanyRow,
  docs: DbDocumentRow[],
): UserProfile {
  const mappedDocs: BusinessDocument[] = docs.map((doc) => ({
    id: doc.id,
    docType: doc.docType,
    fileName: doc.fileName,
    mimeType: doc.mimeType,
    sizeBytes: doc.sizeBytes,
    certificateNumber: doc.certificateNumber,
    expiryDate: doc.expiryDate,
    uploadedAt: doc.uploadedAt.toISOString(),
    ...(doc.dataUrl ? { dataUrl: doc.dataUrl } : {}),
  }));

  const businessDetails: BusinessDetails = {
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
    businessSegments: toBusinessCategoryList(company.businessSegments),
    certifications: company.certifications,
    pharmacopeiaGrades: company.pharmacopeiaGrades,
    incoterms: company.incoterms,
    annualCapacity: company.annualCapacity,
    cleanroomStandard: company.cleanroomStandard,
    packagingColdChain: company.packagingColdChain,
    primaryCasNumbers: company.primaryCasNumbers,
    documents: mappedDocs,
  };

  const subscription = mapCompanySubscriptionSummary(company);

  return {
    id: user.id,
    companyId: company.id,
    fullName: user.fullName,
    email: user.email,
    phone: user.phone ?? null,
    companyName: company.name,
    city: company.city ?? null,
    country: company.country ?? null,
    bio: company.bio ?? null,
    emailVerified: user.emailVerified,
    role: (user.role === 'ADMIN' ? 'ADMIN' : 'MEMBER'),
    accountStatus: subscription.accountStatus,
    subscription,
    businessDetails,
    createdAt: user.createdAt.toISOString(),
    updatedAt: user.updatedAt.toISOString(),
  };
}

export async function findUserWithCompanyByEmail(email: string) {
  const db = requireDb();
  const normalized = email.trim().toLowerCase();
  const rows = await db
    .select()
    .from(users)
    .innerJoin(companies, eq(users.companyId, companies.id))
    .where(eq(users.email, normalized))
    .limit(1);

  const row = rows[0];
  if (!row) return null;

  const docs = await db
    .select()
    .from(companyDocuments)
    .where(eq(companyDocuments.companyId, row.companies.id))
    .orderBy(desc(companyDocuments.uploadedAt));

  return {
    user: row.users,
    company: row.companies,
    documents: docs,
  };
}

export async function findUserWithCompanyById(userId: string) {
  const db = requireDb();
  const rows = await db
    .select()
    .from(users)
    .innerJoin(companies, eq(users.companyId, companies.id))
    .where(eq(users.id, userId))
    .limit(1);

  const row = rows[0];
  if (!row) return null;

  const docs = await db
    .select()
    .from(companyDocuments)
    .where(eq(companyDocuments.companyId, row.companies.id))
    .orderBy(desc(companyDocuments.uploadedAt));

  return {
    user: row.users,
    company: row.companies,
    documents: docs,
  };
}

export async function findRefreshSessionByHash(tokenHash: string) {
  const db = requireDb();
  const rows = await db
    .select()
    .from(refreshSessions)
    .where(eq(refreshSessions.tokenHash, tokenHash))
    .limit(1);
  return rows[0] ?? null;
}

export async function revokeRefreshSessionFamily(familyId: string) {
  const db = requireDb();
  await db
    .update(refreshSessions)
    .set({ revokedAt: new Date() })
    .where(eq(refreshSessions.familyId, familyId));
}

export async function revokeRefreshSessionByHash(tokenHash: string) {
  const db = requireDb();
  await db
    .update(refreshSessions)
    .set({ revokedAt: new Date() })
    .where(eq(refreshSessions.tokenHash, tokenHash));
}

export async function createRefreshSession(input: {
  id: string;
  userId: string;
  familyId: string;
  tokenHash: string;
  expiresAt: Date;
}) {
  const db = requireDb();
  await db.insert(refreshSessions).values(input);
}

export async function findResetTokenByHash(tokenHash: string) {
  const db = requireDb();
  const rows = await db
    .select()
    .from(passwordResetTokens)
    .where(eq(passwordResetTokens.tokenHash, tokenHash))
    .limit(1);
  return rows[0] ?? null;
}
