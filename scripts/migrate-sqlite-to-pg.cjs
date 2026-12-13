const { DatabaseSync } = require('node:sqlite');
const { Pool } = require('pg');
const { accountsPg } = require('../accounts-pg.cjs');

async function main() {
  const sqlitePath = process.argv[2] || process.env.WORDFRAME_SQLITE_PATH || '.env.wordframe.sqlite';
  const connectionString = process.env.DATABASE_URL;
  if (!connectionString) {
    throw new Error('DATABASE_URL is required');
  }

  const sqlite = new DatabaseSync(sqlitePath, { readOnly: true });
  const pool = new Pool({ connectionString });
  const store = accountsPg({ connectionString, encryptionKey: process.env.WORDFRAME_ENCRYPTION_KEY, pool });
  await store.init();

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const users = sqlite.prepare('SELECT id, name, salt, hash, progress FROM users').all();
    for (const u of users) {
      await client.query(
        'INSERT INTO users (id, name, salt, hash, progress) VALUES ($1, $2, $3, $4, $5) ON CONFLICT (id) DO NOTHING',
        [u.id, u.name, u.salt, u.hash, u.progress]
      );
    }
    await client.query(
      "SELECT setval(pg_get_serial_sequence('users', 'id'), COALESCE((SELECT MAX(id) FROM users), 1), true)"
    );

    const sessions = sqlite.prepare('SELECT token, user_id, expires FROM sessions').all();
    for (const s of sessions) {
      await client.query(
        'INSERT INTO sessions (token, user_id, expires) VALUES ($1, $2, $3) ON CONFLICT (token) DO NOTHING',
        [s.token, s.user_id, s.expires]
      );
    }

    const quotas = sqlite.prepare('SELECT user_id, started, used FROM ai_quota').all();
    for (const q of quotas) {
      await client.query(
        'INSERT INTO ai_quota (user_id, started, used) VALUES ($1, $2, $3) ON CONFLICT (user_id) DO NOTHING',
        [q.user_id, q.started, q.used]
      );
    }

    const creds = sqlite.prepare('SELECT user_id, source, iv, tag, ciphertext FROM ai_credentials').all();
    for (const c of creds) {
      await client.query(
        'INSERT INTO ai_credentials (user_id, source, iv, tag, ciphertext) VALUES ($1, $2, $3, $4, $5) ON CONFLICT (user_id) DO NOTHING',
        [c.user_id, c.source, c.iv, c.tag, c.ciphertext]
      );
    }

    const prefs = sqlite.prepare('SELECT user_id, model FROM ai_preferences').all();
    for (const p of prefs) {
      await client.query(
        'INSERT INTO ai_preferences (user_id, model) VALUES ($1, $2) ON CONFLICT (user_id) DO NOTHING',
        [p.user_id, p.model]
      );
    }

    await client.query('COMMIT');

    for (const table of ['users', 'sessions', 'ai_quota', 'ai_credentials', 'ai_preferences']) {
      const { rows } = await client.query(`SELECT COUNT(*)::int AS count FROM ${table}`);
      console.log(`${table}: ${rows[0].count}`);
    }
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
    sqlite.close();
    await pool.end();
  }
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
