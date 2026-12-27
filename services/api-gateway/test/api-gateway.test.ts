import assert from 'node:assert/strict';
import http from 'node:http';
import { test } from 'node:test';
import { createGatewayApp } from '../src/app';

interface RecordedRequest {
  method: string;
  url: string;
  headers: http.IncomingHttpHeaders;
  body: string;
}

async function startMockUpstream(
  handler: (req: http.IncomingMessage, body: string, res: http.ServerResponse) => void
) {
  const requests: RecordedRequest[] = [];
  const server = http.createServer((req, res) => {
    const chunks: Buffer[] = [];
    req.on('data', chunk => chunks.push(Buffer.from(chunk)));
    req.on('end', () => {
      const body = Buffer.concat(chunks).toString('utf8');
      requests.push({
        method: req.method ?? '',
        url: req.url ?? '',
        headers: req.headers,
        body
      });
      handler(req, body, res);
    });
  });
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  if (!addr || typeof addr === 'string') throw new Error('Unexpected address');
  return {
    url: `http://127.0.0.1:${addr.port}`,
    requests,
    close: () => new Promise<void>(resolve => server.close(() => resolve()))
  };
}

async function startGateway(opts: Parameters<typeof createGatewayApp>[0]) {
  const { app } = createGatewayApp(opts);
  const server = http.createServer(app);
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  if (!addr || typeof addr === 'string') throw new Error('Unexpected address');
  return {
    base: `http://127.0.0.1:${addr.port}`,
    close: () => new Promise<void>(resolve => server.close(() => resolve()))
  };
}

test('GET /healthz/live and /healthz aggregate upstream health', async t => {
  let aiHealthy = true;
  const authMock = await startMockUpstream((req, _body, res) => {
    if (req.url === '/healthz') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true }));
    }
  });
  const contentMock = await startMockUpstream((req, _body, res) => {
    if (req.url === '/healthz') {
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: true }));
    }
  });
  const aiMock = await startMockUpstream((req, _body, res) => {
    if (req.url === '/healthz') {
      res.writeHead(aiHealthy ? 200 : 503, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ ok: aiHealthy }));
    }
  });
  t.after(async () => {
    await Promise.all([authMock.close(), contentMock.close(), aiMock.close()]);
  });

  const gw = await startGateway({
    authServiceUrl: authMock.url,
    contentServiceUrl: contentMock.url,
    aiServiceUrl: aiMock.url
  });
  t.after(gw.close);

  const liveRes = await fetch(`${gw.base}/healthz/live`);
  assert.equal(liveRes.status, 200);
  assert.deepEqual(await liveRes.json(), { ok: true, service: 'api-gateway' });

  const okRes = await fetch(`${gw.base}/healthz`);
  assert.equal(okRes.status, 200);
  assert.deepEqual(await okRes.json(), { ok: true, services: { auth: true, content: true, ai: true } });

  aiHealthy = false;
  const degRes = await fetch(`${gw.base}/healthz`);
  assert.equal(degRes.status, 503);
  assert.deepEqual(await degRes.json(), { ok: false, services: { auth: true, content: true, ai: false } });
});

test('GET /api/config reflects accounts, localSettings, and aiEnabled flags', async t => {
  const gwAccounts = await startGateway({
    authServiceUrl: 'http://127.0.0.1:1',
    contentServiceUrl: 'http://127.0.0.1:1',
    aiServiceUrl: 'http://127.0.0.1:1',
    accounts: true,
    localSettings: false,
    plusvibeApiKey: 'sk-pv-shared'
  });
  t.after(gwAccounts.close);

  const res1 = await fetch(`${gwAccounts.base}/api/config`);
  assert.equal(res1.status, 200);
  assert.deepEqual(await res1.json(), {
    accounts: true,
    quota: true,
    localSettings: true,
    aiEnabled: false,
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

  const gwSingle = await startGateway({
    authServiceUrl: 'http://127.0.0.1:1',
    contentServiceUrl: 'http://127.0.0.1:1',
    aiServiceUrl: 'http://127.0.0.1:1',
    accounts: false,
    localSettings: false,
    plusvibeApiKey: 'sk-pv-shared'
  });
  t.after(gwSingle.close);

  const res2 = await fetch(`${gwSingle.base}/api/config`);
  assert.equal(res2.status, 200);
  assert.deepEqual(await res2.json(), {
    accounts: false,
    quota: false,
    localSettings: false,
    aiEnabled: true,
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

test('Basic Auth enforces credentials, rate-limits after 10 failures, and exempts /healthz/live', async t => {
  const gw = await startGateway({
    authServiceUrl: 'http://127.0.0.1:1',
    contentServiceUrl: 'http://127.0.0.1:1',
    aiServiceUrl: 'http://127.0.0.1:1',
    wordframePassword: 'secret-password'
  });
  t.after(gw.close);

  const liveRes = await fetch(`${gw.base}/healthz/live`);
  assert.equal(liveRes.status, 200);

  const unauthRes = await fetch(`${gw.base}/api/config`);
  assert.equal(unauthRes.status, 401);
  assert.ok(unauthRes.headers.get('www-authenticate')?.includes('Basic'));

  const validAuth = 'Basic ' + Buffer.from('wordframe:secret-password').toString('base64');
  const okRes = await fetch(`${gw.base}/api/config`, {
    headers: { Authorization: validAuth }
  });
  assert.equal(okRes.status, 200);

  for (let i = 0; i < 10; i++) {
    const bad = await fetch(`${gw.base}/api/config`, {
      headers: {
        Authorization: 'Basic d29yZGZyYW1lOndyb25n',
        'X-Wordframe-IP': '198.51.100.1'
      }
    });
    assert.equal(bad.status, 401);
  }

  const locked = await fetch(`${gw.base}/api/config`, {
    headers: {
      Authorization: validAuth,
      'X-Wordframe-IP': '198.51.100.1'
    }
  });
  assert.equal(locked.status, 429);

  // Different forwarded IP behind reverse proxy is NOT locked out
  const otherIp = await fetch(`${gw.base}/api/config`, {
    headers: {
      Authorization: validAuth,
      'X-Wordframe-IP': '198.51.100.2'
    }
  });
  assert.equal(otherIp.status, 200);
});

test('gateway proxies account, content, AI routes and enforces /api/card-report auth & privacy gate', async t => {
  let activeUser: { id: number; name: string } | null = null;
  const internalToken = 'gw-internal-secret';

  const authMock = await startMockUpstream((req, _body, res) => {
    if (req.url === '/internal/session') {
      if (req.headers['x-internal-token'] !== internalToken) {
        res.writeHead(401);
        res.end();
        return;
      }
      res.writeHead(200, { 'Content-Type': 'application/json' });
      res.end(JSON.stringify({ user: activeUser }));
      return;
    }
    res.writeHead(200, {
      'Content-Type': 'application/json',
      'Set-Cookie': 'wf_session=abc; Path=/; HttpOnly'
    });
    res.end(JSON.stringify({ proxied: 'auth', path: req.url }));
  });

  const contentMock = await startMockUpstream((req, body, res) => {
    res.writeHead(req.url === '/api/card-report' ? 201 : 200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ ok: true, path: req.url, body: body ? JSON.parse(body) : null }));
  });

  const aiMock = await startMockUpstream((req, _body, res) => {
    res.writeHead(200, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify({ proxied: 'ai', path: req.url }));
  });

  t.after(async () => {
    await Promise.all([authMock.close(), contentMock.close(), aiMock.close()]);
  });

  const gw = await startGateway({
    authServiceUrl: authMock.url,
    contentServiceUrl: contentMock.url,
    aiServiceUrl: aiMock.url,
    internalToken,
    accounts: true
  });
  t.after(gw.close);

  // Account proxy preserves headers & Set-Cookie
  const accRes = await fetch(`${gw.base}/api/account/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Sec-Fetch-Site': 'same-origin',
      'X-Wordframe-IP': '203.0.113.10',
      Cookie: 'wf_session=old'
    },
    body: JSON.stringify({ name: 'alice', password: 'password1234' })
  });
  assert.equal(accRes.status, 200);
  assert.ok(accRes.headers.get('set-cookie')?.includes('wf_session=abc'));
  assert.equal(authMock.requests[0].headers['x-wordframe-ip'], '203.0.113.10');
  assert.equal(authMock.requests[0].headers['cookie'], 'wf_session=old');

  // Content proxy
  const contentRes = await fetch(`${gw.base}/api/content/bootstrap?level=A1`);
  assert.equal(contentRes.status, 200);
  assert.equal(contentMock.requests[0].url, '/api/content/bootstrap?level=A1');

  // AI proxy routes
  for (const aiPath of [
    '/api/settings',
    '/api/settings/test',
    '/api/generate',
    '/api/thinking/evaluate',
    '/api/thinking/generate',
    '/api/thinking/dialogue',
    '/api/reading/story'
  ]) {
    const r = await fetch(`${gw.base}${aiPath}`, { method: 'POST', body: '{}' });
    assert.equal(r.status, 200);
    const j = await r.json();
    assert.equal(j.proxied, 'ai');
    assert.equal(j.path, aiPath);
  }

  // Card report: 403 without Sec-Fetch-Site: same-origin
  const badOrigin = await fetch(`${gw.base}/api/card-report`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ kind: 'vocabulary' })
  });
  assert.equal(badOrigin.status, 403);

  // Card report: 401 when unauthenticated
  const unauthReport = await fetch(`${gw.base}/api/card-report`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Sec-Fetch-Site': 'same-origin' },
    body: JSON.stringify({ kind: 'vocabulary' })
  });
  assert.equal(unauthReport.status, 401);

  // Card report: 201 when authenticated, strips Cookie and sends anonymized x-report-sender
  activeUser = { id: 42, name: 'alice' };
  const okReport = await fetch(`${gw.base}/api/card-report`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Sec-Fetch-Site': 'same-origin',
      Cookie: 'wf_session=secret-session-cookie'
    },
    body: JSON.stringify({ kind: 'vocabulary', reason: 'translation' })
  });
  assert.equal(okReport.status, 201);
  const forwarded = contentMock.requests[1];
  assert.equal(forwarded.url, '/api/card-report');
  assert.equal(forwarded.headers['cookie'], undefined);
  assert.match(String(forwarded.headers['x-report-sender']), /^[a-f0-9]{64}$/);
});
