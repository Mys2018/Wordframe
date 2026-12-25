import { createGatewayApp } from './app';

function main(): void {
  const port = Number(process.env.PORT || 4000);
  const authServiceUrl = process.env.AUTH_SERVICE_URL || 'http://localhost:4001';
  const contentServiceUrl = process.env.CONTENT_SERVICE_URL || 'http://localhost:4002';
  const aiServiceUrl = process.env.AI_SERVICE_URL || 'http://localhost:4003';
  const internalToken = process.env.INTERNAL_SERVICE_TOKEN || '';
  const accounts = process.env.WORDFRAME_ACCOUNTS === '1';
  const localSettings = process.env.WORDFRAME_LOCAL_SETTINGS === '1';
  const plusvibeApiKey = process.env.PLUSVIBE_API_KEY;
  const wordframeToken = process.env.WORDFRAME_TOKEN;
  const wordframePassword = process.env.WORDFRAME_PASSWORD;

  if (accounts && !internalToken) {
    throw new Error('INTERNAL_SERVICE_TOKEN is required when WORDFRAME_ACCOUNTS=1.');
  }
  if (process.env.NODE_ENV === 'production' && internalToken === 'dev-internal-token') {
    throw new Error('INTERNAL_SERVICE_TOKEN must not use the dev default in production.');
  }

  const { app } = createGatewayApp({
    authServiceUrl,
    contentServiceUrl,
    aiServiceUrl,
    internalToken,
    accounts,
    localSettings,
    plusvibeApiKey,
    wordframeToken,
    wordframePassword
  });

  const server = app.listen(port, () => {
    console.log(`api-gateway listening on :${port}`);
  });

  const shutdown = () => {
    server.close(() => process.exit(0));
  };

  process.on('SIGTERM', shutdown);
  process.on('SIGINT', shutdown);
}

main();
