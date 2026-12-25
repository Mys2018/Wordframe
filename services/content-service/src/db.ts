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
      status TEXT NOT NULL DEFAULT 'open',
      created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
    );
    ALTER TABLE card_reports ADD COLUMN IF NOT EXISTS status TEXT NOT NULL DEFAULT 'open';
    CREATE INDEX IF NOT EXISTS card_reports_status_idx ON card_reports (status, created_at DESC);
  `);
}
