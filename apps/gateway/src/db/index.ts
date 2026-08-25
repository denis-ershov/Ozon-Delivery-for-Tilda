/**
 * Инициализация Drizzle ORM клиента.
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
  connectionTimeoutMillis: 2000,
});

export const db = drizzle(pool, { schema });
export { schema };
