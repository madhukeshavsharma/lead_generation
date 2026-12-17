import { APP_CONFIG } from '@/shared/contracts/common';

const rawMockFlag = import.meta.env.VITE_USE_MOCK_API;

export const clientEnv = {
  appName: import.meta.env.VITE_APP_NAME || APP_CONFIG.NAME,
  apiBaseUrl: import.meta.env.VITE_API_BASE_URL || APP_CONFIG.API_PREFIX,
  useMockApi:
    rawMockFlag === 'true'
      ? true
      : rawMockFlag === 'false'
        ? false
        : import.meta.env.DEV,
} as const;
