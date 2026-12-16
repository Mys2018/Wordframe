import express, { type NextFunction, type Request, type Response } from 'express';
import { randomBytes } from 'node:crypto';
import { Pool } from 'pg';
import { decryptSecret, digest, encryptSecret, hashPassword, parseEncryptionKey, safeEqual, verifyPassword } from './crypto';
import { initDb, type PoolLike } from './db';

export interface AuthAppOptions {
  pool?: PoolLike;
  connectionString?: string;
  secureCookie?: boolean;
  encryptionKey?: string;
  trustProxy?: boolean;
  internalToken?: string;
  now?: () => number;
}

interface SessionUser {
  id: number;
  name: string;
  progress: Record<string, unknown> | null;
}

interface RateLimitEntry {
  start: number;
  n: number;
}

const QUOTA_LIMIT = 500;
const QUOTA_WINDOW_MS = 5 * 60 * 60 * 1000;
const RATE_LIMIT_WINDOW_MS = 15 * 60 * 1000;
const RATE_LIMIT_MAX = 12;
const SESSION_TTL_MS = 30 * 86400 * 1000;
const SESSION_TTL_SEC = 30 * 86400;

function parseProgress(raw: unknown): Record<string, unknown> | null {
  if (raw == null) return null;
  if (typeof raw === 'string') {
    try {
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed === 'object' && !Array.isArray(parsed) ? parsed : null;
    } catch {
      return null;
    }
  }
  if (typeof raw === 'object' && !Array.isArray(raw)) {
    return raw as Record<string, unknown>;
  }
  return null;
}

function extractSessionToken(cookieHeader?: string): string | undefined {
  return (cookieHeader ?? '').match(/(?:^|;\s*)wf_session=([a-f0-9]{64})(?:;|$)/)?.[1];
}

function parseUserId(raw: string | string[] | undefined): number | null {
  if (typeof raw !== 'string' || !/^\d+$/.test(raw)) return null;
  const id = Number(raw);
  return Number.isSafeInteger(id) && id > 0 ? id : null;
}

export function createAuthApp(options: AuthAppOptions = {}) {
  const pool: PoolLike = options.pool ?? new Pool({ connectionString: options.connectionString });
  const secretKey = parseEncryptionKey(options.encryptionKey);
  const secureCookie = options.secureCookie ?? false;
  const trustProxy = options.trustProxy ?? false;
  const internalToken = options.internalToken ?? '';
  const nowFn = options.now ?? (() => Date.now());
  const attempts = new Map<string, RateLimitEntry>();

  const formatCookie = (token: string, age: number): string =>
    `wf_session=${token}; Path=/; HttpOnly; SameSite=Strict; Max-Age=${age}${secureCookie ? '; Secure' : ''}`;

  async function getSession(cookieHeader?: string): Promise<SessionUser | null> {
    const token = extractSessionToken(cookieHeader);
    if (!token) return null;
    const { rows } = await pool.query<{ id: number; name: string; progress: unknown }>(
      'SELECT users.id, users.name, users.progress FROM sessions JOIN users ON users.id = sessions.user_id WHERE sessions.token = $1 AND sessions.expires > $2',
      [digest(token), nowFn()]
    );
    const row = rows[0];
    if (!row) return null;
    return { id: Number(row.id), name: row.name, progress: parseProgress(row.progress) };
  }

  function resolveClientIp(req: Request): string {
    const remote = req.socket.remoteAddress ?? '';
    const isLocalProxy = remote === '127.0.0.1' || remote === '::1' || remote === '::ffff:127.0.0.1';
    const proxyIP = req.headers['x-wordframe-ip'];
    if ((isLocalProxy || trustProxy) && typeof proxyIP === 'string' && /^[a-f0-9:.]{3,45}$/i.test(proxyIP)) {
      return proxyIP;
    }
    return remote;
  }

  function checkRateLimit(addr: string, now: number): boolean {
    let item = attempts.get(addr);
    if (!item || now - item.start > RATE_LIMIT_WINDOW_MS) {
      item = { start: now, n: 0 };
    }
    if (item.n >= RATE_LIMIT_MAX) {
      return false;
    }
    item.n++;
    attempts.set(addr, item);
    if (attempts.size > 1000) {
      const oldestKey = attempts.keys().next().value;
      if (oldestKey !== undefined) attempts.delete(oldestKey);
    }
    return true;
  }

  const app = express();
  app.disable('x-powered-by');

  app.use((_req, res, next) => {
    res.setHeader('Cache-Control', 'no-store');
    next();
  });

  app.use(express.json({ limit: 2_000_000 }));

  app.use((err: unknown, _req: Request, res: Response, next: NextFunction) => {
    const bodyErr = err as { type?: string; status?: number };
    if (bodyErr?.type === 'entity.too.large' || bodyErr?.status === 413) {
      res.status(413).json({ error: 'Слишком много данных.' });
      return;
    }
    if (bodyErr?.type === 'entity.parse.failed' || bodyErr instanceof SyntaxError) {
      res.status(400).json({ error: 'Ошибка запроса.' });
      return;
    }
    next(err);
  });

  function requireSameOriginJson(req: Request, res: Response, next: NextFunction): void {
    const secFetch = req.headers['sec-fetch-site'];
    const contentType = req.headers['content-type'] ?? '';
    if (secFetch !== 'same-origin' || !/^application\/json(?:\s*;|$)/i.test(contentType)) {
      res.status(403).json({ error: 'Недопустимый запрос.' });
      return;
    }
    next();
  }

  function requireInternalToken(req: Request, res: Response, next: NextFunction): void {
    const provided = req.headers['x-internal-token'];
    if (!internalToken || typeof provided !== 'string' || !safeEqual(provided, internalToken)) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    next();
  }

  // Health check
  app.get('/healthz', async (_req, res) => {
    try {
      await pool.query('SELECT 1');
      res.status(200).json({ ok: true, service: 'auth-service' });
    } catch {
      res.status(503).json({ ok: false, service: 'auth-service' });
    }
  });

  // Public account routes
  app.get('/api/account/me', async (req, res, next) => {
    try {
      const user = await getSession(req.headers.cookie);
      res.status(200).json({
        user: user ? { id: user.id, name: user.name } : null,
        progress: user ? user.progress : null
      });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/account/logout', requireSameOriginJson, async (req, res, next) => {
    try {
      const token = extractSessionToken(req.headers.cookie);
      if (token) {
        await pool.query('DELETE FROM sessions WHERE token = $1', [digest(token)]);
      }
      res.setHeader('Set-Cookie', formatCookie('', 0));
      res.status(200).json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  app.post('/api/account/progress', requireSameOriginJson, async (req, res, next) => {
    try {
      const user = await getSession(req.headers.cookie);
      if (!user) {
        res.status(401).json({ error: 'Войди в аккаунт.' });
        return;
      }
      const progress = req.body?.progress;
      if (!progress || typeof progress !== 'object' || Array.isArray(progress)) {
        res.status(400).json({ error: 'Ошибка данных.' });
        return;
      }
      await pool.query('UPDATE users SET progress = $1, updated_at = NOW() WHERE id = $2', [
        JSON.stringify(progress),
        user.id
      ]);
      res.status(200).json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  async function handleAuth(req: Request, res: Response, next: NextFunction, isRegister: boolean): Promise<void> {
    try {
      const now = nowFn();
      const addr = resolveClientIp(req);
      if (!checkRateLimit(addr, now)) {
        res.status(429).json({ error: 'Слишком много попыток. Подожди 15 минут.' });
        return;
      }

      const rawName = req.body?.name;
      const password = req.body?.password;
      const name = typeof rawName === 'string' ? rawName.trim().toLowerCase() : '';
      if (!/^[a-z0-9_]{3,32}$/.test(name) || typeof password !== 'string' || password.length < 10 || password.length > 128) {
        res.status(400).json({ error: 'Логин: 3–32 латинских символа, цифры или _. Пароль: от 10 до 128 символов.' });
        return;
      }

      const existing = await pool.query<{ id: number; name: string; salt: string; hash: string; progress: unknown }>(
        'SELECT * FROM users WHERE name = $1',
        [name]
      );
      let userRow = existing.rows[0];
      let userId: number;
      let userName: string;
      let userProgress: Record<string, unknown> | null = null;

      if (isRegister) {
        if (userRow) {
          res.status(409).json({ error: 'Этот логин уже занят.' });
          return;
        }
        const { salt, hash } = hashPassword(password);
        const inserted = await pool.query<{ id: number; name: string }>(
          'INSERT INTO users (name, salt, hash) VALUES ($1, $2, $3) RETURNING id, name',
          [name, salt, hash]
        );
        userId = Number(inserted.rows[0].id);
        userName = inserted.rows[0].name;
      } else {
        if (!userRow || !verifyPassword(password, userRow.salt, userRow.hash)) {
          res.status(401).json({ error: 'Неверный логин или пароль.' });
          return;
        }
        userId = Number(userRow.id);
        userName = userRow.name;
        userProgress = parseProgress(userRow.progress);
      }

      const token = randomBytes(32).toString('hex');
      await pool.query('DELETE FROM sessions WHERE expires < $1', [now]);
      await pool.query('INSERT INTO sessions (token, user_id, expires) VALUES ($1, $2, $3)', [
        digest(token),
        userId,
        now + SESSION_TTL_MS
      ]);
      attempts.delete(addr);
      res.setHeader('Set-Cookie', formatCookie(token, SESSION_TTL_SEC));
      res.status(200).json({ user: { id: userId, name: userName }, progress: userProgress });
    } catch (err) {
      next(err);
    }
  }

  app.post('/api/account/register', requireSameOriginJson, (req, res, next) => handleAuth(req, res, next, true));
  app.post('/api/account/login', requireSameOriginJson, (req, res, next) => handleAuth(req, res, next, false));

  // Internal routes
  app.get('/internal/session', requireInternalToken, async (req, res, next) => {
    try {
      const user = await getSession(typeof req.headers.cookie === 'string' ? req.headers.cookie : undefined);
      res.status(200).json({ user: user ? { id: user.id, name: user.name } : null });
    } catch (err) {
      next(err);
    }
  });

  app.get('/internal/users/:id/ai-settings', requireInternalToken, async (req, res, next) => {
    try {
      const userId = parseUserId(req.params.id);
      if (!userId) {
        res.status(400).json({ error: 'Invalid user id' });
        return;
      }
      const credRes = await pool.query<{ source: 'shared' | 'personal'; iv: string | null; tag: string | null; ciphertext: string | null }>(
        'SELECT source, iv, tag, ciphertext FROM ai_credentials WHERE user_id = $1',
        [userId]
      );
      const prefRes = await pool.query<{ model: string }>(
        'SELECT model FROM ai_preferences WHERE user_id = $1',
        [userId]
      );
      const row = credRes.rows[0];
      const model = prefRes.rows[0]?.model ?? null;
      if (!row) {
        res.status(200).json({ source: 'shared', key: null, model });
        return;
      }
      if (!row.ciphertext || !row.iv || !row.tag) {
        res.status(200).json({ source: row.source, key: null, model });
        return;
      }
      if (!secretKey) {
        res.status(500).json({ error: 'Ключ шифрования сервера не настроен.' });
        return;
      }
      const key = decryptSecret({ iv: row.iv, tag: row.tag, ciphertext: row.ciphertext }, secretKey, userId);
      res.status(200).json({ source: row.source, key, model });
    } catch (err) {
      next(err);
    }
  });

  app.put('/internal/users/:id/ai-settings', requireInternalToken, async (req, res, next) => {
    try {
      const userId = parseUserId(req.params.id);
      if (!userId) {
        res.status(400).json({ error: 'Invalid user id' });
        return;
      }
      const { source, apiKey, model } = req.body ?? {};
      if (source !== 'shared' && source !== 'personal') {
        res.status(400).json({ error: 'Invalid source' });
        return;
      }
      const existing = await pool.query<{ iv: string | null; tag: string | null; ciphertext: string | null }>(
        'SELECT iv, tag, ciphertext FROM ai_credentials WHERE user_id = $1',
        [userId]
      );
      let row: { iv: string | null; tag: string | null; ciphertext: string | null } = existing.rows[0] ?? {
        iv: null,
        tag: null,
        ciphertext: null
      };
      if (typeof apiKey === 'string' && apiKey.length > 0) {
        if (!secretKey) {
          res.status(500).json({ error: 'Ключ шифрования сервера не настроен.' });
          return;
        }
        row = encryptSecret(apiKey, secretKey, userId);
      }
      await pool.query(
        `INSERT INTO ai_credentials (user_id, source, iv, tag, ciphertext)
         VALUES ($1, $2, $3, $4, $5)
         ON CONFLICT (user_id) DO UPDATE SET
           source = EXCLUDED.source,
           iv = EXCLUDED.iv,
           tag = EXCLUDED.tag,
           ciphertext = EXCLUDED.ciphertext`,
        [userId, source, row.iv, row.tag, row.ciphertext]
      );
      if (typeof model === 'string' && model.length > 0) {
        await pool.query(
          `INSERT INTO ai_preferences (user_id, model)
           VALUES ($1, $2)
           ON CONFLICT (user_id) DO UPDATE SET model = EXCLUDED.model`,
          [userId, model]
        );
      }
      res.status(200).json({ ok: true });
    } catch (err) {
      next(err);
    }
  });

  app.get('/internal/users/:id/quota', requireInternalToken, async (req, res, next) => {
    try {
      const userId = parseUserId(req.params.id);
      if (!userId) {
        res.status(400).json({ error: 'Invalid user id' });
        return;
      }
      const now = nowFn();
      const { rows } = await pool.query<{ started: string | number; used: number }>(
        'SELECT started, used FROM ai_quota WHERE user_id = $1',
        [userId]
      );
      let row = rows[0] ? { started: Number(rows[0].started), used: Number(rows[0].used) } : null;
      if (!row || now >= row.started + QUOTA_WINDOW_MS) {
        row = { started: now, used: 0 };
      }
      const available = Math.max(0, QUOTA_LIMIT - row.used);
      res.status(200).json({
        limit: QUOTA_LIMIT,
        remaining: available,
        resetsAt: row.used ? row.started + QUOTA_WINDOW_MS : null,
        allowed: true
      });
    } catch (err) {
      next(err);
    }
  });

  app.post('/internal/users/:id/quota/consume', requireInternalToken, async (req, res, next) => {
    try {
      const userId = parseUserId(req.params.id);
      if (!userId) {
        res.status(400).json({ error: 'Invalid user id' });
        return;
      }
      const amount = Number(req.body?.amount);
      if (!Number.isInteger(amount) || amount < 0) {
        res.status(400).json({ error: 'Invalid amount' });
        return;
      }
      const now = nowFn();
      if (amount === 0) {
        const { rows } = await pool.query<{ started: string | number; used: number }>(
          'SELECT started, used FROM ai_quota WHERE user_id = $1',
          [userId]
        );
        let row = rows[0] ? { started: Number(rows[0].started), used: Number(rows[0].used) } : null;
        if (!row || now >= row.started + QUOTA_WINDOW_MS) row = { started: now, used: 0 };
        const available = Math.max(0, QUOTA_LIMIT - row.used);
        res.status(200).json({
          limit: QUOTA_LIMIT,
          remaining: available,
          resetsAt: row.used ? row.started + QUOTA_WINDOW_MS : null,
          allowed: true
        });
        return;
      }

      const client = await pool.connect();
      try {
        await client.query('BEGIN');
        const { rows } = await client.query<{ started: string | number; used: number }>(
          'SELECT started, used FROM ai_quota WHERE user_id = $1 FOR UPDATE',
          [userId]
        );
        let row = rows[0] ? { started: Number(rows[0].started), used: Number(rows[0].used) } : null;
        if (!row || now >= row.started + QUOTA_WINDOW_MS) {
          row = { started: now, used: 0 };
        }
        const available = Math.max(0, QUOTA_LIMIT - row.used);
        if (amount > available) {
          await client.query('COMMIT');
          res.status(200).json({
            limit: QUOTA_LIMIT,
            remaining: available,
            resetsAt: row.started + QUOTA_WINDOW_MS,
            allowed: false
          });
          return;
        }
        const nextUsed = row.used + amount;
        await client.query(
          `INSERT INTO ai_quota (user_id, started, used)
           VALUES ($1, $2, $3)
           ON CONFLICT (user_id) DO UPDATE SET started = EXCLUDED.started, used = EXCLUDED.used`,
          [userId, row.started, nextUsed]
        );
        await client.query('COMMIT');
        res.status(200).json({
          limit: QUOTA_LIMIT,
          remaining: Math.max(0, QUOTA_LIMIT - nextUsed),
          resetsAt: nextUsed ? row.started + QUOTA_WINDOW_MS : null,
          allowed: true
        });
      } catch (err) {
        await client.query('ROLLBACK');
        throw err;
      } finally {
        client.release();
      }
    } catch (err) {
      next(err);
    }
  });

  app.use((err: unknown, _req: Request, res: Response, _next: NextFunction) => {
    console.error('[auth-service] unhandled error:', err);
    if (!res.headersSent) {
      res.status(500).json({ error: 'Внутренняя ошибка сервера.' });
    }
  });

  return {
    app,
    init: () => initDb(pool),
    close: () => pool.end()
  };
}
