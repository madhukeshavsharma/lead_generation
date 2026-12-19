import { httpInquiriesClient, type InquiriesGateway } from '@/shared/api/httpInquiriesClient';
import { mockInquiriesClient } from '@/shared/api/mocks/mockInquiriesClient';
import { clientEnv } from '@/shared/config/env';

export const inquiriesGateway: InquiriesGateway = clientEnv.useMockApi
  ? mockInquiriesClient
  : httpInquiriesClient;
