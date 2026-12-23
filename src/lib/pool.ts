import { Pool } from 'pg';
import { getDatabase } from '@netlify/database';

let pool: Pool | undefined;

// DATABASE_URL points at a self-managed PostgreSQL. Without it, use Netlify Database.
export const selfManaged = () => Boolean(process.env.DATABASE_URL);
export const databaseConfigured = () => selfManaged() || Boolean(process.env.NETLIFY_DB_URL);

export function getPool(): Pool {
    if (!pool) {
        pool = selfManaged()
            ? new Pool({
                  connectionString: process.env.DATABASE_URL,
                  connectionTimeoutMillis: 5000,
              })
            : (getDatabase().pool as Pool);
        // Without a listener, a dropped idle connection would crash the server process.
        pool.on('error', (error) => console.error('Idle database connection failed:', error));
    }
    return pool;
}
