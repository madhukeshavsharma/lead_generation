import { and, desc, eq, ne } from 'drizzle-orm';
import { ERROR_CODES } from '../../contracts/common.js';
import type { VerificationStatus } from '../../contracts/v5.js';
import { requireDb } from '../../db/index.js';
import { companies, companyDocuments } from '../../db/schema.js';
import { AppError } from '../../shared/errors.js';
import { emitCompanyNotification, recordAuditLog } from '../events/notifications.service.js';
import { buildVerifiedFreeTierUpdate } from '../subscription/subscription.service.js';

export async function getCompanyKycStatus(companyId: string) {
  const db = requireDb();
  const [company] = await db
    .select()
    .from(companies)
    .where(eq(companies.id, companyId))
    .limit(1);

  if (!company) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Company not found.');
  }

  const docs = await db
    .select()
    .from(companyDocuments)
    .where(eq(companyDocuments.companyId, companyId))
    .orderBy(desc(companyDocuments.uploadedAt));

  return {
    companyId: company.id,
    companyName: company.name,
    verified: company.verified,
    kycStatus: company.kycStatus,
    documents: docs.map((d) => ({
      id: d.id,
      docType: d.docType,
      fileName: d.fileName,
      certificateNumber: d.certificateNumber,
      expiryDate: d.expiryDate,
      verificationStatus: d.verificationStatus as VerificationStatus,
      reviewNotes: d.reviewNotes,
      reviewedAt: d.reviewedAt ? d.reviewedAt.toISOString() : null,
      uploadedAt: d.uploadedAt.toISOString(),
    })),
  };
}

export async function submitCompanyKyc(userId: string, companyId: string, notes: string) {
  const db = requireDb();
  const docs = await db
    .select({ id: companyDocuments.id })
    .from(companyDocuments)
    .where(eq(companyDocuments.companyId, companyId));

  if (docs.length === 0) {
    throw new AppError(
      400,
      ERROR_CODES.VALIDATION_ERROR,
      'Upload at least one compliance document (WHO-GMP, COA, MSDS, or Drug License) before submitting KYC.',
    );
  }

  await db
    .update(companies)
    .set({ kycStatus: 'PENDING_REVIEW', updatedAt: new Date() })
    .where(eq(companies.id, companyId));

  await recordAuditLog({
    companyId,
    actorUserId: userId,
    action: 'KYC_SUBMITTED',
    targetType: 'COMPANY',
    targetId: companyId,
    metadata: { documentCount: docs.length, notes },
  });

  return getCompanyKycStatus(companyId);
}

export async function listAdminKycQueue() {
  const db = requireDb();
  const rows = await db
    .select({
      companyId: companies.id,
      companyName: companies.name,
      country: companies.country,
      verified: companies.verified,
      kycStatus: companies.kycStatus,
      updatedAt: companies.updatedAt,
    })
    .from(companies)
    .where(ne(companies.kycStatus, 'UNSUBMITTED'))
    .orderBy(desc(companies.updatedAt));

  return rows.map((row) => ({
    ...row,
    updatedAt: row.updatedAt.toISOString(),
  }));
}

export async function reviewKycDocument(params: {
  adminUserId: string;
  companyId: string;
  docId: string;
  status: 'VERIFIED' | 'REJECTED';
  notes: string;
}) {
  const db = requireDb();
  const now = new Date();
  const [updated] = await db
    .update(companyDocuments)
    .set({
      verificationStatus: params.status,
      reviewNotes: params.notes,
      reviewedAt: now,
    })
    .where(
      and(
        eq(companyDocuments.companyId, params.companyId),
        eq(companyDocuments.id, params.docId),
      ),
    )
    .returning();

  if (!updated) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Company compliance document not found.');
  }

  await recordAuditLog({
    companyId: params.companyId,
    actorUserId: params.adminUserId,
    action: 'KYC_DOCUMENT_REVIEWED',
    targetType: 'COMPANY_DOCUMENT',
    targetId: params.docId,
    metadata: { status: params.status, notes: params.notes, fileName: updated.fileName },
  });

  return {
    id: updated.id,
    companyId: updated.companyId,
    verificationStatus: updated.verificationStatus as VerificationStatus,
    reviewNotes: updated.reviewNotes,
    reviewedAt: updated.reviewedAt?.toISOString() ?? null,
  };
}

export async function verifyCompanyAccount(params: {
  adminUserId: string;
  companyId: string;
  verified: boolean;
  notes: string;
}) {
  const db = requireDb();
  const nextKycStatus = params.verified ? 'VERIFIED' : 'REJECTED';
  const now = new Date();

  const [existing] = await db
    .select({
      accountStatus: companies.accountStatus,
      subscriptionTier: companies.subscriptionTier,
    })
    .from(companies)
    .where(eq(companies.id, params.companyId))
    .limit(1);

  if (!existing) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Company not found.');
  }

  const shouldProvisionFreeTier =
    params.verified &&
    (existing.accountStatus === 'PENDING_VERIFICATION' || existing.subscriptionTier === 'PENDING');

  const [updated] = await db
    .update(companies)
    .set(
      shouldProvisionFreeTier
        ? {
            ...buildVerifiedFreeTierUpdate(now),
            kycStatus: nextKycStatus,
          }
        : {
            verified: params.verified,
            ...(params.verified ? { accountStatus: 'ACTIVE' } : {}),
            kycStatus: nextKycStatus,
            updatedAt: now,
          },
    )
    .where(eq(companies.id, params.companyId))
    .returning();

  if (!updated) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Company not found.');
  }

  await recordAuditLog({
    companyId: params.companyId,
    actorUserId: params.adminUserId,
    action: params.verified ? 'COMPANY_KYC_VERIFIED' : 'COMPANY_KYC_REJECTED',
    targetType: 'COMPANY',
    targetId: params.companyId,
    metadata: { verified: params.verified, notes: params.notes },
  });

  if (params.verified) {
    await emitCompanyNotification({
      companyId: params.companyId,
      kind: 'KYC_VERIFIED',
      title: 'Organization Compliance Verified',
      body: `${updated.name} is now a Verified Partner across Sofons leads, Smart Matches, and Catalogs.`,
      targetRoute: '/profile',
      entityId: params.companyId,
    });
  }

  return getCompanyKycStatus(params.companyId);
}
