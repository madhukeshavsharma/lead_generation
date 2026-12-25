import { requestJson } from '@/shared/api/httpClient';
import type {
  SubscriptionPlanSpec,
  SubscriptionSummary,
  UpgradeSubscriptionPayload,
} from '@/shared/contracts/subscription';

export interface SubscriptionGateway {
  getSubscription(): Promise<{ summary: SubscriptionSummary; plans: SubscriptionPlanSpec[] }>;
  upgradePlan(payload: UpgradeSubscriptionPayload): Promise<SubscriptionSummary>;
}

export const httpSubscriptionClient: SubscriptionGateway = {
  async getSubscription(): Promise<{ summary: SubscriptionSummary; plans: SubscriptionPlanSpec[] }> {
    const res = await requestJson<{ data: SubscriptionSummary; plans: SubscriptionPlanSpec[] }>(
      '/subscription',
      {
        method: 'GET',
        auth: true,
      },
    );
    return { summary: res.data, plans: res.plans };
  },

  async upgradePlan(payload: UpgradeSubscriptionPayload): Promise<SubscriptionSummary> {
    const res = await requestJson<{ data: SubscriptionSummary }>('/subscription/upgrade', {
      method: 'POST',
      body: payload,
      auth: true,
    });
    return res.data;
  },
};
