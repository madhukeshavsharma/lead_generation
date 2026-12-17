import { clientEnv } from '@/shared/config/env';
import { httpContactClient, type ContactGateway } from '@/shared/api/httpContactClient';
import { mockContactClient } from '@/shared/api/mocks/mockContactClient';

export const contactGateway: ContactGateway = clientEnv.useMockApi
  ? mockContactClient
  : httpContactClient;
