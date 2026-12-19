import { requestJson } from '@/shared/api/httpClient';
import type { ActivityFeedEvent, LeadsQuery, TradeLeadItem } from '@/shared/contracts/leads';

export interface LeadsGateway {
  listLeads(query?: LeadsQuery, authenticated?: boolean): Promise<TradeLeadItem[]>;
  listActivityFeed(): Promise<ActivityFeedEvent[]>;
}

export const httpLeadsClient: LeadsGateway = {
  async listLeads(query: LeadsQuery = {}, authenticated = false): Promise<TradeLeadItem[]> {
    const params = new URLSearchParams();
    params.set('kind', query.kind ?? 'ALL');
    params.set('category', query.category ?? 'ALL');
    if (query.q !== undefined) {
      params.set('q', query.q);
    }
    const res = await requestJson<{ data: TradeLeadItem[] }>(`/leads?${params.toString()}`, {
      method: 'GET',
      auth: authenticated,
    });
    return res.data;
  },

  async listActivityFeed(): Promise<ActivityFeedEvent[]> {
    const res = await requestJson<{ data: ActivityFeedEvent[] }>('/activity-feed', {
      method: 'GET',
      auth: false,
    });
    return res.data;
  },
};
