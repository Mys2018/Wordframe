const assert = require('node:assert/strict');
const { test } = require('node:test');
const { wordframeServer } = require('../server.cjs');
const { accountsPg } = require('../accounts-pg.cjs');

function createMockPool() {
  const users = [];
  const sessions = new Map();
  const quotas = new Map();
  const creds = new Map();
  const prefs = new Map();
  let nextId = 1;

  async function query(sql, params = []) {
    const s = sql.replace(/\s+/g, ' ').trim();
    if (s.startsWith('CREATE TABLE') || s === 'BEGIN' || s === 'COMMIT' || s === 'ROLLBACK') {
      return { rows: [] };
    }
    if (s.startsWith('SELECT users.id, users.name, users.progress FROM sessions')) {
      const [token, now] = params;
      const sess = sessions.get(token);
      if (!sess || sess.expires <= now) return { rows: [] };
      const u = users.find(x => x.id === sess.user_id);
      return { rows: u ? [{ id: u.id, name: u.name, progress: u.progress }] : [] };
    }
    if (s.startsWith('SELECT * FROM users WHERE name = $1')) {
      const u = users.find(x => x.name === params[0]);
      return { rows: u ? [u] : [] };
    }
    if (s.startsWith('INSERT INTO users (name, salt, hash)')) {
      const u = { id: nextId++, name: params[0], salt: params[1], hash: params[2], progress: null };
      users.push(u);
      return { rows: [{ id: u.id, name: u.name }] };
    }
    if (s.startsWith('UPDATE users SET progress = $1 WHERE id = $2')) {
      const u = users.find(x => x.id === params[1]);
      if (u) u.progress = params[0];
      return { rows: [] };
    }
    if (s.startsWith('DELETE FROM sessions WHERE expires < $1')) {
      for (const [k, v] of sessions.entries()) {
        if (v.expires < params[0]) sessions.delete(k);
      }
      return { rows: [] };
    }
    if (s.startsWith('DELETE FROM sessions WHERE token = $1')) {
      sessions.delete(params[0]);
      return { rows: [] };
    }
    if (s.startsWith('INSERT INTO sessions')) {
      sessions.set(params[0], { user_id: params[1], expires: params[2] });
      return { rows: [] };
    }
    if (s.startsWith('SELECT source, iv, tag, ciphertext FROM ai_credentials')) {
      const row = creds.get(params[0]);
      return { rows: row ? [row] : [] };
    }
    if (s.startsWith('SELECT iv, tag, ciphertext FROM ai_credentials')) {
      const row = creds.get(params[0]);
      return { rows: row ? [row] : [] };
    }
    if (s.startsWith('INSERT INTO ai_credentials')) {
      creds.set(params[0], { source: params[1], iv: params[2], tag: params[3], ciphertext: params[4] });
      return { rows: [] };
    }
    if (s.startsWith('SELECT model FROM ai_preferences')) {
      const model = prefs.get(params[0]);
      return { rows: model ? [{ model }] : [] };
    }
    if (s.startsWith('INSERT INTO ai_preferences')) {
      prefs.set(params[0], params[1]);
      return { rows: [] };
    }
    if (s.startsWith('SELECT started, used FROM ai_quota')) {
      const row = quotas.get(params[0]);
      return { rows: row ? [{ started: String(row.started), used: row.used }] : [] };
    }
    if (s.startsWith('INSERT INTO ai_quota')) {
      quotas.set(params[0], { started: params[1], used: params[2] });
      return { rows: [] };
    }
    throw new Error('Unhandled mock SQL: ' + s);
  }

  return {
    query,
    connect: async () => ({ query, release: () => {} }),
    end: async () => {}
  };
}

test('GET /healthz returns 200 ok', async t => {
  const server = wordframeServer({ localSettings: true });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));

  const res = await fetch(`http://127.0.0.1:${server.address().port}/healthz`);
  assert.equal(res.status, 200);
  assert.deepEqual(await res.json(), { ok: true });
});

test('server supports async accountStore methods', async t => {
  let savedArgs = null;
  const accountStore = {
    handle: async () => false,
    session: async () => ({ id: 7, name: 'bob' }),
    aiSettings: async () => ({ source: 'shared', model: 'gpt-6.1-terra' }),
    saveAiSettings: async (...args) => { savedArgs = args; },
    quota: async () => ({ allowed: true, remaining: 495, limit: 500 })
  };

  const server = wordframeServer({ apiKey: 'sk-pv-shared', accountStore });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));

  const base = `http://127.0.0.1:${server.address().port}`;
  const getRes = await fetch(`${base}/api/settings`);
  assert.equal(getRes.status, 200);
  const getJson = await getRes.json();
  assert.equal(getJson.configured, true);
  assert.equal(getJson.quota.remaining, 495);

  const postRes = await fetch(`${base}/api/settings`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Sec-Fetch-Site': 'same-origin' },
    body: JSON.stringify({ keySource: 'shared', model: 'google/gemini-4-argon' })
  });
  assert.equal(postRes.status, 200);
  assert.deepEqual(savedArgs, [7, 'shared', undefined, 'google/gemini-4-argon']);
});

test('accountsPg handles auth, progress, encrypted personal keys, quota, and trustProxy', async t => {
  const encryptionKey = '0123456789abcdef0123456789abcdef0123456789abcdef0123456789abcdef';
  const pool = createMockPool();
  const store = accountsPg({ secure: false, encryptionKey, trustProxy: true, pool });
  await store.init();

  const server = wordframeServer({ apiKey: 'sk-pv-shared', accountStore: store });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const base = `http://127.0.0.1:${server.address().port}`;

  const regRes = await fetch(`${base}/api/account/register`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Sec-Fetch-Site': 'same-origin', 'X-Wordframe-IP': '203.0.113.5' },
    body: JSON.stringify({ name: 'alice_1', password: 'strongpassword123' })
  });
  assert.equal(regRes.status, 200);
  const cookie = regRes.headers.get('set-cookie').split(';')[0];

  const badLogin = await fetch(`${base}/api/account/login`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Sec-Fetch-Site': 'same-origin' },
    body: JSON.stringify({ name: 'alice_1', password: 'wrongpassword123' })
  });
  assert.equal(badLogin.status, 401);

  const progRes = await fetch(`${base}/api/account/progress`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Sec-Fetch-Site': 'same-origin', Cookie: cookie },
    body: JSON.stringify({ progress: { learned: 42 } })
  });
  assert.equal(progRes.status, 200);

  const meRes = await fetch(`${base}/api/account/me`, { headers: { Cookie: cookie } });
  assert.deepEqual(await meRes.json(), { user: { id: 1, name: 'alice_1' }, progress: { learned: 42 } });

  await store.saveAiSettings(1, 'personal', 'sk-pv-secret-key', 'gpt-6-luna');
  const ai = await store.aiSettings(1);
  assert.deepEqual(ai, { source: 'personal', key: 'sk-pv-secret-key', model: 'gpt-6-luna' });

  const q1 = await store.quota(1, 300, 1000);
  assert.equal(q1.allowed, true);
  assert.equal(q1.remaining, 200);
  const q2 = await store.quota(1, 250, 2000);
  assert.equal(q2.allowed, false);
  assert.equal(q2.remaining, 200);

  const logoutRes = await fetch(`${base}/api/account/logout`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Sec-Fetch-Site': 'same-origin', Cookie: cookie },
    body: '{}'
  });
  assert.equal(logoutRes.status, 200);
  const afterLogout = await fetch(`${base}/api/account/me`, { headers: { Cookie: cookie } });
  assert.deepEqual(await afterLogout.json(), { user: null, progress: null });
});

test('accounts and accountsPg decode split multi-byte UTF-8 chunks without U+FFFD corruption', async t => {
  const { mkdtemp, rm } = require('node:fs/promises');
  const { tmpdir } = require('node:os');
  const { join } = require('node:path');
  const { Readable } = require('node:stream');
  const { accounts } = require('../accounts.cjs');

  const dir = await mkdtemp(join(tmpdir(), 'wf-utf8-'));
  const sqliteStore = accounts({ file: join(dir, 'test.sqlite'), secure: false });
  t.after(async () => {
    sqliteStore.close();
    await rm(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 50 });
  });

  const pgPool = createMockPool();
  const pgStore = accountsPg({ secure: false, pool: pgPool });
  await pgStore.init();

  const text = 'Они настаивают на том, чтобы заплатить за еду.';
  const payload = Buffer.from(JSON.stringify({ progress: { sample: text } }), 'utf8');
  const splitAt = payload.indexOf(Buffer.from('том', 'utf8')) + 3; // mid-character inside 'о'

  async function runSplitSave(store, cookieHeader) {
    const req = Readable.from([payload.subarray(0, splitAt), payload.subarray(splitAt)]);
    req.method = 'POST';
    req.headers = {
      'sec-fetch-site': 'same-origin',
      'content-type': 'application/json',
      cookie: cookieHeader
    };
    req.socket = { remoteAddress: '127.0.0.1' };
    let status = 0;
    const res = {
      writeHead(s) { status = s; },
      end() {}
    };
    await store.handle(req, res, '/api/account/progress');
    assert.equal(status, 200);
  }

  for (const store of [sqliteStore, pgStore]) {
    const regReq = Readable.from([Buffer.from(JSON.stringify({ name: 'utf8_user', password: 'strongpassword123' }), 'utf8')]);
    regReq.method = 'POST';
    regReq.headers = { 'sec-fetch-site': 'same-origin', 'content-type': 'application/json' };
    regReq.socket = { remoteAddress: '127.0.0.1' };
    let setCookie = '';
    await store.handle(regReq, {
      writeHead(_s, h) { setCookie = h['Set-Cookie']; },
      end() {}
    }, '/api/account/register');
    const cookie = setCookie.split(';')[0];

    await runSplitSave(store, cookie);
    const sess = await store.session({ headers: { cookie } });
    const parsed = JSON.parse(sess.progress);
    assert.equal(parsed.sample, text);
    assert.ok(!parsed.sample.includes('\uFFFD'));
  }
});
