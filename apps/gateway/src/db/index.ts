/**
 * Инициализация Drizzle ORM клиента с безопасной обработкой ошибок пула.
 */

import { drizzle } from 'drizzle-orm/node-postgres';
import pg from 'pg';
import * as schema from './schema.js';

const connectionString =
  process.env.DATABASE_URL || 'postgresql://ozon_tilda:ozon_tilda@localhost:5432/ozon_tilda';

export const pool = new pg.Pool({
  connectionString,
  max: 20,
  idleTimeoutMillis: 30000,
  connectionTimeoutMillis: 5000,
});

pool.on('error', (err) => {
  console.warn('⚠️ [PostgreSQL Pool Warning]:', err.message);
});

export const db = drizzle(pool, { schema });
export { schema };
