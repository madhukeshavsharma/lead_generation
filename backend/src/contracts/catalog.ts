import { z } from 'zod';
import { BusinessCategorySchema } from './auth.js';

export const ProductStatusSchema = z.enum(['DRAFT', 'PUBLISHED', 'PAUSED', 'ARCHIVED']);
export type ProductStatus = z.infer<typeof ProductStatusSchema>;

export const ProductCurrencySchema = z.enum(['INR', 'USD', 'EUR']);
export type ProductCurrency = z.infer<typeof ProductCurrencySchema>;

export const ProductUnitSchema = z.enum(['kg', 'tons', 'liters', 'drums', 'units', 'boxes']);
export type ProductUnit = z.infer<typeof ProductUnitSchema>;

export const ProductSpecSchema = z.object({
  key: z.string().trim().min(1, 'Spec name is required').max(60),
  value: z.string().trim().min(1, 'Spec value is required').max(120),
});
export type ProductSpec = z.infer<typeof ProductSpecSchema>;

export const SupplierProductSchema = z.object({
  id: z.string(),
  title: z.string(),
  sku: z.string(),
  category: BusinessCategorySchema,
  description: z.string(),
  moq: z.number().int().positive(),
  unit: ProductUnitSchema,
  minUnitPrice: z.number().nonnegative(),
  maxUnitPrice: z.number().nonnegative(),
  currency: ProductCurrencySchema,
  leadTimeDays: z.number().int().positive(),
  originCountry: z.string(),
  hsCode: z.string().nullable(),
  specs: z.array(ProductSpecSchema),
  status: ProductStatusSchema,
  createdAt: z.string(),
  updatedAt: z.string(),
});
export type SupplierProduct = z.infer<typeof SupplierProductSchema>;

export const UpsertProductRequestSchema = z
  .object({
    title: z.string().trim().min(3, 'Product title must be at least 3 characters').max(140),
    sku: z.string().trim().min(2, 'SKU is required').max(48),
    category: BusinessCategorySchema,
    description: z.string().trim().min(10, 'Add at least 10 characters of description').max(2000),
    moq: z.coerce.number().int().min(1, 'MOQ must be at least 1'),
    unit: ProductUnitSchema,
    minUnitPrice: z.coerce.number().min(0, 'Price cannot be negative'),
    maxUnitPrice: z.coerce.number().min(0, 'Price cannot be negative'),
    currency: ProductCurrencySchema,
    leadTimeDays: z.coerce.number().int().min(1, 'Lead time must be at least 1 day').max(365),
    originCountry: z.string().trim().min(2, 'Origin country is required').max(80),
    hsCode: z
      .string()
      .trim()
      .max(20)
      .nullable()
      .optional()
      .transform((val) => (val && val.length > 0 ? val : null)),
    specs: z.array(ProductSpecSchema).max(12).default([]),
    status: ProductStatusSchema.default('DRAFT'),
  })
  .refine((data) => data.maxUnitPrice >= data.minUnitPrice, {
    path: ['maxUnitPrice'],
    message: 'Max price must be greater than or equal to min price',
  });
export type UpsertProductPayload = z.infer<typeof UpsertProductRequestSchema>;

export const UpdateProductStatusSchema = z.object({
  status: ProductStatusSchema,
});
