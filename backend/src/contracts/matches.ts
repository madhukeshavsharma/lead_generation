import { z } from 'zod';
import { BusinessCategorySchema } from './auth.js';
import { ProductCurrencySchema, ProductUnitSchema } from './catalog.js';

export const MatchStatusSchema = z.enum(['NEW', 'VIEWED', 'CONTACTED', 'DISMISSED']);
export type MatchStatus = z.infer<typeof MatchStatusSchema>;

export const MatchDirectionSchema = z.enum(['FOR_BUYER', 'FOR_SUPPLIER']);
export type MatchDirection = z.infer<typeof MatchDirectionSchema>;

export const MatchFactorSchema = z.object({
  label: z.string(),
  weight: z.number().int().min(0).max(100),
  score: z.number().min(0).max(100),
  detail: z.string(),
});
export type MatchFactor = z.infer<typeof MatchFactorSchema>;

export const TradeMatchSchema = z.object({
  id: z.string(),
  direction: MatchDirectionSchema,
  status: MatchStatusSchema,
  overallScore: z.number().min(0).max(100),
  category: BusinessCategorySchema,
  counterpartyUserId: z.string(),
  counterpartyCompanyId: z.string(),
  counterpartyCompany: z.string(),
  counterpartyLocation: z.string(),
  counterpartyVerified: z.boolean(),
  requirementTitle: z.string(),
  requirementRef: z.string(),
  requiredQty: z.number().int().positive(),
  unit: ProductUnitSchema,
  targetUnitPrice: z.number().nonnegative(),
  currency: ProductCurrencySchema,
  neededBy: z.string(),
  productTitle: z.string(),
  productSku: z.string(),
  productMoq: z.number().int().positive(),
  productMinPrice: z.number().nonnegative(),
  productMaxPrice: z.number().nonnegative(),
  leadTimeDays: z.number().int().positive(),
  factors: z.array(MatchFactorSchema),
  computedAt: z.string(),
});
export type TradeMatch = z.infer<typeof TradeMatchSchema>;

export const UpdateMatchStatusSchema = z.object({
  status: MatchStatusSchema,
});
