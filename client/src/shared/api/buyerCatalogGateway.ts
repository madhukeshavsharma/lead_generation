import { clientEnv } from '@/shared/config/env';
import {
  httpBuyerCatalogClient,
  type BuyerCatalogGateway,
} from '@/shared/api/httpBuyerCatalogClient';
import { mockBuyerCatalogClient } from '@/shared/api/mocks/mockBuyerCatalogClient';

export const buyerCatalogGateway: BuyerCatalogGateway = clientEnv.useMockApi
  ? mockBuyerCatalogClient
  : httpBuyerCatalogClient;
