import pg from 'pg';

export interface QueryablePool {
  query(text: string, params?: unknown[]): Promise<{ rows: unknown[] }>;
}

export function createPool(databaseUrl = process.env.DATABASE_URL): pg.Pool {
  return new pg.Pool({
    connectionString: databaseUrl
  });
}

export async function ensureSchema(pool: QueryablePool): Promise<void> {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS card_reports (
      id SERIAL PRIMARY KEY,
      kind TEXT NOT NULL,
      reason TEXT NOT NULL,
      sentence TEXT NOT NULL,
      answer TEXT NOT NULL,
      translation TEXT NOT NULL,
      comment TEXT NOT NULL DEFAULT '',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
  `);
}
