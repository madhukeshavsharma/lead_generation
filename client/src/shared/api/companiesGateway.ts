import { httpCompaniesClient, type CompaniesGateway } from '@/shared/api/httpCompaniesClient';
import { mockCompaniesClient } from '@/shared/api/mocks/mockCompaniesClient';
import { clientEnv } from '@/shared/config/env';

export const companiesGateway: CompaniesGateway = clientEnv.useMockApi
  ? mockCompaniesClient
  : httpCompaniesClient;
