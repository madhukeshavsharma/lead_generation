import { httpKycClient, type KycGateway } from '@/shared/api/httpKycClient';
import { mockKycClient } from '@/shared/api/mocks/mockKycClient';
import { clientEnv } from '@/shared/config/env';

export const kycGateway: KycGateway = clientEnv.useMockApi ? mockKycClient : httpKycClient;
