import type { HealthResponse } from '@/shared/contracts/common';
import { clientEnv } from '@/shared/config/env';

export interface ReadinessResponse {
  status: 'ready' | 'degraded';
  checks: {
    database: 'up' | 'down' | 'unconfigured';
  };
  timestamp: string;
}

export async function fetchApiHealth(signal?: AbortSignal): Promise<HealthResponse> {
  const response = await fetch(`${clientEnv.apiBaseUrl}/health`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal,
  });

  if (!response.ok) {
    throw new Error(`Health check failed with status ${response.status}`);
  }

  return (await response.json()) as HealthResponse;
}

export async function fetchApiReadiness(signal?: AbortSignal): Promise<ReadinessResponse> {
  const response = await fetch(`${clientEnv.apiBaseUrl}/ready`, {
    method: 'GET',
    headers: { Accept: 'application/json' },
    signal,
  });

  if (!response.ok) {
    throw new Error(`Readiness check failed with status ${response.status}`);
  }

  return (await response.json()) as ReadinessResponse;
}
