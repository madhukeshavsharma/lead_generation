import { httpFavoritesClient, type FavoritesGateway } from '@/shared/api/httpFavoritesClient';
import { mockFavoritesClient } from '@/shared/api/mocks/mockFavoritesClient';
import { clientEnv } from '@/shared/config/env';

export const favoritesGateway: FavoritesGateway = clientEnv.useMockApi
  ? mockFavoritesClient
  : httpFavoritesClient;

export function normalizeFavoriteCategory(category: string): 'Chemical' | 'APIs' | 'Pharma' {
  if (category === 'APIs' || category === 'Pharma') {
    return category;
  }
  return 'Chemical';
}
