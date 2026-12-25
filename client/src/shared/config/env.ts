import { APP_CONFIG } from '@/shared/contracts/common';

const rawMockFlag = import.meta.env.VITE_USE_MOCK_API;
const defaultApiBaseUrl = import.meta.env.PROD
  ? 'https://api.sofons.com/api/v1'
  : 'http://localhost:4000/api/v1';

export const clientEnv = {
  appName: import.meta.env.VITE_APP_NAME || APP_CONFIG.NAME,
  apiBaseUrl: (import.meta.env.VITE_API_BASE_URL || defaultApiBaseUrl).replace(/\/+$/, ''),
  useMockApi:
    rawMockFlag === 'true'
      ? true
      : rawMockFlag === 'false'
        ? false
        : import.meta.env.DEV,
} as const;
