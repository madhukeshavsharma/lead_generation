import type { PRODUCT_CATEGORIES } from '@/shared/contracts/catalog';

export type LeadKind = 'ALL' | 'BUYER_NEED' | 'SUPPLIER_OFFER';
export type LeadCategoryFilter = 'ALL' | (typeof PRODUCT_CATEGORIES)[number];

export interface LeadsQuery {
  q?: string;
  kind?: LeadKind;
  category?: string;
}

export interface TradeLeadItem {
  id: string;
  kind: 'BUYER_NEED' | 'SUPPLIER_OFFER';
  title: string;
  category: string;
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
