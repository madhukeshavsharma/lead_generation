import { z } from 'zod';
import { BusinessCategorySchema } from './auth.js';

export const FavoriteSourceTypeSchema = z.enum(['LEAD_DIRECTORY', 'SMART_MATCH']);
export type FavoriteSourceType = z.infer<typeof FavoriteSourceTypeSchema>;

export const FavoriteItemKindSchema = z.enum([
  'BUYER_NEED',
  'SUPPLIER_OFFER',
  'FOR_BUYER',
  'FOR_SUPPLIER',
]);
export type FavoriteItemKind = z.infer<typeof FavoriteItemKindSchema>;

export const CreateFavoriteSchema = z.object({
  sourceType: FavoriteSourceTypeSchema,
  itemId: z.string().trim().min(1).max(64),
  itemKind: FavoriteItemKindSchema,
  title: z.string().trim().min(2).max(180),
  category: BusinessCategorySchema,
  casNumber: z.string().trim().max(80).optional().default(''),
  gradeOrFiling: z.string().trim().max(160).optional().default(''),
  quantityLabel: z.string().trim().max(80).optional().default(''),
  location: z.string().trim().max(160).optional().default(''),
  incoterms: z.string().trim().max(40).optional().default(''),
  timeline: z.string().trim().max(80).optional().default(''),
  verified: z.boolean().default(false),
  summary: z.string().trim().max(2000).optional().default(''),
  highlights: z.array(z.string().trim().max(240)).max(10).optional().default([]),
  partnerUserId: z.string().trim().min(1).max(64),
  partnerCompanyId: z.string().trim().min(1).max(64),
  partnerCompany: z.string().trim().min(1).max(160),
  partnerContact: z.string().trim().min(1).max(120),
  matchScore: z.number().int().min(0).max(100).nullable().optional(),
});
export type CreateFavoritePayload = z.infer<typeof CreateFavoriteSchema>;

export interface FavoriteLeadItem {
  id: string;
  sourceType: FavoriteSourceType;
  itemId: string;
  itemKind: FavoriteItemKind;
  title: string;
  category: (typeof BusinessCategorySchema)['_output'];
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
