import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { after, before, describe, it } from 'node:test';
import { createContentApp } from '../src/app.js';
import { loadContentBundle } from '../src/dataLoader.js';
import type { QueryablePool } from '../src/db.js';

interface RecordedQuery {
  text: string;
  params?: unknown[];
}

function createMockPool(options: { failOn?: RegExp } = {}): QueryablePool & { queries: RecordedQuery[] } {
  const queries: RecordedQuery[] = [];
  return {
    queries,
    async query(text: string, params?: unknown[]) {
      queries.push({ text, params });
      if (options.failOn?.test(text)) {
        throw new Error('Simulated DB error');
      }
      return { rows: [{ '?column?': 1 }] };
    }
  };
}

async function startTestServer(pool: QueryablePool, internalToken = 'test-internal-token-123456', now = () => Date.now()) {
  const content = loadContentBundle();
  const app = createContentApp({ pool, internalToken, content, now });
  const server = await new Promise<import('node:http').Server>(resolve => {
    const s = app.listen(0, '127.0.0.1', () => resolve(s));
  });
  const { port } = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${port}`;
  return { server, baseUrl };
}

describe('content-service', () => {
  let currentTime = 1_700_000_000_000;
  const pool = createMockPool();
  let server: import('node:http').Server;
  let baseUrl: string;
  const internalToken = 'test-internal-token-123456';

  before(async () => {
    const started = await startTestServer(pool, internalToken, () => currentTime);
    server = started.server;
    baseUrl = started.baseUrl;
  });

  after(async () => {
    await new Promise<void>((resolve, reject) => {
      server.close(err => (err ? reject(err) : resolve()));
    });
  });

  it('GET /healthz returns ok and exact content counts', async () => {
    const res = await fetch(`${baseUrl}/healthz`);
    assert.equal(res.status, 200);
    const body = (await res.json()) as {
      ok: boolean;
      service: string;
      counts: { words: number; grammarTopics: number; thinkingTotal: number };
    };
    assert.equal(body.ok, true);
    assert.equal(body.service, 'content-service');
    assert.deepEqual(body.counts, {
      words: 1305,
      grammarTopics: 25,
      thinkingTotal: 148
    });
  });

  it('GET /healthz returns 503 when database is unavailable', async () => {
    const failingPool = createMockPool({ failOn: /SELECT 1/i });
    const started = await startTestServer(failingPool, internalToken);
    try {
      const res = await fetch(`${started.baseUrl}/healthz`);
      assert.equal(res.status, 503);
      const body = (await res.json()) as { ok: boolean; error: string };
      assert.equal(body.ok, false);
      assert.equal(body.error, 'database_unavailable');
    } finally {
      await new Promise<void>(resolve => started.server.close(() => resolve()));
    }
  });

  it('GET /api/content/bootstrap returns full dataset with Cache-Control and ETag', async () => {
    const res = await fetch(`${baseUrl}/api/content/bootstrap`);
    assert.equal(res.status, 200);
    assert.equal(res.headers.get('cache-control'), 'public, max-age=300');
    const etag = res.headers.get('etag');
    assert.ok(etag && etag.startsWith('"') && etag.endsWith('"'));

    const body = (await res.json()) as {
      words: Array<Record<string, unknown>>;
      glosses: Record<string, string[]>;
      levels: string[];
      authoredDistractors: Record<string, string[]>;
      grammarTopics: unknown[];
      grammarVisuals: Record<string, unknown>;
      thinkingData: { en2en: unknown[]; situations: unknown[]; frames: unknown[] };
    };

    assert.equal(body.words.length, 1305);
    assert.equal(Object.keys(body.glosses).length, 1061);
    assert.deepEqual(body.levels, ['A1', 'A2', 'B1', 'B2', 'C1']);
    assert.equal(Object.keys(body.authoredDistractors).length, 45);
    assert.equal(body.grammarTopics.length, 25);
    assert.equal(Object.keys(body.grammarVisuals).length, 25);
    assert.equal(body.thinkingData.en2en.length, 64);
    assert.equal(body.thinkingData.situations.length, 40);
    assert.equal(body.thinkingData.frames.length, 44);

    // Verify phrasal card computed fields are preserved
    const phrasalCard = body.words.find(w => w.phrasal === true);
    assert.ok(phrasalCard);
    assert.ok(Array.isArray(phrasalCard.legacyOptions));
    assert.ok(Array.isArray(phrasalCard.optionTranslations));

    // Verify 304 Not Modified on matching ETag
    const cachedRes = await fetch(`${baseUrl}/api/content/bootstrap`, {
      headers: { 'if-none-match': etag }
    });
    assert.equal(cachedRes.status, 304);
  });

  it('GET /api/content/words supports ?level= and ?part= filtering', async () => {
    const resA1 = await fetch(`${baseUrl}/api/content/words?level=A1`);
    assert.equal(resA1.status, 200);
    const bodyA1 = (await resA1.json()) as { words: Array<{ level: string; part: string; phrasal?: boolean }> };
    assert.ok(bodyA1.words.length > 0 && bodyA1.words.length < 1305);
    assert.ok(bodyA1.words.every(w => w.level === 'A1'));

    const resPhrasal = await fetch(`${baseUrl}/api/content/words?part=phrasal`);
    assert.equal(resPhrasal.status, 200);
    const bodyPhrasal = (await resPhrasal.json()) as { words: Array<{ phrasal?: boolean }> };
    assert.ok(bodyPhrasal.words.length > 0);
    assert.ok(bodyPhrasal.words.every(w => w.phrasal === true));

    const resCombo = await fetch(`${baseUrl}/api/content/words?level=B1&part=verb`);
    assert.equal(resCombo.status, 200);
    const bodyCombo = (await resCombo.json()) as { words: Array<{ level: string; part: string }> };
    assert.ok(bodyCombo.words.length > 0);
    assert.ok(bodyCombo.words.every(w => w.level === 'B1' && w.part === 'verb'));
  });

  it('GET /api/content/grammar and /api/content/thinking return full datasets', async () => {
    const [gRes, tRes] = await Promise.all([
      fetch(`${baseUrl}/api/content/grammar`),
      fetch(`${baseUrl}/api/content/thinking`)
    ]);
    assert.equal(gRes.status, 200);
    assert.equal(tRes.status, 200);

    const gBody = (await gRes.json()) as { topics: unknown[]; visuals: Record<string, unknown> };
    const tBody = (await tRes.json()) as { en2en: unknown[]; situations: unknown[]; frames: unknown[] };
    assert.equal(gBody.topics.length, 25);
    assert.equal(Object.keys(gBody.visuals).length, 25);
    assert.equal(tBody.en2en.length, 64);
    assert.equal(tBody.situations.length, 40);
    assert.equal(tBody.frames.length, 44);
  });

  it('POST /api/card-report validates input, enforces 5s cooldown, and stores no PII in DB', async () => {
    const invalidRes = await fetch(`${baseUrl}/api/card-report`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-report-sender': 'user-1' },
      body: JSON.stringify({
        kind: 'vocabulary',
        reason: 'translation',
        sentence: 'Bad <script> sentence',
        answer: 'test',
        translation: 'тест',
        comment: ''
      })
    });
    assert.equal(invalidRes.status, 400);

    const queriesBefore = pool.queries.length;
    const validPayload = {
      kind: 'vocabulary',
      reason: 'translation',
      sentence: 'I put my tea in a [cup] and drink it slowly.',
      answer: 'чашка',
      translation: 'Я наливаю чай в чашку и пью его не спеша.',
      comment: 'Looks fine, just testing'
    };

    const okRes = await fetch(`${baseUrl}/api/card-report`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-report-sender': 'sender-alpha', 'x-wordframe-ip': '10.0.0.1' },
      body: JSON.stringify(validPayload)
    });
    assert.equal(okRes.status, 201);
    assert.deepEqual(await okRes.json(), { ok: true });

    // Ensure DB insert does NOT contain sender-alpha or 10.0.0.1
    assert.equal(pool.queries.length, queriesBefore + 1);
    const insertQuery = pool.queries[pool.queries.length - 1];
    assert.match(insertQuery.text, /INSERT INTO card_reports/i);
    assert.equal(insertQuery.params?.length, 6);
    const serializedParams = JSON.stringify(insertQuery.params);
    assert.equal(serializedParams.includes('sender-alpha'), false);
    assert.equal(serializedParams.includes('10.0.0.1'), false);

    // Legitimate '&' (e.g. R&D, Q&A) is accepted
    const ampRes = await fetch(`${baseUrl}/api/card-report`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-report-sender': 'sender-amp' },
      body: JSON.stringify({
        ...validPayload,
        sentence: 'Our [R&D] team finished Q&A testing.'
      })
    });
    assert.equal(ampRes.status, 201);

    // Cooldown within 5 seconds for same sender -> 429
    currentTime += 3000;
    const rateLimitedRes = await fetch(`${baseUrl}/api/card-report`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-report-sender': 'sender-alpha' },
      body: JSON.stringify(validPayload)
    });
    assert.equal(rateLimitedRes.status, 429);

    // Different sender is allowed immediately
    const otherSenderRes = await fetch(`${baseUrl}/api/card-report`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-report-sender': 'sender-beta' },
      body: JSON.stringify(validPayload)
    });
    assert.equal(otherSenderRes.status, 201);

    // After 5 seconds, sender-alpha is allowed again
    currentTime += 2500;
    const afterCooldownRes = await fetch(`${baseUrl}/api/card-report`, {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'x-report-sender': 'sender-alpha' },
      body: JSON.stringify(validPayload)
    });
    assert.equal(afterCooldownRes.status, 201);
  });

  it('Internal routes enforce x-internal-token and return cards/grammar', async () => {
    const unauthRes = await fetch(`${baseUrl}/internal/content/cards`);
    assert.equal(unauthRes.status, 401);

    const wrongTokenRes = await fetch(`${baseUrl}/internal/content/cards`, {
      headers: { 'x-internal-token': 'wrong-token' }
    });
    assert.equal(wrongTokenRes.status, 401);

    const cardsRes = await fetch(`${baseUrl}/internal/content/cards`, {
      headers: { 'x-internal-token': internalToken }
    });
    assert.equal(cardsRes.status, 200);
    const cardsBody = (await cardsRes.json()) as { cards: Array<{ id: string }> };
    assert.equal(cardsBody.cards.length, 1305);

    const cardRes = await fetch(`${baseUrl}/internal/content/cards/A1-0`, {
      headers: { 'x-internal-token': internalToken }
    });
    assert.equal(cardRes.status, 200);
    const card = (await cardRes.json()) as { id: string; word: string };
    assert.equal(card.id, 'A1-0');
    assert.equal(card.word, 'cup');

    const missingCardRes = await fetch(`${baseUrl}/internal/content/cards/nonexistent-id`, {
      headers: { 'x-internal-token': internalToken }
    });
    assert.equal(missingCardRes.status, 404);

    const grammarRes = await fetch(`${baseUrl}/internal/content/grammar`, {
      headers: { 'x-internal-token': internalToken }
    });
    assert.equal(grammarRes.status, 200);
    const grammarBody = (await grammarRes.json()) as { topics: Array<{ id: string }> };
    assert.equal(grammarBody.topics.length, 25);

    const topicRes = await fetch(`${baseUrl}/internal/content/grammar/present-simple`, {
      headers: { 'x-internal-token': internalToken }
    });
    assert.equal(topicRes.status, 200);
    const topic = (await topicRes.json()) as { id: string };
    assert.equal(topic.id, 'present-simple');

    const missingTopicRes = await fetch(`${baseUrl}/internal/content/grammar/nonexistent-topic`, {
      headers: { 'x-internal-token': internalToken }
    });
    assert.equal(missingTopicRes.status, 404);

    // Card reports moderation endpoints require internal auth
    const unauthReports = await fetch(`${baseUrl}/internal/card-reports`);
    assert.equal(unauthReports.status, 401);

    const reportsRes = await fetch(`${baseUrl}/internal/card-reports?status=open`, {
      headers: { 'x-internal-token': internalToken }
    });
    assert.equal(reportsRes.status, 200);

    const badStatusRes = await fetch(`${baseUrl}/internal/card-reports/1`, {
      method: 'PATCH',
      headers: { 'x-internal-token': internalToken, 'content-type': 'application/json' },
      body: JSON.stringify({ status: 'invalid' })
    });
    assert.equal(badStatusRes.status, 400);

    const patchRes = await fetch(`${baseUrl}/internal/card-reports/1`, {
      method: 'PATCH',
      headers: { 'x-internal-token': internalToken, 'content-type': 'application/json' },
      body: JSON.stringify({ status: 'resolved' })
    });
    assert.equal(patchRes.status, 200);
  });

  it('Every CEFR level A1-C1 has at least 8 standard cards for prep, conj, and det with 4 distinct options', async () => {
    const res = await fetch(`${baseUrl}/api/content/bootstrap`);
    assert.equal(res.status, 200);
    const body = (await res.json()) as {
      words: Array<{ id: string; level: string; part: string; collection?: string; options?: string[] }>;
    };
    const standard = body.words.filter(w => w.collection !== 'Casualties Unknown');
    for (const level of ['A1', 'A2', 'B1', 'B2', 'C1']) {
      for (const part of ['prep', 'conj', 'det']) {
        const subset = standard.filter(w => w.level === level && w.part === part);
        assert.ok(subset.length >= 8, `Expected >= 8 standard cards for ${level}/${part}, got ${subset.length}`);
        for (const card of subset) {
          assert.equal(new Set(card.options).size, 4, `Expected 4 distinct options for ${card.id}`);
        }
      }
    }
  });
});
