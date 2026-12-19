import { z } from 'zod';
import { ALLOWED_BUSINESS_CATEGORIES } from './auth.js';

export const LeadKindFilterSchema = z.enum(['ALL', 'BUYER_NEED', 'SUPPLIER_OFFER']);
export const LeadCategoryFilterSchema = z.enum(['ALL', ...ALLOWED_BUSINESS_CATEGORIES]);

export const LeadsQuerySchema = z.object({
  q: z.string().trim().max(120).optional().default(''),
  kind: LeadKindFilterSchema.optional().default('ALL'),
  category: LeadCategoryFilterSchema.optional().default('ALL'),
});
export type LeadsQuery = z.infer<typeof LeadsQuerySchema>;

export interface TradeLeadItem {
  id: string;
  kind: 'BUYER_NEED' | 'SUPPLIER_OFFER';
  title: string;
  category: (typeof ALLOWED_BUSINESS_CATEGORIES)[number];
  casNumber: string;
  gradeOrFiling: string;
  quantityLabel: string;
  location: string;
  incoterms: string;
  timeline: string;
  verified: boolean;
  summary: string;
  highlights: string[];
  partnerUserId: string;
  partnerCompanyId: string;
  partnerCompany: string;
  partnerContact: string;
  alreadyConnected: boolean;
}

export type ActivityKind = 'DEAL_CLOSED' | 'BUYER_LEAD' | 'SUPPLIER_LEAD';

export interface ActivityFeedEvent {
  id: string;
  kind: ActivityKind;
  badge: string;
  title: string;
  detail: string;
  timeAgo: string;
  targetRoute: string;
}
