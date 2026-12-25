export type FavoriteSourceType = 'LEAD_DIRECTORY' | 'SMART_MATCH';
export type FavoriteItemKind = 'BUYER_NEED' | 'SUPPLIER_OFFER' | 'FOR_BUYER' | 'FOR_SUPPLIER';

export interface CreateFavoritePayload {
  sourceType: FavoriteSourceType;
  itemId: string;
  itemKind: FavoriteItemKind;
  title: string;
  category: 'Chemical' | 'APIs' | 'Pharma';
  casNumber?: string;
  gradeOrFiling?: string;
  quantityLabel?: string;
  location?: string;
  incoterms?: string;
  timeline?: string;
  verified: boolean;
  summary?: string;
  highlights?: string[];
  partnerUserId: string;
  partnerCompanyId: string;
  partnerCompany: string;
  partnerContact: string;
  matchScore?: number | null;
}

export interface FavoriteLeadItem {
  id: string;
  sourceType: FavoriteSourceType;
  itemId: string;
  itemKind: FavoriteItemKind;
  title: string;
  category: 'Chemical' | 'APIs' | 'Pharma';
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
  matchScore: number | null;
  alreadyConnected: boolean;
  createdAt: string;
}
