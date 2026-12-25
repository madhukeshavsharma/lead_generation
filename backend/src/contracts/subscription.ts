import { z } from 'zod';

export const AccountStatusSchema = z.enum(['PENDING_VERIFICATION', 'ACTIVE', 'SUSPENDED']);
export type AccountStatus = z.infer<typeof AccountStatusSchema>;

export const SubscriptionTierSchema = z.enum([
  'PENDING',
  'FREE',
  'STARTER',
  'GROWTH',
  'ENTERPRISE',
]);
export type SubscriptionTier = z.infer<typeof SubscriptionTierSchema>;

export const PaidSubscriptionTierSchema = z.enum(['STARTER', 'GROWTH', 'ENTERPRISE']);
export type PaidSubscriptionTier = z.infer<typeof PaidSubscriptionTierSchema>;

export const QuotaCounterSchema = z.object({
  limit: z.number().int().nonnegative(),
  remaining: z.number().int().nonnegative(),
  used: z.number().int().nonnegative(),
});
export type QuotaCounter = z.infer<typeof QuotaCounterSchema>;

export const SubscriptionSummarySchema = z.object({
  accountStatus: AccountStatusSchema,
  verified: z.boolean(),
  tier: SubscriptionTierSchema,
  planName: z.string(),
  buyerLeads: QuotaCounterSchema,
  supplierLeads: QuotaCounterSchema,
  companyContacts: QuotaCounterSchema,
  companyViews: QuotaCounterSchema,
  updatedAt: z.string(),
});
export type SubscriptionSummary = z.infer<typeof SubscriptionSummarySchema>;

export interface SubscriptionPlanSpec {
  tier: Exclude<SubscriptionTier, 'PENDING'>;
  name: string;
  tagline: string;
  monthlyPriceInr: number;
  monthlyPriceUsd: number;
  buyerLeads: number;
  supplierLeads: number;
  companyContacts: number;
  companyViews: number;
  recommended?: boolean;
}

export const FREE_TIER_QUOTAS = {
  buyerLeads: 10,
  supplierLeads: 1,
  companyContacts: 1,
  companyViews: 0,
} as const;

export const SUBSCRIPTION_PLANS: SubscriptionPlanSpec[] = [
  {
    tier: 'FREE',
    name: 'Free Tier',
    tagline: 'Automatically activated once your organization is verified by Sofons.',
    monthlyPriceInr: 0,
    monthlyPriceUsd: 0,
    buyerLeads: FREE_TIER_QUOTAS.buyerLeads,
    supplierLeads: FREE_TIER_QUOTAS.supplierLeads,
    companyContacts: FREE_TIER_QUOTAS.companyContacts,
    companyViews: FREE_TIER_QUOTAS.companyViews,
  },
  {
    tier: 'STARTER',
    name: 'Starter Trade',
    tagline: 'Expand active sourcing RFQs, supplier listings, and partner company reveals.',
    monthlyPriceInr: 2499,
    monthlyPriceUsd: 29,
    buyerLeads: 25,
    supplierLeads: 10,
    companyContacts: 15,
    companyViews: 10,
  },
  {
    tier: 'GROWTH',
    name: 'Growth Partner',
    tagline: 'High-volume API, Chemical & Pharma trade teams with frequent partner unlocks.',
    monthlyPriceInr: 6999,
    monthlyPriceUsd: 79,
    buyerLeads: 100,
    supplierLeads: 50,
    companyContacts: 75,
    companyViews: 50,
    recommended: true,
  },
  {
    tier: 'ENTERPRISE',
    name: 'Enterprise Desk',
    tagline: 'Multi-plant sourcing & global export operations with maximum inquiry bandwidth.',
    monthlyPriceInr: 19999,
    monthlyPriceUsd: 229,
    buyerLeads: 500,
    supplierLeads: 250,
    companyContacts: 300,
    companyViews: 200,
  },
];

export const UpgradeSubscriptionRequestSchema = z.object({
  tier: PaidSubscriptionTierSchema,
});
export type UpgradeSubscriptionPayload = z.infer<typeof UpgradeSubscriptionRequestSchema>;

export const AdminVerifyAndQuotaSchema = z.object({
  verified: z.boolean().default(true),
  tier: SubscriptionTierSchema.exclude(['PENDING']).optional(),
  buyerLeads: z.number().int().nonnegative().optional(),
  supplierLeads: z.number().int().nonnegative().optional(),
  companyContacts: z.number().int().nonnegative().optional(),
  companyViews: z.number().int().nonnegative().optional(),
  notes: z.string().trim().max(300).optional(),
});
export type AdminVerifyAndQuotaPayload = z.infer<typeof AdminVerifyAndQuotaSchema>;
