import assert from 'node:assert/strict';
import http from 'node:http';
import { test } from 'node:test';
import { createAuthApp } from '../src/app';
import type { PoolLike, QueryResult } from '../src/db';

interface MockUser {
  id: number;
  name: string;
  salt: string;
  hash: string;
  progress: string | null;
}

function createMockPool(): PoolLike {
  const users: MockUser[] = [];
  const sessions = new Map<string, { user_id: number; expires: number }>();
  const quotas = new Map<number, { started: number; used: number }>();
  const creds = new Map<number, { source: string; iv: string | null; tag: string | null; ciphertext: string | null }>();
  const prefs = new Map<number, string>();
  let nextId = 1;

  async function query<T = Record<string, unknown>>(sql: string, params: unknown[] = []): Promise<QueryResult<T>> {
    const s = sql.replace(/\s+/g, ' ').trim();
    if (s === 'SELECT 1') {
      return { rows: [{ '?column?': 1 }] as T[] };
    }
    if (s.startsWith('CREATE TABLE') || s === 'BEGIN' || s === 'COMMIT' || s === 'ROLLBACK') {
      return { rows: [] as T[] };
    }
    if (s.startsWith('SELECT users.id, users.name, users.progress FROM sessions')) {
      const [token, now] = params as [string, number];
      const sess = sessions.get(token);
      if (!sess || sess.expires <= now) return { rows: [] as T[] };
      const u = users.find(x => x.id === sess.user_id);
      return { rows: (u ? [{ id: u.id, name: u.name, progress: u.progress }] : []) as T[] };
    }
    if (s.startsWith('SELECT * FROM users WHERE name = $1')) {
      const u = users.find(x => x.name === params[0]);
      return { rows: (u ? [u] : []) as T[] };
    }
    if (s.startsWith('INSERT INTO users (name, salt, hash)')) {
      const u: MockUser = {
        id: nextId++,
        name: params[0] as string,
        salt: params[1] as string,
        hash: params[2] as string,
        progress: null
      };
      users.push(u);
      return { rows: [{ id: u.id, name: u.name }] as T[] };
    }
    if (s.startsWith('UPDATE users SET progress = $1')) {
      const u = users.find(x => x.id === params[1]);
      if (u) u.progress = params[0] as string;
      return { rows: [] as T[] };
    }
    if (s.startsWith('DELETE FROM sessions WHERE expires < $1')) {
      const now = params[0] as number;
      for (const [k, v] of sessions.entries()) {
        if (v.expires < now) sessions.delete(k);
      }
      return { rows: [] as T[] };
    }
    if (s.startsWith('DELETE FROM sessions WHERE token = $1')) {
      sessions.delete(params[0] as string);
      return { rows: [] as T[] };
    }
    if (s.startsWith('INSERT INTO sessions')) {
      sessions.set(params[0] as string, { user_id: params[1] as number, expires: params[2] as number });
      return { rows: [] as T[] };
    }
    if (s.startsWith('SELECT source, iv, tag, ciphertext FROM ai_credentials')) {
      const row = creds.get(params[0] as number);
      return { rows: (row ? [row] : []) as T[] };
    }
    if (s.startsWith('SELECT iv, tag, ciphertext FROM ai_credentials')) {
      const row = creds.get(params[0] as number);
      return { rows: (row ? [row] : []) as T[] };
    }
    if (s.startsWith('INSERT INTO ai_credentials')) {
      creds.set(params[0] as number, {
        source: params[1] as string,
        iv: params[2] as string | null,
        tag: params[3] as string | null,
        ciphertext: params[4] as string | null
      });
      return { rows: [] as T[] };
    }
    if (s.startsWith('SELECT model FROM ai_preferences')) {
      const model = prefs.get(params[0] as number);
      return { rows: (model ? [{ model }] : []) as T[] };
    }
    if (s.startsWith('INSERT INTO ai_preferences')) {
      prefs.set(params[0] as number, params[1] as string);
      return { rows: [] as T[] };
    }
    if (s.startsWith('SELECT started, used FROM ai_quota')) {
      const row = quotas.get(params[0] as number);
      return { rows: (row ? [{ started: String(row.started), used: row.used }] : []) as T[] };
    }
    if (s.startsWith('INSERT INTO ai_quota')) {
      quotas.set(params[0] as number, { started: params[1] as number, used: params[2] as number });
      return { rows: [] as T[] };
    }
    throw new Error('Unhandled mock SQL: ' + s);
  }

  return {
    query,
    connect: async () => ({ query, release: () => {} }),
    end: async () => {}
  };
}

const ENCRYPTION_KEY = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
const INTERNAL_TOKEN = 'internal-secret-token-for-tests';

async function startTestServer(nowFn?: () => number) {
  const pool = createMockPool();
  const { app, init, close } = createAuthApp({
    pool,
    secureCookie: false,
    encryptionKey: ENCRYPTION_KEY,
    trustProxy: true,
    internalToken: INTERNAL_TOKEN,
    now: nowFn
  });
  await init();
  const server = http.createServer(app);
  await new Promise<void>(resolve => server.listen(0, '127.0.0.1', resolve));
  const addr = server.address();
  if (!addr || typeof addr === 'string') throw new Error('Unexpected address');
  return {
    base: `http://127.0.0.1:${addr.port}`,
    port: addr.port,
    close: async () => {
      await new Promise<void>(resolve => server.close(() => resolve()));
      await close();
    }
  };
}

test('GET /healthz returns 200 ok', async t => {
  const srv = await startTestServer();
  t.after(srv.close);

  const res = await fetch(`${srv.base}/healthz`);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true, service: 'auth-service' });
});

test('auth-service handles register, duplicate 409, login, progress, internal AI settings, quota, and logout', async t => {
  let currentNow = 1000;
  const srv = await startTestServer(() => currentNow);
  t.after(srv.close);

  const regRes = await fetch(`${srv.base}/api/account/register`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Sec-Fetch-Site': 'same-origin',
      'X-Wordframe-IP': '203.0.113.5'
    },
    body: JSON.stringify({ name: 'alice_1', password: 'strongpassword123' })
  });
  assert.equal(regRes.status, 200);
  const regBody = await regRes.json();
  assert.deepEqual(regBody, { user: { id: 1, name: 'alice_1' }, progress: null });
  const setCookie = regRes.headers.get('set-cookie');
  assert.ok(setCookie && setCookie.includes('HttpOnly') && setCookie.includes('SameSite=Strict'));
  const cookie = setCookie.split(';')[0];

  const dupRes = await fetch(`${srv.base}/api/account/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Sec-Fetch-Site': 'same-origin' },
    body: JSON.stringify({ name: 'alice_1', password: 'strongpassword123' })
  });
  assert.equal(dupRes.status, 409);

  const badLogin = await fetch(`${srv.base}/api/account/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Sec-Fetch-Site': 'same-origin' },
    body: JSON.stringify({ name: 'alice_1', password: 'wrongpassword123' })
  });
  assert.equal(badLogin.status, 401);

  const progRes = await fetch(`${srv.base}/api/account/progress`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Sec-Fetch-Site': 'same-origin', Cookie: cookie },
    body: JSON.stringify({ progress: { learned: 42 } })
  });
  assert.equal(progRes.status, 200);

  const meRes = await fetch(`${srv.base}/api/account/me`, { headers: { Cookie: cookie } });
  assert.deepEqual(await meRes.json(), { user: { id: 1, name: 'alice_1' }, progress: { learned: 42 } });

  // Internal session check
  const unauthInternal = await fetch(`${srv.base}/internal/session`, { headers: { Cookie: cookie } });
  assert.equal(unauthInternal.status, 401);

  const intSessRes = await fetch(`${srv.base}/internal/session`, {
    headers: { 'x-internal-token': INTERNAL_TOKEN, Cookie: cookie }
  });
  assert.equal(intSessRes.status, 200);
  assert.deepEqual(await intSessRes.json(), { user: { id: 1, name: 'alice_1' } });

  // Internal AI settings (encrypted key)
  const putAiRes = await fetch(`${srv.base}/internal/users/1/ai-settings`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json', 'x-internal-token': INTERNAL_TOKEN },
    body: JSON.stringify({ source: 'personal', apiKey: 'sk-pv-secret-key', model: 'gpt-6-luna' })
  });
  assert.equal(putAiRes.status, 200);

  const getAiRes = await fetch(`${srv.base}/internal/users/1/ai-settings`, {
    headers: { 'x-internal-token': INTERNAL_TOKEN }
  });
  assert.equal(getAiRes.status, 200);
  assert.deepEqual(await getAiRes.json(), { source: 'personal', key: 'sk-pv-secret-key', model: 'gpt-6-luna' });

  // Internal quota
  const qCheck = await fetch(`${srv.base}/internal/users/1/quota`, {
    headers: { 'x-internal-token': INTERNAL_TOKEN }
  });
  assert.deepEqual(await qCheck.json(), { limit: 500, remaining: 500, resetsAt: null, allowed: true });

  const q1Res = await fetch(`${srv.base}/internal/users/1/quota/consume`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-internal-token': INTERNAL_TOKEN },
    body: JSON.stringify({ amount: 300 })
  });
  const q1 = await q1Res.json();
  assert.equal(q1.allowed, true);
  assert.equal(q1.remaining, 200);

  currentNow = 2000;
  const q2Res = await fetch(`${srv.base}/internal/users/1/quota/consume`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'x-internal-token': INTERNAL_TOKEN },
    body: JSON.stringify({ amount: 250 })
  });
  const q2 = await q2Res.json();
  assert.equal(q2.allowed, false);
  assert.equal(q2.remaining, 200);

  // Logout
  const logoutRes = await fetch(`${srv.base}/api/account/logout`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Sec-Fetch-Site': 'same-origin', Cookie: cookie },
    body: '{}'
  });
  assert.equal(logoutRes.status, 200);
  const afterLogout = await fetch(`${srv.base}/api/account/me`, { headers: { Cookie: cookie } });
  assert.deepEqual(await afterLogout.json(), { user: null, progress: null });
});

test('auth-service enforces trustProxy IP rate limit (12/15min)', async t => {
  const srv = await startTestServer();
  t.after(srv.close);

  for (let i = 0; i < 12; i++) {
    const res = await fetch(`${srv.base}/api/account/login`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Sec-Fetch-Site': 'same-origin',
        'X-Wordframe-IP': '198.51.100.77'
      },
      body: JSON.stringify({ name: 'nobody', password: 'wrongpassword123' })
    });
    assert.equal(res.status, 401);
  }

  const blocked = await fetch(`${srv.base}/api/account/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Sec-Fetch-Site': 'same-origin',
      'X-Wordframe-IP': '198.51.100.77'
    },
    body: JSON.stringify({ name: 'nobody', password: 'wrongpassword123' })
  });
  assert.equal(blocked.status, 429);

  // Different forwarded IP is not blocked
  const otherIp = await fetch(`${srv.base}/api/account/login`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Sec-Fetch-Site': 'same-origin',
      'X-Wordframe-IP': '198.51.100.88'
    },
    body: JSON.stringify({ name: 'nobody', password: 'wrongpassword123' })
  });
  assert.equal(otherIp.status, 401);
});

test('auth-service decodes split multi-byte UTF-8 chunks without U+FFFD corruption', async t => {
  const srv = await startTestServer();
  t.after(srv.close);

  const regRes = await fetch(`${srv.base}/api/account/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Sec-Fetch-Site': 'same-origin' },
    body: JSON.stringify({ name: 'utf8_user', password: 'strongpassword123' })
  });
  assert.equal(regRes.status, 200);
  const cookie = regRes.headers.get('set-cookie')!.split(';')[0];

  const text = 'Они настаивают на том, чтобы заплатить за еду.';
  const payload = Buffer.from(JSON.stringify({ progress: { sample: text } }), 'utf8');
  const splitAt = payload.indexOf(Buffer.from('том', 'utf8')) + 3; // mid-character inside 'о'

  const status = await new Promise<number>((resolve, reject) => {
    const req = http.request(
      {
        hostname: '127.0.0.1',
        port: srv.port,
        path: '/api/account/progress',
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Sec-Fetch-Site': 'same-origin',
          'Content-Length': payload.length,
          Cookie: cookie
        }
      },
      res => {
        res.resume();
        res.on('end', () => resolve(res.statusCode ?? 0));
      }
    );
    req.on('error', reject);
    req.write(payload.subarray(0, splitAt));
    setTimeout(() => {
      req.write(payload.subarray(splitAt));
      req.end();
    }, 10);
  });

  assert.equal(status, 200);
  const meRes = await fetch(`${srv.base}/api/account/me`, { headers: { Cookie: cookie } });
  const me = await meRes.json();
  assert.equal(me.progress.sample, text);
  assert.ok(!me.progress.sample.includes('\uFFFD'));
});
