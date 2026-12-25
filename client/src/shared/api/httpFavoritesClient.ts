import { requestJson } from '@/shared/api/httpClient';
import type { CreateFavoritePayload, FavoriteLeadItem } from '@/shared/contracts/favorites';

export interface FavoritesGateway {
  listFavorites(): Promise<FavoriteLeadItem[]>;
  addFavorite(payload: CreateFavoritePayload): Promise<FavoriteLeadItem>;
  removeFavorite(idOrItemId: string): Promise<void>;
}

export const httpFavoritesClient: FavoritesGateway = {
  async listFavorites(): Promise<FavoriteLeadItem[]> {
    const res = await requestJson<{ data: FavoriteLeadItem[] }>('/favorites', {
      method: 'GET',
      auth: true,
    });
    return res.data;
  },

  async addFavorite(payload: CreateFavoritePayload): Promise<FavoriteLeadItem> {
    const res = await requestJson<{ data: FavoriteLeadItem }>('/favorites', {
      method: 'POST',
      body: payload,
      auth: true,
    });
    return res.data;
  },

  async removeFavorite(idOrItemId: string): Promise<void> {
    await requestJson<void>(`/favorites/${encodeURIComponent(idOrItemId)}`, {
      method: 'DELETE',
      auth: true,
    });
  },
};
