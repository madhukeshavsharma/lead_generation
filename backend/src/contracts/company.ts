import type { BusinessCategorySchema } from './auth.js';
import type { z } from 'zod';

export type AllowedCategory = z.infer<typeof BusinessCategorySchema>;

export interface CompanyProductLine {
  id: string;
  title: string;
  category: string;
  casNumber: string;
  incoterms: string;
}

export interface DynamicCompanyProfile {
  companyId: string;
  companyName: string;
  location: string;
  country: string;
  verified: boolean;
  contactUnlocked: boolean;
  contactUserId?: string;
  contactPerson?: string;
  contactEmail?: string;
  contactPhone?: string;
  overviewSummary: string;
  categories: string[];
  casNumbers: string[];
  incoterms: string[];
  regulatoryTags: string[];
  productPortfolio: CompanyProductLine[];
  tradeHighlights: Array<{ id: string; text: string }>;
}
