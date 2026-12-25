import { createAuthApp } from './app';

async function main(): Promise<void> {
  const port = Number(process.env.PORT || 4001);
  const connectionString = process.env.DATABASE_URL;
  const encryptionKey = process.env.WORDFRAME_ENCRYPTION_KEY;
  const secureCookie = process.env.WORDFRAME_SECURE_COOKIE === '1';
  const trustProxy = process.env.WORDFRAME_TRUST_PROXY === '1';
  const internalToken = process.env.INTERNAL_SERVICE_TOKEN || '';

  if (!/^[a-f0-9]{64}$/i.test(encryptionKey ?? '')) {
    throw new Error('WORDFRAME_ENCRYPTION_KEY must be 64 hex characters.');
  }
  if (!internalToken) {
    throw new Error('INTERNAL_SERVICE_TOKEN is required.');
  }
  if (process.env.NODE_ENV === 'production' && internalToken === 'dev-internal-token') {
    throw new Error('INTERNAL_SERVICE_TOKEN must not use the dev default in production.');
  }

  const { app, init, pruneExpiredSessions, close } = createAuthApp({
    connectionString,
    secureCookie,
    encryptionKey,
    trustProxy,
    internalToken
  });

  await init();

  const cleanupTimer = setInterval(() => {
    void pruneExpiredSessions().catch(err => console.error('[auth-service] session cleanup error:', err));
  }, 6 * 60 * 60 * 1000);
  cleanupTimer.unref();

  const server = app.listen(port, () => {
    console.log(`auth-service listening on :${port}`);
  });

  const shutdown = () => {
    server.close(async () => {
      await close();
      process.exit(0);
    });
  };

  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

main().catch(err => {
  console.error(err);
  process.exit(1);
});
