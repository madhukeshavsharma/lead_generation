import { clientEnv } from '@/shared/config/env';
import type { ProblemDetails, QuotaType } from '@/shared/contracts/common';

export class ApiRequestError extends Error {
  public readonly status: number;
  public readonly code: string;
  public readonly quotaType?: QuotaType;
  public readonly fieldErrors: Array<{ field: string; message: string }>;

  constructor(problem: ProblemDetails) {
    super(problem.detail || problem.title);
    this.name = 'ApiRequestError';
    this.status = problem.status;
    this.code = problem.code;
    this.quotaType = problem.quotaType;
    this.fieldErrors = problem.errors ?? [];
  }
}

let inMemoryAccessToken: string | null = null;
let refreshHandler: (() => Promise<string | null>) | null = null;
let inflightRefresh: Promise<string | null> | null = null;

export function setAccessToken(token: string | null): void {
  inMemoryAccessToken = token;
}

export function getAccessToken(): string | null {
  return inMemoryAccessToken;
}

export function registerRefreshHandler(handler: (() => Promise<string | null>) | null): void {
  refreshHandler = handler;
}

async function runSingleFlightRefresh(): Promise<string | null> {
  if (!refreshHandler) {
    return null;
  }
  if (!inflightRefresh) {
    inflightRefresh = refreshHandler().finally(() => {
      inflightRefresh = null;
    });
  }
  return inflightRefresh;
}

interface RequestOptions {
  method?: 'GET' | 'POST' | 'PATCH' | 'PUT' | 'DELETE';
  body?: unknown;
  auth?: boolean;
  retryOnUnauthorized?: boolean;
  signal?: AbortSignal;
}

export async function requestJson<T>(
  path: string,
  options: RequestOptions = {},
): Promise<T> {
  const {
    method = 'GET',
    body,
    auth = false,
    retryOnUnauthorized = true,
    signal,
  } = options;

  const headers: Record<string, string> = {
    Accept: 'application/json',
  };

  if (body !== undefined) {
    headers['Content-Type'] = 'application/json';
  }

  if (auth && inMemoryAccessToken) {
    headers.Authorization = `Bearer ${inMemoryAccessToken}`;
  }

  const response = await fetch(`${clientEnv.apiBaseUrl}${path}`, {
    method,
    headers,
    credentials: 'include',
    body: body !== undefined ? JSON.stringify(body) : undefined,
    signal,
  });

  if (response.status === 401 && auth && retryOnUnauthorized) {
    const newToken = await runSingleFlightRefresh();
    if (newToken) {
      return requestJson<T>(path, {
        ...options,
        retryOnUnauthorized: false,
      });
    }
  }

  if (!response.ok) {
    let problem: ProblemDetails = {
      type: 'about:blank',
      title: 'Request Failed',
      status: response.status,
      detail: `HTTP ${response.status}`,
      code: 'REQUEST_FAILED',
    };

    try {
      const parsed = (await response.json()) as Partial<ProblemDetails>;
      if (parsed && typeof parsed.detail === 'string') {
        problem = {
          type: parsed.type ?? problem.type,
          title: parsed.title ?? problem.title,
          status: parsed.status ?? response.status,
          detail: parsed.detail,
          code: parsed.code ?? problem.code,
          quotaType: parsed.quotaType,
          requestId: parsed.requestId,
          errors: parsed.errors,
        };
      }
    } catch {
      // Non-JSON error body fallback
    }

    throw new ApiRequestError(problem);
  }

  if (response.status === 204) {
    return undefined as T;
  }

  return (await response.json()) as T;
}
