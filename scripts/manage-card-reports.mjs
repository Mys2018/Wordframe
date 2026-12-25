#!/usr/bin/env node
import pg from 'pg';

const args = process.argv.slice(2);
const cmd = args[0] || 'list';
const databaseUrl = process.env.DATABASE_URL;

if (!databaseUrl) {
  console.error('DATABASE_URL is required.');
  process.exit(1);
}

const pool = new pg.Pool({ connectionString: databaseUrl });

try {
  if (cmd === 'list') {
    const status = args[1] || 'open';
    const result = status === 'all'
      ? await pool.query('SELECT id, status, kind, reason, sentence, answer, translation, comment, created_at FROM card_reports ORDER BY created_at DESC LIMIT 200')
      : await pool.query('SELECT id, status, kind, reason, sentence, answer, translation, comment, created_at FROM card_reports WHERE status = $1 ORDER BY created_at DESC LIMIT 200', [status]);
    if (!result.rows.length) {
      console.log(`No card reports with status="${status}".`);
    } else {
      console.log(JSON.stringify(result.rows, null, 2));
    }
  } else if (cmd === 'resolve' || cmd === 'dismiss') {
    const ids = args.slice(1).map(Number).filter(n => Number.isInteger(n) && n > 0);
    if (!ids.length) {
      console.error(`Usage: node scripts/manage-card-reports.mjs ${cmd} <id> [id2 ...]`);
      process.exit(1);
    }
    const nextStatus = cmd === 'resolve' ? 'resolved' : 'dismissed';
    const result = await pool.query(
      'UPDATE card_reports SET status = $1 WHERE id = ANY($2::int[]) RETURNING id, status',
      [nextStatus, ids]
    );
    console.log(`Updated ${result.rows.length} report(s) to "${nextStatus}".`);
  } else {
    console.error('Usage: node scripts/manage-card-reports.mjs [list [open|resolved|dismissed|all] | resolve <id...> | dismiss <id...>]');
    process.exit(1);
  }
} finally {
  await pool.end();
}
