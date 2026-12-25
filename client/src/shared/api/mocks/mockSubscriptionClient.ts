import type { SubscriptionGateway } from '@/shared/api/httpSubscriptionClient';
import {
  getMockActiveSubscription,
  upgradeMockSubscription,
} from '@/shared/api/mocks/mockAuthClient';
import {
  SUBSCRIPTION_PLANS,
  type SubscriptionPlanSpec,
  type SubscriptionSummary,
  type UpgradeSubscriptionPayload,
} from '@/shared/contracts/subscription';

export const mockSubscriptionClient: SubscriptionGateway = {
  async getSubscription(): Promise<{ summary: SubscriptionSummary; plans: SubscriptionPlanSpec[] }> {
    return {
      summary: getMockActiveSubscription(),
      plans: SUBSCRIPTION_PLANS,
    };
  },

  async upgradePlan(payload: UpgradeSubscriptionPayload): Promise<SubscriptionSummary> {
    return upgradeMockSubscription(payload.tier);
  },
};
