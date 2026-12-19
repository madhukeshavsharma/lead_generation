import { companiesGateway } from '@/shared/api/companiesGateway';
import type { DynamicCompanyProfile } from '@/shared/contracts/company';

/**
 * Fetches a public-facing partner company profile strictly by canonical `companyId`.
 */
export async function loadDynamicCompanyProfile(
  companyId: string,
): Promise<DynamicCompanyProfile | null> {
  return companiesGateway.getCompanyProfile(companyId);
}

/**
 * Loads all unique partner companies whose contact details were unlocked/viewed
 * inside Inquiries chat, keyed strictly by canonical `companyId`.
 */
export async function loadUnlockedCompanies(): Promise<DynamicCompanyProfile[]> {
  return companiesGateway.listUnlockedCompanies();
}
