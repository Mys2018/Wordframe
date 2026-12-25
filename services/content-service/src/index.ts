import { createContentApp } from './app.js';
import { createPool, ensureSchema } from './db.js';
import { loadContentBundle } from './dataLoader.js';

const PORT = Number(process.env.PORT ?? 4002);

async function start(): Promise<void> {
  const internalToken = process.env.INTERNAL_SERVICE_TOKEN || '';
  if (!internalToken) {
    throw new Error('INTERNAL_SERVICE_TOKEN is required.');
  }
  if (process.env.NODE_ENV === 'production' && internalToken === 'dev-internal-token') {
    throw new Error('INTERNAL_SERVICE_TOKEN must not use the dev default in production.');
  }

  const pool = createPool();
  await ensureSchema(pool);

  const content = loadContentBundle();
  const app = createContentApp({ pool, content });

  const server = app.listen(PORT, () => {
    console.log(`[content-service] listening on port ${PORT}`);
  });

  const shutdown = async () => {
    server.close();
    await pool.end();
    process.exit(0);
  };

  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

start().catch(err => {
  console.error('[content-service] failed to start:', err);
  process.exit(1);
});
