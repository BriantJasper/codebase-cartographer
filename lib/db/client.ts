import { drizzle } from 'drizzle-orm/neon-http';
import { neon } from '@neondatabase/serverless';
import * as schema from './schema';

const url = process.env.DATABASE_URL;
if (!url && process.env.NODE_ENV !== 'test') {
  throw new Error('DATABASE_URL is required.');
}

const sql = neon(url ?? 'postgres://test');
export const db = drizzle(sql, { schema });
export { schema };
