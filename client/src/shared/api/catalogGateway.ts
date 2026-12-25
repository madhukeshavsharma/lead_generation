import { clientEnv } from '@/shared/config/env';
import { httpCatalogClient, type CatalogGateway } from '@/shared/api/httpCatalogClient';
import { mockCatalogClient } from '@/shared/api/mocks/mockCatalogClient';

export const catalogGateway: CatalogGateway = clientEnv.useMockApi
  ? mockCatalogClient
  : httpCatalogClient;
