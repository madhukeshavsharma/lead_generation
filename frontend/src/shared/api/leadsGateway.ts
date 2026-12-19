import { httpLeadsClient, type LeadsGateway } from '@/shared/api/httpLeadsClient';
import { mockLeadsClient } from '@/shared/api/mocks/mockLeadsClient';
import { clientEnv } from '@/shared/config/env';

export const leadsGateway: LeadsGateway = clientEnv.useMockApi ? mockLeadsClient : httpLeadsClient;
