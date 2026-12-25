import type { FavoritesGateway } from '@/shared/api/httpFavoritesClient';
import type { CreateFavoritePayload, FavoriteLeadItem } from '@/shared/contracts/favorites';

const STORAGE_KEY = 'sofons_mock_favorites_v1';

function readStoredFavorites(): FavoriteLeadItem[] {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    return Array.isArray(parsed) ? (parsed as FavoriteLeadItem[]) : [];
  } catch {
    return [];
  }
}

function writeStoredFavorites(items: FavoriteLeadItem[]): void {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(items));
  } catch {
    // Ignore quota issues
  }
}

export const mockFavoritesClient: FavoritesGateway = {
  async listFavorites(): Promise<FavoriteLeadItem[]> {
    return readStoredFavorites();
  },

  async addFavorite(payload: CreateFavoritePayload): Promise<FavoriteLeadItem> {
    const items = readStoredFavorites();
    const existing = items.find(
      (f) => f.sourceType === payload.sourceType && f.itemId === payload.itemId,
    );
    if (existing) {
      return existing;
    }

    const created: FavoriteLeadItem = {
      id: `fav_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      sourceType: payload.sourceType,
      itemId: payload.itemId,
      itemKind: payload.itemKind,
      title: payload.title,
      category: payload.category,
      casNumber: payload.casNumber ?? '',
      gradeOrFiling: payload.gradeOrFiling ?? '',
      quantityLabel: payload.quantityLabel ?? '',
      location: payload.location ?? '',
      incoterms: payload.incoterms ?? '',
      timeline: payload.timeline ?? '',
      verified: payload.verified,
      summary: payload.summary ?? '',
      highlights: payload.highlights ?? [],
      partnerUserId: payload.partnerUserId,
      partnerCompanyId: payload.partnerCompanyId,
      partnerCompany: payload.partnerCompany,
      partnerContact: payload.partnerContact,
      matchScore: payload.matchScore ?? null,
      alreadyConnected: false,
      createdAt: new Date().toISOString(),
    };

    writeStoredFavorites([created, ...items]);
    return created;
  },

  async removeFavorite(idOrItemId: string): Promise<void> {
    const items = readStoredFavorites();
    writeStoredFavorites(items.filter((f) => f.id !== idOrItemId && f.itemId !== idOrItemId));
  },
};
