import { requestJson } from '@/shared/api/httpClient';
import type { MatchStatus, TradeMatch } from '@/shared/contracts/matches';

export interface MatchesGateway {
  listMatches(): Promise<TradeMatch[]>;
  updateMatchStatus(id: string, status: MatchStatus): Promise<TradeMatch>;
}

export const httpMatchesClient: MatchesGateway = {
  async listMatches(): Promise<TradeMatch[]> {
    const res = await requestJson<{ data: TradeMatch[] }>('/matches', {
      method: 'GET',
      auth: true,
    });
    return res.data;
  },

  async updateMatchStatus(id: string, status: MatchStatus): Promise<TradeMatch> {
    const res = await requestJson<{ match: TradeMatch }>(
      `/matches/${encodeURIComponent(id)}/status`,
      {
        method: 'PATCH',
        body: { status },
        auth: true,
      },
    );
    return res.match;
  },
};
