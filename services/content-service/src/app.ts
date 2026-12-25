import { createHash, timingSafeEqual } from 'node:crypto';
import express, { type NextFunction, type Request, type Response } from 'express';
import type { QueryablePool } from './db.js';
import { loadContentBundle } from './dataLoader.js';
import type { ContentBundle } from './types.js';

const REPORT_KINDS = new Set(['vocabulary', 'context', 'gap']);
const REPORT_REASONS = new Set(['translation', 'answer', 'sentence', 'other']);
const REPORT_STATUSES = new Set(['open', 'resolved', 'dismissed']);
const REPORT_COOLDOWN_MS = 5000;
const MAX_RECENT_REPORTS = 1000;

export function safeText(value: unknown, limit: number): value is string {
  return (
    typeof value === 'string' &&
    value.trim().length > 0 &&
    value.length <= limit &&
    !/[<>&\x00-\x1f]/.test(value)
  );
}

function tokensMatch(expected: string, provided: string | undefined): boolean {
  if (!expected || !provided) return false;
  const expectedBuf = Buffer.from(expected, 'utf8');
  const providedBuf = Buffer.from(provided, 'utf8');
  return expectedBuf.length === providedBuf.length && timingSafeEqual(expectedBuf, providedBuf);
}

export interface ContentAppOptions {
  pool: QueryablePool;
  internalToken?: string;
  content?: ContentBundle;
  now?: () => number;
}

export function createContentApp(options: ContentAppOptions): express.Express {
  const {
    pool,
    internalToken = process.env.INTERNAL_SERVICE_TOKEN ?? '',
    content = loadContentBundle(),
    now = () => Date.now()
  } = options;

  const app = express();
  app.disable('x-powered-by');
  app.use(express.json({ limit: '16kb' }));

  const recentReports = new Map<string, number>();

  const bootstrapPayload = JSON.stringify({
    words: content.words,
    glosses: content.glosses,
    levels: content.levels,
    authoredDistractors: content.authoredDistractors,
    grammarTopics: content.grammar.topics,
    grammarVisuals: content.grammar.visuals,
    thinkingData: content.thinking
  });
  const bootstrapEtag = `"${createHash('sha256').update(bootstrapPayload).digest('hex').slice(0, 16)}"`;

  const requireInternalAuth = (req: Request, res: Response, next: NextFunction): void => {
    const provided = req.header('x-internal-token');
    if (!tokensMatch(internalToken, provided)) {
      res.status(401).json({ error: 'Unauthorized' });
      return;
    }
    next();
  };

  app.get('/healthz', async (_req, res) => {
    try {
      await pool.query('SELECT 1');
      res.status(200).json({
        ok: true,
        service: 'content-service',
        counts: content.counts
      });
    } catch {
      res.status(503).json({
        ok: false,
        service: 'content-service',
        error: 'database_unavailable'
      });
    }
  });

  app.get('/api/content/bootstrap', (req, res) => {
    res.setHeader('Cache-Control', 'public, max-age=300');
    res.setHeader('ETag', bootstrapEtag);
    if (req.header('if-none-match') === bootstrapEtag) {
      res.status(304).end();
      return;
    }
    res.status(200).type('application/json; charset=utf-8').send(bootstrapPayload);
  });

  app.get('/api/content/words', (req, res) => {
    const levelQuery = typeof req.query.level === 'string' ? req.query.level.trim().toUpperCase() : '';
    const partQuery = typeof req.query.part === 'string' ? req.query.part.trim().toLowerCase() : '';

    let filtered = content.words;
    if (levelQuery) {
      filtered = filtered.filter(card => card.level.toUpperCase() === levelQuery);
    }
    if (partQuery) {
      filtered = filtered.filter(card =>
        partQuery === 'phrasal' ? Boolean(card.phrasal) : card.part.toLowerCase() === partQuery
      );
    }

    res.status(200).json({
      words: filtered,
      glosses: content.glosses,
      levels: content.levels,
      authoredDistractors: content.authoredDistractors
    });
  });

  app.get('/api/content/grammar', (_req, res) => {
    res.status(200).json({
      topics: content.grammar.topics,
      visuals: content.grammar.visuals
    });
  });

  app.get('/api/content/thinking', (_req, res) => {
    res.status(200).json({
      en2en: content.thinking.en2en,
      situations: content.thinking.situations,
      frames: content.thinking.frames
    });
  });

  app.post('/api/card-report', async (req, res) => {
    const body = req.body as Record<string, unknown> | undefined;
    const kind = body?.kind;
    const reason = body?.reason;
    const sentence = body?.sentence;
    const answer = body?.answer;
    const translation = body?.translation;
    const comment = body?.comment ?? '';

    if (
      typeof kind !== 'string' ||
      !REPORT_KINDS.has(kind) ||
      typeof reason !== 'string' ||
      !REPORT_REASONS.has(reason) ||
      !safeText(sentence, 500) ||
      !safeText(answer, 400) ||
      !safeText(translation, 500) ||
      typeof comment !== 'string' ||
      comment.length > 400
    ) {
      res.status(400).json({ error: 'Проверь данные сообщения об ошибке.' });
      return;
    }

    const sender =
      req.header('x-report-sender')?.trim() ||
      req.header('x-wordframe-ip')?.trim() ||
      req.ip ||
      req.socket.remoteAddress ||
      'unknown';

    const currentTime = now();
    const lastReport = recentReports.get(sender);
    if (lastReport !== undefined && lastReport > currentTime - REPORT_COOLDOWN_MS) {
      res.status(429).json({ error: 'Подожди несколько секунд перед отправкой следующего сообщения.' });
      return;
    }

    recentReports.set(sender, currentTime);
    if (recentReports.size > MAX_RECENT_REPORTS) {
      const oldestKey = recentReports.keys().next().value;
      if (oldestKey !== undefined) {
        recentReports.delete(oldestKey);
      }
    }

    try {
      await pool.query(
        'INSERT INTO card_reports (kind, reason, sentence, answer, translation, comment) VALUES ($1, $2, $3, $4, $5, $6)',
        [kind, reason, sentence, answer, translation, comment]
      );
    } catch {
      recentReports.delete(sender);
      res.status(500).json({ error: 'Не удалось сохранить сообщение. Попробуй ещё раз.' });
      return;
    }

    res.status(201).json({ ok: true });
  });

  app.get('/internal/content/cards', requireInternalAuth, (_req, res) => {
    res.status(200).json({ cards: content.words });
  });

  app.get('/internal/content/cards/:id', requireInternalAuth, (req, res) => {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const card = content.cardById.get(id);
    if (!card) {
      res.status(404).json({ error: 'Card not found' });
      return;
    }
    res.status(200).json(card);
  });

  app.get('/internal/content/grammar', requireInternalAuth, (_req, res) => {
    res.status(200).json({ topics: content.grammar.topics });
  });

  app.get('/internal/content/grammar/:id', requireInternalAuth, (req, res) => {
    const id = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    const topic = content.topicById.get(id);
    if (!topic) {
      res.status(404).json({ error: 'Grammar topic not found' });
      return;
    }
    res.status(200).json(topic);
  });

  app.get('/internal/card-reports', requireInternalAuth, async (req, res) => {
    const rawStatus = typeof req.query.status === 'string' ? req.query.status.trim().toLowerCase() : 'open';
    const statusFilter = rawStatus === 'all' ? null : REPORT_STATUSES.has(rawStatus) ? rawStatus : 'open';
    const rawLimit = Number(req.query.limit ?? 100);
    const limit = Number.isInteger(rawLimit) && rawLimit >= 1 && rawLimit <= 500 ? rawLimit : 100;

    try {
      const result = statusFilter
        ? await pool.query(
            'SELECT id, kind, reason, sentence, answer, translation, comment, status, created_at FROM card_reports WHERE status = $1 ORDER BY created_at DESC LIMIT $2',
            [statusFilter, limit]
          )
        : await pool.query(
            'SELECT id, kind, reason, sentence, answer, translation, comment, status, created_at FROM card_reports ORDER BY created_at DESC LIMIT $1',
            [limit]
          );
      res.status(200).json({ reports: result.rows });
    } catch {
      res.status(500).json({ error: 'Failed to load card reports' });
    }
  });

  app.patch('/internal/card-reports/:id', requireInternalAuth, async (req, res) => {
    const rawId = Array.isArray(req.params.id) ? req.params.id[0] : req.params.id;
    if (!/^\d+$/.test(rawId ?? '')) {
      res.status(400).json({ error: 'Invalid report id' });
      return;
    }
    const id = Number(rawId);
    const nextStatus = typeof req.body?.status === 'string' ? req.body.status.trim().toLowerCase() : '';
    if (!REPORT_STATUSES.has(nextStatus)) {
      res.status(400).json({ error: 'Invalid status. Expected open, resolved, or dismissed.' });
      return;
    }

    try {
      const result = await pool.query(
        'UPDATE card_reports SET status = $1 WHERE id = $2 RETURNING id, status',
        [nextStatus, id]
      );
      if (!result.rows.length) {
        res.status(404).json({ error: 'Report not found' });
        return;
      }
      res.status(200).json({ ok: true, report: result.rows[0] });
    } catch {
      res.status(500).json({ error: 'Failed to update card report' });
    }
  });

  return app;
}
