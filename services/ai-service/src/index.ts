import { createAiApp } from './app';
import { HttpAuthClient } from './auth-client';
import { HttpContentProvider } from './content-client';
import { DEFAULT_MODEL } from './models';

const port = Number(process.env.PORT || 4003);
const accounts = process.env.WORDFRAME_ACCOUNTS === '1';
const localSettings = !accounts && process.env.WORDFRAME_LOCAL_SETTINGS === '1';
const internalToken = process.env.INTERNAL_SERVICE_TOKEN || '';
if (!internalToken) {
  throw new Error('INTERNAL_SERVICE_TOKEN is required.');
}
if (process.env.NODE_ENV === 'production' && internalToken === 'dev-internal-token') {
  throw new Error('INTERNAL_SERVICE_TOKEN must not use the dev default in production.');
}
const contentServiceUrl = process.env.CONTENT_SERVICE_URL || 'http://localhost:4002';
const authServiceUrl = process.env.AUTH_SERVICE_URL || 'http://localhost:4001';
const model = process.env.PLUSVIBE_MODEL || DEFAULT_MODEL;
const apiKey = process.env.PLUSVIBE_API_KEY;

const contentProvider = new HttpContentProvider({
  baseUrl: contentServiceUrl,
  internalToken
});

const authClient = accounts
  ? new HttpAuthClient({
      baseUrl: authServiceUrl,
      internalToken
    })
  : undefined;

const app = createAiApp({
  apiKey,
  model,
  accounts,
  localSettings,
  contentProvider,
  authClient
});

const server = app.listen(port, '0.0.0.0', () => {
  console.log(`ai-service listening on 0.0.0.0:${port}`);
});

const shutdown = () => {
  server.close(() => {
    process.exit(0);
  });
};

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
