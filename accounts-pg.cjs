const { Pool } = require('pg');
const { randomBytes, scryptSync, timingSafeEqual, createHash, createCipheriv, createDecipheriv } = require('node:crypto');

const digest = s => createHash('sha256').update(s).digest('hex');
const equal = (a, b) => {
  const x = Buffer.from(a);
  const y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

function accountsPg({ connectionString, secure = true, encryptionKey, trustProxy = false, pool: customPool } = {}) {
  const secretKey = typeof encryptionKey === 'string' && /^[a-f0-9]{64}$/i.test(encryptionKey)
    ? Buffer.from(encryptionKey, 'hex')
    : null;
  const pool = customPool || new Pool({ connectionString });
  const attempts = new Map();

  const json = (res, status, data, cookieHeader) => {
    res.writeHead(status, {
      'Content-Type': 'application/json; charset=utf-8',
      'Cache-Control': 'no-store',
      ...(cookieHeader ? { 'Set-Cookie': cookieHeader } : {})
    });
    res.end(JSON.stringify(data));
  };

  const cookie = (token, age) =>
    `wf_session=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}${secure ? '; Secure' : ''}`;

  async function init() {
    await pool.query(`
      CREATE TABLE IF NOT EXISTS users (
        id SERIAL PRIMARY KEY,
        name TEXT UNIQUE NOT NULL,
        salt TEXT NOT NULL,
        hash TEXT NOT NULL,
        progress TEXT
      );
      CREATE TABLE IF NOT EXISTS sessions (
        token TEXT PRIMARY KEY,
        user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
        expires BIGINT NOT NULL
      );
      CREATE INDEX IF NOT EXISTS sessions_expires_idx ON sessions (expires);
      CREATE TABLE IF NOT EXISTS ai_quota (
        user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
        started BIGINT NOT NULL,
        used INTEGER NOT NULL
      );
      CREATE TABLE IF NOT EXISTS ai_credentials (
        user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
        source TEXT NOT NULL,
        iv TEXT,
        tag TEXT,
        ciphertext TEXT
      );
      CREATE TABLE IF NOT EXISTS ai_preferences (
        user_id INTEGER PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
        model TEXT NOT NULL
      );
    `);
  }

  async function session(req) {
    const token = (req.headers.cookie ?? '').match(/(?:^|;\s*)wf_session=([a-f0-9]{64})(?:;|$)/)?.[1];
    if (!token) return undefined;
    const { rows } = await pool.query(
      'SELECT users.id, users.name, users.progress FROM sessions JOIN users ON users.id = sessions.user_id WHERE sessions.token = $1 AND sessions.expires > $2',
      [digest(token), Date.now()]
    );
    return rows[0];
  }

  async function handle(req, res, path) {
    if (!path.startsWith('/api/account/')) return false;
    if (req.method === 'GET' && path === '/api/account/me') {
      const u = await session(req);
      json(res, 200, { user: u ? { id: u.id, name: u.name } : null, progress: u?.progress ? JSON.parse(u.progress) : null });
      return true;
    }
    if (req.method !== 'POST' || req.headers['sec-fetch-site'] !== 'same-origin'
      || !/^application\/json(?:\s*;|$)/i.test(req.headers['content-type'] ?? '')) {
      json(res, 403, { error: 'Недопустимый запрос.' });
      return true;
    }
    const chunks = [];
    let size = 0;
    try {
      for await (const chunk of req) {
        const buf = Buffer.isBuffer(chunk) ? chunk : Buffer.from(chunk);
        size += buf.length;
        if (size > 2_000_000) {
          json(res, 413, { error: 'Слишком много данных.' });
          return true;
        }
        chunks.push(buf);
      }
    } catch {
      json(res, 400, { error: 'Ошибка запроса.' });
      return true;
    }
    const raw = Buffer.concat(chunks).toString('utf8');
    let data;
    try {
      data = JSON.parse(raw);
    } catch {
      json(res, 400, { error: 'Ошибка запроса.' });
      return true;
    }
    if (path === '/api/account/logout') {
      const t = (req.headers.cookie ?? '').match(/(?:^|;\s*)wf_session=([a-f0-9]{64})(?:;|$)/)?.[1];
      if (t) await pool.query('DELETE FROM sessions WHERE token = $1', [digest(t)]);
      json(res, 200, { ok: true }, cookie('', 0));
      return true;
    }
    if (path === '/api/account/progress') {
      const u = await session(req);
      if (!u) {
        json(res, 401, { error: 'Войди в аккаунт.' });
        return true;
      }
      if (!data.progress || typeof data.progress !== 'object' || Array.isArray(data.progress)) {
        json(res, 400, { error: 'Ошибка данных.' });
        return true;
      }
      await pool.query('UPDATE users SET progress = $1 WHERE id = $2', [JSON.stringify(data.progress), u.id]);
      json(res, 200, { ok: true });
      return true;
    }
    if (path !== '/api/account/login' && path !== '/api/account/register') {
      json(res, 404, { error: 'Не найдено.' });
      return true;
    }
    const proxyIP = req.headers['x-wordframe-ip'];
    const addr = (req.socket.remoteAddress === '127.0.0.1' || trustProxy)
      && typeof proxyIP === 'string' && /^[a-f0-9:.]{3,45}$/i.test(proxyIP)
      ? proxyIP
      : (req.socket.remoteAddress ?? '');
    const now = Date.now();
    let item = attempts.get(addr);
    if (!item || now - item.start > 900000) item = { start: now, n: 0 };
    if (item.n >= 12) {
      json(res, 429, { error: 'Слишком много попыток. Подожди 15 минут.' });
      return true;
    }
    item.n++;
    attempts.set(addr, item);
    if (attempts.size > 1000) attempts.delete(attempts.keys().next().value);

    const name = typeof data.name === 'string' ? data.name.trim().toLowerCase() : '';
    const password = data.password;
    if (!/^[a-z0-9_]{3,32}$/.test(name) || typeof password !== 'string' || password.length < 10 || password.length > 128) {
      json(res, 400, { error: 'Логин: 3–32 латинских символа, цифры или _. Пароль: от 10 до 128 символов.' });
      return true;
    }

    const existing = await pool.query('SELECT * FROM users WHERE name = $1', [name]);
    let user = existing.rows[0];
    if (path.endsWith('register')) {
      if (user) {
        json(res, 409, { error: 'Этот логин уже занят.' });
        return true;
      }
      const salt = randomBytes(16).toString('hex');
      const hash = scryptSync(password, salt, 64).toString('hex');
      const inserted = await pool.query(
        'INSERT INTO users (name, salt, hash) VALUES ($1, $2, $3) RETURNING id, name',
        [name, salt, hash]
      );
      user = { id: Number(inserted.rows[0].id), name: inserted.rows[0].name };
    } else if (!user || !equal(scryptSync(password, user.salt, 64).toString('hex'), user.hash)) {
      json(res, 401, { error: 'Неверный логин или пароль.' });
      return true;
    }

    const token = randomBytes(32).toString('hex');
    await pool.query('DELETE FROM sessions WHERE expires < $1', [now]);
    await pool.query('INSERT INTO sessions (token, user_id, expires) VALUES ($1, $2, $3)', [digest(token), user.id, now + 30 * 86400000]);
    attempts.delete(addr);
    json(
      res,
      200,
      { user: { id: user.id, name: user.name }, progress: user.progress ? JSON.parse(user.progress) : null },
      cookie(token, 30 * 86400)
    );
    return true;
  }

  async function aiSettings(userId) {
    const credRes = await pool.query('SELECT source, iv, tag, ciphertext FROM ai_credentials WHERE user_id = $1', [userId]);
    const prefRes = await pool.query('SELECT model FROM ai_preferences WHERE user_id = $1', [userId]);
    const row = credRes.rows[0];
    const model = prefRes.rows[0]?.model;
    if (!row) return { source: 'shared', key: undefined, model };
    if (!row.ciphertext) return { source: row.source, key: undefined, model };
    if (!secretKey) throw Error('Ключ шифрования сервера не настроен.');
    const decipher = createDecipheriv('aes-256-gcm', secretKey, Buffer.from(row.iv, 'hex'));
    decipher.setAAD(Buffer.from(String(userId)));
    decipher.setAuthTag(Buffer.from(row.tag, 'hex'));
    const key = Buffer.concat([decipher.update(Buffer.from(row.ciphertext, 'hex')), decipher.final()]).toString('utf8');
    return { source: row.source, key, model };
  }

  async function saveAiSettings(userId, source, key, model) {
    const existing = await pool.query('SELECT iv, tag, ciphertext FROM ai_credentials WHERE user_id = $1', [userId]);
    let row = existing.rows[0] || {};
    if (key) {
      if (!secretKey) throw Error('Ключ шифрования сервера не настроен.');
      const iv = randomBytes(12);
      const cipher = createCipheriv('aes-256-gcm', secretKey, iv);
      cipher.setAAD(Buffer.from(String(userId)));
      const encrypted = Buffer.concat([cipher.update(key, 'utf8'), cipher.final()]);
      row = { iv: iv.toString('hex'), tag: cipher.getAuthTag().toString('hex'), ciphertext: encrypted.toString('hex') };
    }
    await pool.query(
      `INSERT INTO ai_credentials (user_id, source, iv, tag, ciphertext)
       VALUES ($1, $2, $3, $4, $5)
       ON CONFLICT (user_id) DO UPDATE SET
         source = EXCLUDED.source,
         iv = EXCLUDED.iv,
         tag = EXCLUDED.tag,
         ciphertext = EXCLUDED.ciphertext`,
      [userId, source, row.iv ?? null, row.tag ?? null, row.ciphertext ?? null]
    );
    if (model) {
      await pool.query(
        `INSERT INTO ai_preferences (user_id, model)
         VALUES ($1, $2)
         ON CONFLICT (user_id) DO UPDATE SET model = EXCLUDED.model`,
        [userId, model]
      );
    }
  }

  async function quota(userId, amount = 0, now = Date.now()) {
    const limit = 500;
    const windowMs = 5 * 60 * 60 * 1000;
    if (!amount) {
      const { rows } = await pool.query('SELECT started, used FROM ai_quota WHERE user_id = $1', [userId]);
      let row = rows[0] ? { started: Number(rows[0].started), used: Number(rows[0].used) } : null;
      if (!row || now >= row.started + windowMs) row = { started: now, used: 0 };
      const available = Math.max(0, limit - row.used);
      return { limit, remaining: available, resetsAt: row.used ? row.started + windowMs : null, allowed: true };
    }
    const client = await pool.connect();
    try {
      await client.query('BEGIN');
      const { rows } = await client.query('SELECT started, used FROM ai_quota WHERE user_id = $1 FOR UPDATE', [userId]);
      let row = rows[0] ? { started: Number(rows[0].started), used: Number(rows[0].used) } : null;
      if (!row || now >= row.started + windowMs) row = { started: now, used: 0 };
      const available = Math.max(0, limit - row.used);
      if (amount > available) {
        await client.query('COMMIT');
        return { limit, remaining: available, resetsAt: row.started + windowMs, allowed: false };
      }
      const nextUsed = row.used + amount;
      await client.query(
        `INSERT INTO ai_quota (user_id, started, used)
         VALUES ($1, $2, $3)
         ON CONFLICT (user_id) DO UPDATE SET started = EXCLUDED.started, used = EXCLUDED.used`,
        [userId, row.started, nextUsed]
      );
      await client.query('COMMIT');
      return {
        limit,
        remaining: Math.max(0, limit - nextUsed),
        resetsAt: nextUsed ? row.started + windowMs : null,
        allowed: true
      };
    } catch (err) {
      await client.query('ROLLBACK');
      throw err;
    } finally {
      client.release();
    }
  }

  return {
    init,
    handle,
    session,
    quota,
    aiSettings,
    saveAiSettings,
    close: () => pool.end()
  };
}

module.exports = { accountsPg };
