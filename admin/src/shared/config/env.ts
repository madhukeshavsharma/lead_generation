const defaultApiBaseUrl = import.meta.env.PROD
  ? 'https://api.sofons.com/api/v1'
  : 'http://localhost:4000/api/v1';

export const adminEnv = {
  appName: import.meta.env.VITE_APP_NAME || 'Sofons Admin',
  apiBaseUrl: (import.meta.env.VITE_API_BASE_URL || defaultApiBaseUrl).replace(/\/+$/, ''),
  useMockApi: import.meta.env.VITE_USE_MOCK_API === 'true',
} as const;
