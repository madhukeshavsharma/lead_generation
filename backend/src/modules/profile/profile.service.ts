import { and, eq } from 'drizzle-orm';
import type {
  BusinessDocument,
  ChangePasswordPayload,
  MessageResponse,
  UpdateProfilePayload,
  UploadProfileDocumentPayload,
  UserProfile,
} from '../../contracts/auth.js';
import { ERROR_CODES } from '../../contracts/common.js';
import { requireDb } from '../../db/index.js';
import {
  companies,
  companyDocuments,
  refreshSessions,
  users,
} from '../../db/schema.js';
import { generatePrefixedId, hashPassword, verifyPassword } from '../../shared/crypto.js';
import { AppError } from '../../shared/errors.js';
import { findUserWithCompanyById, mapToUserProfile } from '../auth/auth.repository.js';

export async function getProfileByUserId(userId: string): Promise<UserProfile> {
  const found = await findUserWithCompanyById(userId);
  if (!found) {
    throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'Session invalid or user not found.');
  }
  return mapToUserProfile(found.user, found.company, found.documents);
}

export async function updateProfileByUserId(
  userId: string,
  companyId: string,
  payload: UpdateProfilePayload,
): Promise<UserProfile> {
  const db = requireDb();
  const now = new Date();

  await db.transaction(async (tx) => {
    const [existingUser] = await tx
      .select()
      .from(users)
      .where(eq(users.id, userId))
      .limit(1);

    if (!existingUser || existingUser.companyId !== companyId) {
      throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'User account not found.');
    }

    await tx
      .update(users)
      .set({
        fullName: payload.fullName.trim(),
        ...(payload.phone !== undefined ? { phone: payload.phone?.trim() || null } : {}),
        updatedAt: now,
      })
      .where(eq(users.id, userId));

    const biz = payload.businessDetails;
    await tx
      .update(companies)
      .set({
        name: payload.companyName.trim(),
        ...(payload.city !== undefined ? { city: payload.city?.trim() || null } : {}),
        ...(payload.country !== undefined ? { country: payload.country?.trim() || null } : {}),
        ...(payload.bio !== undefined ? { bio: payload.bio?.trim() || null } : {}),
        ...(biz
          ? {
              tradeRole: biz.tradeRole,
              legalEntityType: biz.legalEntityType,
              yearEstablished: biz.yearEstablished,
              website: biz.website,
              gstVatNumber: biz.gstVatNumber,
              cinRegistrationNo: biz.cinRegistrationNo,
              iecCode: biz.iecCode,
              dunsNumber: biz.dunsNumber,
              drugLicenseNo: biz.drugLicenseNo,
              cdscoReachNumber: biz.cdscoReachNumber,
              plantAddress: biz.plantAddress,
              businessSegments: biz.businessSegments,
              certifications: biz.certifications,
              pharmacopeiaGrades: biz.pharmacopeiaGrades,
              incoterms: biz.incoterms,
              annualCapacity: biz.annualCapacity,
              cleanroomStandard: biz.cleanroomStandard,
              packagingColdChain: biz.packagingColdChain,
              primaryCasNumbers: biz.primaryCasNumbers,
            }
          : {}),
        updatedAt: now,
      })
      .where(eq(companies.id, companyId));

    if (biz) {
      await tx.delete(companyDocuments).where(eq(companyDocuments.companyId, companyId));
      if (biz.documents.length > 0) {
        await tx.insert(companyDocuments).values(
          biz.documents.map((doc) => ({
            id: doc.id,
            companyId,
            uploadedByUserId: userId,
            docType: doc.docType,
            fileName: doc.fileName,
            mimeType: doc.mimeType || 'application/octet-stream',
            sizeBytes: doc.sizeBytes,
            certificateNumber: doc.certificateNumber ?? '',
            expiryDate: doc.expiryDate ?? '',
            dataUrl: doc.dataUrl ?? null,
            uploadedAt: Number.isNaN(Date.parse(doc.uploadedAt))
              ? now
              : new Date(doc.uploadedAt),
          })),
        );
      }
    }
  });

  return getProfileByUserId(userId);
}

export async function changeUserPassword(
  userId: string,
  payload: ChangePasswordPayload,
): Promise<MessageResponse> {
  const db = requireDb();
  const [user] = await db.select().from(users).where(eq(users.id, userId)).limit(1);

  if (!user) {
    throw new AppError(401, ERROR_CODES.UNAUTHORIZED, 'User account not found.');
  }

  const valid = await verifyPassword(payload.currentPassword, user.passwordHash);
  if (!valid) {
    throw new AppError(400, ERROR_CODES.VALIDATION_ERROR, 'Current password is incorrect.');
  }

  const passwordHash = await hashPassword(payload.newPassword);
  const now = new Date();

  await db.transaction(async (tx) => {
    await tx.update(users).set({ passwordHash, updatedAt: now }).where(eq(users.id, userId));
    await tx
      .update(refreshSessions)
      .set({ revokedAt: now })
      .where(eq(refreshSessions.userId, userId));
  });

  return { message: 'Password updated successfully.' };
}

export async function uploadCompanyDocument(
  userId: string,
  companyId: string,
  payload: UploadProfileDocumentPayload,
): Promise<BusinessDocument> {
  const db = requireDb();
  const id = payload.id ?? generatePrefixedId('doc');
  const now = new Date();

  await db
    .insert(companyDocuments)
    .values({
      id,
      companyId,
      uploadedByUserId: userId,
      docType: payload.docType,
      fileName: payload.fileName,
      mimeType: payload.mimeType,
      sizeBytes: payload.sizeBytes,
      certificateNumber: payload.certificateNumber ?? '',
      expiryDate: payload.expiryDate ?? '',
      dataUrl: payload.dataUrl ?? null,
      uploadedAt: now,
    })
    .onConflictDoUpdate({
      target: [companyDocuments.companyId, companyDocuments.id],
      set: {
        docType: payload.docType,
        fileName: payload.fileName,
        mimeType: payload.mimeType,
        sizeBytes: payload.sizeBytes,
        certificateNumber: payload.certificateNumber ?? '',
        expiryDate: payload.expiryDate ?? '',
        dataUrl: payload.dataUrl ?? null,
        uploadedAt: now,
      },
    });

  return {
    id,
    docType: payload.docType,
    fileName: payload.fileName,
    mimeType: payload.mimeType,
    sizeBytes: payload.sizeBytes,
    certificateNumber: payload.certificateNumber ?? '',
    expiryDate: payload.expiryDate ?? '',
    uploadedAt: now.toISOString(),
    ...(payload.dataUrl ? { dataUrl: payload.dataUrl } : {}),
  };
}

export async function deleteCompanyDocument(companyId: string, docId: string): Promise<void> {
  const db = requireDb();
  const deleted = await db
    .delete(companyDocuments)
    .where(and(eq(companyDocuments.companyId, companyId), eq(companyDocuments.id, docId)))
    .returning({ id: companyDocuments.id });

  if (deleted.length === 0) {
    throw new AppError(404, ERROR_CODES.NOT_FOUND, 'Company compliance document not found.');
  }
}
