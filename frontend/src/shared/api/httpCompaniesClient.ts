import { requestJson } from '@/shared/api/httpClient';
import type { DynamicCompanyProfile } from '@/shared/contracts/company';

export interface CompaniesGateway {
  listUnlockedCompanies(): Promise<DynamicCompanyProfile[]>;
  getCompanyProfile(companyId: string): Promise<DynamicCompanyProfile | null>;
}

export const httpCompaniesClient: CompaniesGateway = {
  async listUnlockedCompanies(): Promise<DynamicCompanyProfile[]> {
    const res = await requestJson<{ data: DynamicCompanyProfile[] }>('/companies/unlocked', {
      method: 'GET',
      auth: true,
    });
    return res.data;
  },

  async getCompanyProfile(companyId: string): Promise<DynamicCompanyProfile | null> {
    try {
      const res = await requestJson<{ data: DynamicCompanyProfile }>(
        `/companies/${encodeURIComponent(companyId)}`,
        {
          method: 'GET',
          auth: true,
        },
      );
      return res.data;
    } catch {
      return null;
    }
  },
};
