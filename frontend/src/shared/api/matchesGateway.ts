import { clientEnv } from '@/shared/config/env';
import { httpMatchesClient, type MatchesGateway } from '@/shared/api/httpMatchesClient';
import { mockMatchesClient } from '@/shared/api/mocks/mockMatchesClient';

export const matchesGateway: MatchesGateway = clientEnv.useMockApi
  ? mockMatchesClient
  : httpMatchesClient;
