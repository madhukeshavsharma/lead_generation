import { httpSubscriptionClient, type SubscriptionGateway } from '@/shared/api/httpSubscriptionClient';
import { mockSubscriptionClient } from '@/shared/api/mocks/mockSubscriptionClient';
import { clientEnv } from '@/shared/config/env';

export const subscriptionGateway: SubscriptionGateway = clientEnv.useMockApi
  ? mockSubscriptionClient
  : httpSubscriptionClient;
