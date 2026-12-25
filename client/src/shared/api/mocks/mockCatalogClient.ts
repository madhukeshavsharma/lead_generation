import type { CatalogGateway } from '@/shared/api/httpCatalogClient';
import { ApiRequestError } from '@/shared/api/httpClient';
import { consumeMockQuota } from '@/shared/api/mocks/mockAuthClient';
import type {
  ProductStatus,
  SupplierProduct,
  UpsertProductPayload,
} from '@/shared/contracts/catalog';

const STORAGE_KEY = 'sofons_mock_catalog_v3';

function createSeedProducts(): SupplierProduct[] {
  const now = new Date().toISOString();
  return [
    {
      id: 'prd_seed_01',
      title: 'Metformin Hydrochloride API (USP / EP Grade)',
      sku: 'API-MET-500',
      category: 'APIs',
      description:
        'WHO-GMP and CEP-certified Metformin HCl white crystalline powder with full COA, nitrosamine assessment, and 25 kg HDPE fiber drums.',
      moq: 500,
      unit: 'kg',
      minUnitPrice: 6.8,
      maxUnitPrice: 8.4,
      currency: 'USD',
      leadTimeDays: 14,
      originCountry: 'India',
      hsCode: '2925.29',
      specs: [
        { key: 'CAS Number', value: '1115-70-4' },
        { key: 'Pharmacopeia Grade', value: 'USP / EP / IP' },
        { key: 'Assay Purity', value: '99.5% – 100.5%' },
      ],
      status: 'PUBLISHED',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'prd_seed_02',
      title: 'HPLC-Grade Acetonitrile (99.9% Ultra-Low UV)',
      sku: 'SOL-ACN-999',
      category: 'Chemical',
      description:
        'Ultra-pure gradient HPLC solvent engineered for analytical QC labs and API synthesis, supplied in 200 L UN-approved epoxy-lined drums.',
      moq: 2000,
      unit: 'liters',
      minUnitPrice: 215,
      maxUnitPrice: 265,
      currency: 'INR',
      leadTimeDays: 7,
      originCountry: 'India',
      hsCode: '2926.90',
      specs: [
        { key: 'CAS Number', value: '75-05-8' },
        { key: 'Water Content (KF)', value: '< 0.02%' },
      ],
      status: 'PUBLISHED',
      createdAt: now,
      updatedAt: now,
    },
    {
      id: 'prd_seed_03',
      title: 'Sitagliptin Phosphate Intermediate (Ketone KSM)',
      sku: 'INT-SIT-486',
      category: 'Pharma',
      description:
        'High-purity chiral key starting material manufactured in ISO 9001 & DMF-ready multi-purpose reactors with impurity profile under 0.1%.',
      moq: 100,
      unit: 'kg',
      minUnitPrice: 145,
      maxUnitPrice: 175,
      currency: 'USD',
      leadTimeDays: 21,
      originCountry: 'India',
      hsCode: '2933.99',
      specs: [
        { key: 'CAS Number', value: '486460-32-6' },
        { key: 'Chiral Purity', value: '>= 99.6% ee' },
      ],
      status: 'DRAFT',
      createdAt: now,
      updatedAt: now,
    },
  ];
}

function readProducts(): SupplierProduct[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const seeded = createSeedProducts();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(seeded));
      return seeded;
    }
    return JSON.parse(raw) as SupplierProduct[];
  } catch {
    return createSeedProducts();
  }
}

function writeProducts(products: SupplierProduct[]): void {
  window.localStorage.setItem(STORAGE_KEY, JSON.stringify(products));
}

function delay(ms = 220): Promise<void> {
  return new Promise((resolve) => window.setTimeout(resolve, ms));
}

export const mockCatalogClient: CatalogGateway = {
  async listProducts(): Promise<SupplierProduct[]> {
    await delay(160);
    return readProducts();
  },

  async createProduct(payload: UpsertProductPayload): Promise<SupplierProduct> {
    await delay();
    const products = readProducts();
    if (products.some((p) => p.sku.toLowerCase() === payload.sku.toLowerCase())) {
      throw new ApiRequestError({
        type: 'https://api.sofons.tech/errors/CONFLICT',
        title: 'CONFLICT',
        status: 409,
        detail: `A product with SKU "${payload.sku}" already exists in your catalog.`,
        code: 'CONFLICT',
      });
    }

    consumeMockQuota('SUPPLIER_LEAD');

    const now = new Date().toISOString();
    const created: SupplierProduct = {
      ...payload,
      id: `prd_${Date.now().toString(36)}`,
      createdAt: now,
      updatedAt: now,
    };
    writeProducts([created, ...products]);
    return created;
  },

  async updateProduct(id: string, payload: UpsertProductPayload): Promise<SupplierProduct> {
    await delay();
    const products = readProducts();
    const idx = products.findIndex((p) => p.id === id);
    if (idx === -1) {
      throw new ApiRequestError({
        type: 'https://api.sofons.tech/errors/NOT_FOUND',
        title: 'NOT_FOUND',
        status: 404,
        detail: 'Product not found.',
        code: 'NOT_FOUND',
      });
    }

    const existing = products[idx]!;
    const updated: SupplierProduct = {
      ...existing,
      ...payload,
      id: existing.id,
      createdAt: existing.createdAt,
      updatedAt: new Date().toISOString(),
    };
    products[idx] = updated;
    writeProducts(products);
    return updated;
  },

  async updateProductStatus(id: string, status: ProductStatus): Promise<SupplierProduct> {
    await delay(150);
    const products = readProducts();
    const idx = products.findIndex((p) => p.id === id);
    if (idx === -1) {
      throw new ApiRequestError({
        type: 'https://api.sofons.tech/errors/NOT_FOUND',
        title: 'NOT_FOUND',
        status: 404,
        detail: 'Product not found.',
        code: 'NOT_FOUND',
      });
    }
    const updated: SupplierProduct = {
      ...products[idx]!,
      status,
      updatedAt: new Date().toISOString(),
    };
    products[idx] = updated;
    writeProducts(products);
    return updated;
  },

  async deleteProduct(id: string): Promise<void> {
    await delay(150);
    const products = readProducts().filter((p) => p.id !== id);
    writeProducts(products);
  },
};
