import { ERROR_CODES } from '../contracts/common.js';
import type { FastifyRequest } from 'fastify';
import { AppError } from './errors.js';

interface Bucket {
  timestamps: number[];
}

const stores = new Map<string, Map<string, Bucket>>();

export function createRateLimiter(options: {
  namespace: string;
  maxRequests: number;
  windowMs: number;
}) {
  const store = new Map<string, Bucket>();
  stores.set(options.namespace, store);

  return async function rateLimitPreHandler(request: FastifyRequest): Promise<void> {
    const key = request.ip || 'unknown';
    const now = Date.now();
    const cutoff = now - options.windowMs;
    const bucket = store.get(key) ?? { timestamps: [] };
    bucket.timestamps = bucket.timestamps.filter((ts) => ts > cutoff);

    if (bucket.timestamps.length >= options.maxRequests) {
      throw new AppError(
        429,
        ERROR_CODES.RATE_LIMITED,
        'Too many requests. Please wait a moment and try again.',
      );
    }

    bucket.timestamps.push(now);
    store.set(key, bucket);
  };
}

export function resetRateLimiters(): void {
  for (const store of stores.values()) {
    store.clear();
  }
}
