import { httpSupportClient, type SupportGateway } from '@/shared/api/httpSupportClient';
import { mockSupportClient } from '@/shared/api/mocks/mockSupportClient';
import { clientEnv } from '@/shared/config/env';

export const supportGateway: SupportGateway = clientEnv.useMockApi
  ? mockSupportClient
  : httpSupportClient;
