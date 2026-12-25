import { httpAdminClient, type AdminGateway } from '@/shared/api/httpAdminClient';
import { mockAdminClient } from '@/shared/api/mocks/mockAdminClient';
import { adminEnv } from '@/shared/config/env';

export const adminGateway: AdminGateway = adminEnv.useMockApi ? mockAdminClient : httpAdminClient;
