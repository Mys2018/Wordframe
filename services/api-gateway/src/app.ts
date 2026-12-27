import express, { type NextFunction, type Request, type Response } from 'express';
import { createHash, randomUUID, timingSafeEqual } from 'node:crypto';

export interface GatewayAppOptions {
  authServiceUrl: string;
  contentServiceUrl: string;
  aiServiceUrl: string;
  internalToken?: string;
  accounts?: boolean;
  localSettings?: boolean;
  plusvibeApiKey?: string;
  wordframeToken?: string;
  wordframePassword?: string;
  proxyTimeoutMs?: number;
  now?: () => number;
}

interface FailureEntry {
  start: number;
  count: number;
  until: number;
}

const MAX_BODY_BYTES = 2_100_000;
const BASIC_AUTH_WINDOW_MS = 15 * 60 * 1000;
const BASIC_AUTH_MAX_FAILURES = 10;
const HEALTH_TIMEOUT_MS = 3000;

function safeEqual(a: string, b: string): boolean {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
}

function resolveClientIp(req: Request): string {
  const proxyIp = req.headers['x-wordframe-ip'];
  if (typeof proxyIp === 'string' && /^[a-f0-9:.]{3,45}$/i.test(proxyIp.trim())) {
    return proxyIp.trim();
  }
  return req.socket.remoteAddress ?? '';
}

function resolveRequestId(req: Request): string {
  const incoming = req.headers['x-request-id'];
  if (typeof incoming === 'string' && /^[a-z0-9._-]{8,64}$/i.test(incoming)) {
    return incoming;
  }
  return randomUUID();
}

function stripTrailingSlash(url: string): string {
  return url.replace(/\/+$/, '');
}

async function readRawBody(req: Request, maxBytes: number): Promise<Buffer> {
  const chunks: Buffer[] = [];
  let size = 0;
  for await (const chunk of req) {
    const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
    size += buf.length;
    if (size > maxBytes) {
      const err = new Error('Payload Too Large') as Error & { status?: number };
      err.status = 413;
      throw err;
    }
    chunks.push(buf);
  }
  return Buffer.concat(chunks);
}

async function checkServiceHealth(baseUrl: string): Promise<boolean> {
  try {
    const res = await fetch(`${stripTrailingSlash(baseUrl)}/healthz`, {
      signal: AbortSignal.timeout(HEALTH_TIMEOUT_MS)
    });
    if (!res.ok) return false;
    const data = (await res.json().catch(() => null)) as { ok?: boolean } | null;
    return data?.ok === true;
  } catch {
    return false;
  }
}

export function createGatewayApp(options: GatewayAppOptions) {
  const authUrl = stripTrailingSlash(options.authServiceUrl);
  const contentUrl = stripTrailingSlash(options.contentServiceUrl);
  const aiUrl = stripTrailingSlash(options.aiServiceUrl);
  const internalToken = options.internalToken ?? '';
  const accounts = options.accounts ?? false;
  const localSettings = accounts || (options.localSettings ?? false);
  const aiEnabled = !accounts && Boolean(options.plusvibeApiKey?.trim());
  const proxyTimeoutMs = options.proxyTimeoutMs ?? 150_000;
  const nowFn = options.now ?? (() => Date.now());

  if (options.wordframeToken && !/^[A-Za-z0-9_-]{32,128}$/.test(options.wordframeToken)) {
    throw new Error('Токен должен содержать от 32 до 128 символов A–Z, a–z, 0–9, _ или -.');
  }
  const credential = options.wordframeToken || options.wordframePassword || '';
  const expectedAuthHeader = credential
    ? 'Basic ' + Buffer.from('wordframe:' + credential).toString('base64')
    : '';
  const failures = new Map<string, FailureEntry>();

  const app = express();
  app.disable('x-powered-by');

  // Health endpoints bypass Basic Auth (like legacy server.cjs)
  app.get('/healthz/live', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).json({ ok: true, service: 'api-gateway' });
  });

  app.get('/healthz', async (_req, res) => {
    const [auth, content, ai] = await Promise.all([
      checkServiceHealth(authUrl),
      checkServiceHealth(contentUrl),
      checkServiceHealth(aiUrl)
    ]);
    const ok = auth && content && ai;
    res.setHeader('Cache-Control', 'no-store');
    res.status(ok ? 200 : 503).json({ ok, services: { auth, content, ai } });
  });

function sha256(value: string): string {
  return createHash('sha256').update(value).digest('hex');
}

  // Optional Basic Auth middleware
  if (expectedAuthHeader) {
    app.use((req: Request, res: Response, next: NextFunction) => {
      const now = nowFn();
      const address = resolveClientIp(req);
      const failure = failures.get(address);
      if (failure && failure.until > now) {
        res.setHeader('Cache-Control', 'no-store');
        res.status(429).json({ error: 'Слишком много попыток входа. Попробуй позже.' });
        return;
      }
      if (failure && now - failure.start > BASIC_AUTH_WINDOW_MS) {
        failures.delete(address);
      }
      const provided = typeof req.headers.authorization === 'string' ? req.headers.authorization : '';
      if (!safeEqual(provided, expectedAuthHeader)) {
        const entry = failures.get(address) ?? { start: now, count: 0, until: 0 };
        entry.count++;
        if (entry.count >= BASIC_AUTH_MAX_FAILURES) {
          entry.until = now + BASIC_AUTH_WINDOW_MS;
        }
        failures.set(address, entry);
        if (failures.size > 1000) {
          const oldest = failures.keys().next().value;
          if (oldest !== undefined) failures.delete(oldest);
        }
        res.setHeader('WWW-Authenticate', 'Basic realm="Wordframe", charset="UTF-8"');
        res.setHeader('Cache-Control', 'no-store');
        res.status(401).end();
        return;
      }
      failures.delete(address);
      next();
    });
  }

  app.get('/api/config', (_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.status(200).json({
      accounts,
      quota: accounts,
      localSettings,
      aiEnabled,
      aiBatch: true,
      aiCount: true,
      aiC1: true,
      aiGapBatch: true,
      customAi: true,
      cardReport: true,
      thinkingAi: true,
      thinkingDialogue: true,
      readingStory: true
    });
  });

  async function proxyRequest(
    req: Request,
    res: Response,
    targetBaseUrl: string,
    opts: { stripCookie?: boolean; extraHeaders?: Record<string, string> } = {}
  ): Promise<void> {
    const requestId = resolveRequestId(req);
    const targetUrl = `${targetBaseUrl}${req.originalUrl}`;
    const headers: Record<string, string> = {
      'x-request-id': requestId
    };
    res.setHeader('x-request-id', requestId);

    const forwardHeaderNames = [
      'content-type',
      'sec-fetch-site',
      'x-wordframe-ip',
      'accept',
      'if-none-match'
    ];
    if (!opts.stripCookie) {
      forwardHeaderNames.push('cookie');
    }

    for (const name of forwardHeaderNames) {
      const val = req.headers[name];
      if (typeof val === 'string' && val.length > 0) {
        headers[name] = val;
      }
    }

    if (opts.extraHeaders) {
      Object.assign(headers, opts.extraHeaders);
    }

    let body: Buffer | undefined;
    if (req.method !== 'GET' && req.method !== 'HEAD') {
      try {
        body = await readRawBody(req, MAX_BODY_BYTES);
      } catch (err) {
        const status = (err as { status?: number })?.status === 413 ? 413 : 400;
        res.status(status).json({ error: status === 413 ? 'Слишком большой запрос.' : 'Ошибка запроса.' });
        return;
      }
    }

    try {
      const upstream = await fetch(targetUrl, {
        method: req.method,
        headers,
        body: body ? new Uint8Array(body) : undefined,
        redirect: 'manual',
        signal: AbortSignal.timeout(proxyTimeoutMs)
      });

      const setCookies = upstream.headers.getSetCookie?.() ?? [];
      if (setCookies.length > 0) {
        res.setHeader('Set-Cookie', setCookies);
      }
      for (const h of ['content-type', 'cache-control', 'etag']) {
        const v = upstream.headers.get(h);
        if (v !== null) res.setHeader(h, v);
      }

      const respBuf = Buffer.from(await upstream.arrayBuffer());
      if (upstream.status >= 500) {
        console.warn(JSON.stringify({
          event: 'gateway_upstream_error',
          requestId,
          method: req.method,
          path: req.originalUrl.split('?')[0],
          status: upstream.status
        }));
      }
      res.status(upstream.status).send(respBuf);
    } catch (err) {
      const isTimeout = err instanceof Error && (err.name === 'TimeoutError' || err.name === 'AbortError');
      console.error(JSON.stringify({
        event: 'gateway_proxy_failure',
        requestId,
        method: req.method,
        path: req.originalUrl.split('?')[0],
        timeout: isTimeout
      }));
      res.setHeader('Cache-Control', 'no-store');
      res.status(isTimeout ? 504 : 502).json({
        error: isTimeout ? 'Превышено время ожидания ответа сервиса.' : 'Сервис временно недоступен.'
      });
    }
  }

  // Account routes -> auth-service
  app.use('/api/account', (req, res) => {
    void proxyRequest(req, res, authUrl);
  });

  // Content routes -> content-service
  app.use('/api/content', (req, res) => {
    void proxyRequest(req, res, contentUrl);
  });

  // Card report privacy & auth gate -> content-service
  app.post('/api/card-report', async (req, res) => {
    if (req.headers['sec-fetch-site'] !== 'same-origin') {
      res.setHeader('Cache-Control', 'no-store');
      res.status(403).json({ error: 'Запрос должен идти из Wordframe.' });
      return;
    }

    let senderKey: string;
    if (accounts) {
      try {
        const sessionRes = await fetch(`${authUrl}/internal/session`, {
          headers: {
            'x-internal-token': internalToken,
            cookie: typeof req.headers.cookie === 'string' ? req.headers.cookie : ''
          },
          signal: AbortSignal.timeout(HEALTH_TIMEOUT_MS)
        });
        if (!sessionRes.ok) {
          res.setHeader('Cache-Control', 'no-store');
          res.status(502).json({ error: 'Сервис временно недоступен.' });
          return;
        }
        const data = (await sessionRes.json()) as { user: { id: number; name: string } | null };
        if (!data?.user) {
          res.setHeader('Cache-Control', 'no-store');
          res.status(401).json({ error: 'Войди в аккаунт.' });
          return;
        }
        senderKey = sha256(`user:${data.user.id}`);
      } catch {
        res.setHeader('Cache-Control', 'no-store');
        res.status(502).json({ error: 'Сервис временно недоступен.' });
        return;
      }
    } else {
      const ipHeader = req.headers['x-wordframe-ip'];
      const rawIp = typeof ipHeader === 'string' && ipHeader.length > 0 ? ipHeader : (req.socket.remoteAddress ?? 'unknown');
      senderKey = sha256(`ip:${rawIp}`);
    }

    // Strip Cookie and user identity; forward only anonymized x-report-sender hash
    await proxyRequest(req, res, contentUrl, {
      stripCookie: true,
      extraHeaders: { 'x-report-sender': senderKey }
    });
  });

  // AI routes -> ai-service
  for (const aiPath of [
    '/api/settings',
    '/api/settings/test',
    '/api/generate',
    '/api/thinking/evaluate',
    '/api/thinking/generate',
    '/api/thinking/dialogue',
    '/api/reading/story'
  ]) {
    app.all(aiPath, (req, res) => {
      void proxyRequest(req, res, aiUrl);
    });
  }

  app.use((_req, res) => {
    res.setHeader('Cache-Control', 'no-store');
    res.status(404).json({ error: 'Запрос не найден.' });
  });

  return { app };
}
