import { eq, inArray, or } from 'drizzle-orm';
import '../config/env.js';
import { closeDatabase, requireDb } from './index.js';
import { companies, users } from './schema.js';
import { buildVerifiedFreeTierUpdate } from '../modules/subscription/subscription.service.js';

async function verifyAllPendingAccounts(): Promise<void> {
  const db = requireDb();
  const now = new Date();

  const updatedCompanies = await db
    .update(companies)
    .set({
      ...buildVerifiedFreeTierUpdate(now),
      kycStatus: 'VERIFIED',
    })
    .where(or(eq(companies.verified, false), eq(companies.accountStatus, 'PENDING_VERIFICATION')))
    .returning({
      id: companies.id,
      name: companies.name,
      verified: companies.verified,
      accountStatus: companies.accountStatus,
      subscriptionTier: companies.subscriptionTier,
    });

  if (updatedCompanies.length > 0) {
    await db
      .update(users)
      .set({ emailVerified: true, updatedAt: now })
      .where(
        inArray(
          users.companyId,
          updatedCompanies.map((c) => c.id),
        ),
      );
  }

  console.log(
    JSON.stringify(
      {
        verifiedCount: updatedCompanies.length,
        companies: updatedCompanies,
      },
      null,
      2,
    ),
  );
}

verifyAllPendingAccounts()
  .catch((err: unknown) => {
    console.error('Failed to verify pending accounts:', err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await closeDatabase();
  });
