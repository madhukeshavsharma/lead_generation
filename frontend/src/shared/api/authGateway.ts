import { clientEnv } from '@/shared/config/env';
import type { AuthGateway } from '@/shared/api/authGateway.types';
import { httpAuthClient } from '@/shared/api/httpAuthClient';
import { mockAuthClient } from '@/shared/api/mocks/mockAuthClient';

export const isMockApiMode = clientEnv.useMockApi;
export const authGateway: AuthGateway = clientEnv.useMockApi ? mockAuthClient : httpAuthClient;
