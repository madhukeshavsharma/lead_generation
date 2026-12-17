import { requestJson } from '@/shared/api/httpClient';
import type {
  ProductStatus,
  SupplierProduct,
  UpsertProductPayload,
} from '@/shared/contracts/catalog';

export interface CatalogGateway {
  listProducts(): Promise<SupplierProduct[]>;
  createProduct(payload: UpsertProductPayload): Promise<SupplierProduct>;
  updateProduct(id: string, payload: UpsertProductPayload): Promise<SupplierProduct>;
  updateProductStatus(id: string, status: ProductStatus): Promise<SupplierProduct>;
  deleteProduct(id: string): Promise<void>;
}

export const httpCatalogClient: CatalogGateway = {
  async listProducts(): Promise<SupplierProduct[]> {
    const res = await requestJson<{ data: SupplierProduct[] }>('/products', {
      method: 'GET',
      auth: true,
    });
    return res.data;
  },

  async createProduct(payload: UpsertProductPayload): Promise<SupplierProduct> {
    const res = await requestJson<{ product: SupplierProduct }>('/products', {
      method: 'POST',
      body: payload,
      auth: true,
    });
    return res.product;
  },

  async updateProduct(id: string, payload: UpsertProductPayload): Promise<SupplierProduct> {
    const res = await requestJson<{ product: SupplierProduct }>(`/products/${encodeURIComponent(id)}`, {
      method: 'PATCH',
      body: payload,
      auth: true,
    });
    return res.product;
  },

  async updateProductStatus(id: string, status: ProductStatus): Promise<SupplierProduct> {
    const res = await requestJson<{ product: SupplierProduct }>(
      `/products/${encodeURIComponent(id)}/status`,
      {
        method: 'PATCH',
        body: { status },
        auth: true,
      },
    );
    return res.product;
  },

  async deleteProduct(id: string): Promise<void> {
    await requestJson<void>(`/products/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      auth: true,
    });
  },
};
