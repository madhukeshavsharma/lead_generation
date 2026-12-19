import { ERROR_CODES } from '../contracts/common.js';
import { drizzle } from 'drizzle-orm/node-postgres';
import { Pool } from 'pg';
import { env } from '../config/env.js';
import { AppError } from '../shared/errors.js';
import * as schema from './schema.js';

let pool: Pool | null = null;

export function getPool(): Pool | null {
  if (!env.DATABASE_URL) {
    return null;
  }
  if (!pool) {
    pool = new Pool({
      connectionString: env.DATABASE_URL,
      max: 10,
      idleTimeoutMillis: 30_000,
      connectionTimeoutMillis: 3_000,
    });
  }
  return pool;
}

export function getDb() {
  const activePool = getPool();
  if (!activePool) {
    return null;
  }
  return drizzle(activePool, { schema });
}

export function requireDb() {
  const db = getDb();
  if (!db) {
    throw new AppError(
      503,
      ERROR_CODES.SERVICE_UNAVAILABLE,
      'Database connection is not configured.',
    );
  }
  return db;
}

export async function checkDatabaseHealth(): Promise<'up' | 'down' | 'unconfigured'> {
  const activePool = getPool();
  if (!activePool) {
    return 'unconfigured';
  }
  try {
    await activePool.query('SELECT 1');
    return 'up';
  } catch {
    return 'down';
  }
}

export async function closeDatabase(): Promise<void> {
  if (pool) {
    await pool.end();
    pool = null;
  }
}
