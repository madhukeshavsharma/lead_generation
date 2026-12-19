import { z } from 'zod';
import { BusinessCategorySchema } from './auth.js';
import {
  ProductCurrencySchema,
  ProductSpecSchema,
  ProductUnitSchema,
} from './catalog.js';

export const RequirementStatusSchema = z.enum([
  'DRAFT',
  'OPEN',
  'IN_REVIEW',
  'AWARDED',
  'CLOSED',
]);
export type RequirementStatus = z.infer<typeof RequirementStatusSchema>;

export const RequirementUrgencySchema = z.enum(['STANDARD', 'PRIORITY', 'URGENT']);
export type RequirementUrgency = z.infer<typeof RequirementUrgencySchema>;

export const IncotermsSchema = z.enum(['FOB', 'CIF', 'EXW', 'DDP', 'DAP']);
export type Incoterms = z.infer<typeof IncotermsSchema>;

export const BuyerRequirementSchema = z.object({
  id: z.string(),
  title: z.string(),
  referenceCode: z.string(),
  category: BusinessCategorySchema,
  description: z.string(),
  requiredQty: z.number().int().positive(),
  unit: ProductUnitSchema,
  targetUnitPrice: z.number().nonnegative(),
  currency: ProductCurrencySchema,
  neededBy: z.string(),
  deliveryCountry: z.string(),
  incoterms: IncotermsSchema,
  urgency: RequirementUrgencySchema,
  requiredSpecs: z.array(ProductSpecSchema),
  status: RequirementStatusSchema,
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type BuyerRequirement = z.infer<typeof BuyerRequirementSchema>;

export const UpsertRequirementRequestSchema = z.object({
  title: z.string().trim().min(3, 'Requirement title must be at least 3 characters').max(140),
  referenceCode: z.string().trim().min(2, 'Reference code is required').max(48),
  category: BusinessCategorySchema,
  description: z.string().trim().min(10, 'Add at least 10 characters of description').max(2000),
  requiredQty: z.coerce.number().int().min(1, 'Quantity must be at least 1'),
  unit: ProductUnitSchema,
  targetUnitPrice: z.coerce.number().min(0, 'Target price cannot be negative'),
  currency: ProductCurrencySchema,
  neededBy: z.string().trim().min(4, 'Target delivery date is required').max(40),
  deliveryCountry: z.string().trim().min(2, 'Delivery country is required').max(80),
  incoterms: IncotermsSchema,
  urgency: RequirementUrgencySchema,
  requiredSpecs: z.array(ProductSpecSchema).max(12).default([]),
  status: RequirementStatusSchema.default('OPEN'),
});
export type UpsertRequirementPayload = z.infer<typeof UpsertRequirementRequestSchema>;

export const UpdateRequirementStatusSchema = z.object({
  status: RequirementStatusSchema,
});
