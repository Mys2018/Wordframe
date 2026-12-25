import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createAiApp } from '../src/app';
import { HttpContentProvider } from '../src/content-client';
import { MODELS } from '../src/models';
import { createMockAuthClient, createSampleContentProvider, sampleCards, sampleTopics, startTestServer } from './fixtures';

const gap = {
  topicId: 'present-simple',
  sentence: 'The librarian ___ the side door at noon.',
  cue: 'unlock',
  answers: ['unlocks'],
  answerGloss: 'отпирает',
  translation: 'Библиотекарь отпирает боковую дверь в полдень.',
  glosses: ['артикль', 'библиотекарь', 'артикль', 'боковая', 'дверь', 'в', 'полдень'],
  explanation: 'В третьем лице единственного числа добавляется s.'
};

test('GET /healthz returns service ok and HttpContentProvider caches internal fetches', async () => {
  let fetches = 0;
  const provider = new HttpContentProvider({
    baseUrl: 'http://content.local:4002',
    internalToken: 'secret-tok',
    fetchFn: async (url, init) => {
      fetches++;
      const headers = init?.headers as Record<string, string>;
      assert.equal(headers['x-internal-token'], 'secret-tok');
      if (String(url).endsWith('/internal/content/cards')) {
        return Response.json({ cards: sampleCards });
      }
      return Response.json({ topics: sampleTopics });
    }
  });

  const cards1 = await provider.getCards();
  const cards2 = await provider.getCards();
  const topics1 = await provider.getTopics();
  assert.equal(cards1.size, sampleCards.length);
  assert.equal(cards2.size, sampleCards.length);
  assert.equal(topics1.size, sampleTopics.length);
  assert.equal(fetches, 2);

  const app = createAiApp({ contentProvider: provider, apiKey: 'test' });
  const srv = await startTestServer(app);
  try {
    const res = await fetch(`${srv.baseUrl}/healthz`);
    assert.equal(res.status, 200);
    assert.deepEqual(await res.json(), { ok: true, service: 'ai-service' });
  } finally {
    await srv.close();
  }
});

test('custom theme prompt is forwarded in deck and gap-batch AI requests and invalid themes are rejected', async () => {
  const captured: Array<{ messages: Array<{ role: string; content: string }> }> = [];
  const app = createAiApp({
    apiKey: 'test-only',
    contentProvider: createSampleContentProvider(),
    request: async (_url, options) => {
      const body = JSON.parse(options.body) as { messages: Array<{ role: string; content: string }> };
      captured.push(body);
      const user = JSON.parse(body.messages[1].content) as { topics?: unknown };
      if (user.topics) {
        return Response.json({
          choices: [{
            message: {
              content: JSON.stringify({
                cards: [{
                  topicId: 'present-simple',
                  sentence: 'The pilot ___ the boarding pass before takeoff.',
                  cue: 'check',
                  answers: ['checks'],
                  answerGloss: 'проверяет',
                  translation: 'Пилот проверяет посадочный талон перед взлётом.',
                  glosses: ['артикль', 'пилот', 'артикль', 'посадочный', 'талон', 'перед', 'взлётом'],
                  explanation: 'В настоящем простом времени для 3-го лица единственного числа добавляется -s.'
                }]
              })
            }
          }]
        });
      }
      return Response.json({
        choices: [{
          message: {
            content: JSON.stringify({
              cards: [{
                word: 'boarding pass',
                sentence: 'Show your [boarding pass] at the gate.',
                translation: 'Покажите посадочный талон у выхода на посадку.',
                right: 'посадочный талон',
                glosses: ['покажите', 'ваш', 'у', 'артикль', 'выхода'],
                wrongRu: ['багажная бирка', 'рейс с пересадкой', 'ручная кладь'],
                wrongRuEn: ['luggage tag', 'connecting flight', 'hand luggage'],
                wrongEn: ['baggage claim', 'departure lounge', 'passport control'],
                wrongEnRu: ['выдача багажа', 'зал ожидания', 'паспортный контроль']
              }]
            })
          }
        }]
      });
    }
  });

  const srv = await startTestServer(app);
  try {
    const post = (body: unknown) => fetch(`${srv.baseUrl}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Sec-Fetch-Site': 'same-origin' },
      body: JSON.stringify(body)
    });

    const deckRes = await post({
      kind: 'deck',
      level: 'B1',
      part: 'noun',
      count: 1,
      theme: 'аэропорт и перелёт',
      history: []
    });
    assert.equal(deckRes.status, 200);
    const deckData = (await deckRes.json()) as { cards: unknown[]; quotaCharged: number | null };
    assert.equal(deckData.cards.length, 1);
    assert.equal(deckData.quotaCharged, null);
    assert.equal(JSON.parse(captured[0].messages[1].content).theme, 'аэропорт и перелёт');
    assert.match(captured[0].messages[0].content, /input\.theme/);

    const gapRes = await post({
      kind: 'gap-batch',
      topic: 'present-simple',
      count: 1,
      theme: 'job interview',
      history: []
    });
    assert.equal(gapRes.status, 200);
    const gapData = (await gapRes.json()) as { cards: unknown[] };
    assert.equal(gapData.cards.length, 1);
    assert.equal(JSON.parse(captured[1].messages[1].content).theme, 'job interview');
    assert.match(captured[1].messages[0].content, /input\.theme/);

    const tooLong = await post({ kind: 'deck', level: 'B1', part: 'all', count: 1, theme: 'a'.repeat(201), history: [] });
    assert.equal(tooLong.status, 400);

    const badChars = await post({ kind: 'gap-batch', topic: 'present-simple', count: 1, theme: '<script>alert(1)</script>', history: [] });
    assert.equal(badChars.status, 400);
  } finally {
    await srv.close();
  }
});

test('generation refunds unused quota for partial, rejected and invalid results', async () => {
  let remaining = 6;
  let modelOutput = JSON.stringify({ cards: [gap, gap] });
  const authClient = createMockAuthClient({
    consumeQuota: async (_id, amount) => {
      const allowed = amount <= remaining;
      if (allowed) remaining -= amount;
      return { allowed, remaining, limit: 500 };
    },
    refundQuota: async (_id, amount) => {
      remaining = Math.min(500, remaining + amount);
      return { allowed: true, remaining, limit: 500 };
    }
  });
  const app = createAiApp({
    apiKey: 'test-only',
    accounts: true,
    authClient,
    contentProvider: createSampleContentProvider(),
    request: async () => Response.json({ choices: [{ message: { content: modelOutput } }] })
  });

  const srv = await startTestServer(app);
  try {
    const reqGen = (count: number) => fetch(`${srv.baseUrl}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Sec-Fetch-Site': 'same-origin' },
      body: JSON.stringify({ kind: 'gap-batch', topic: 'present-simple', count, history: [] })
    });

    // Request 3, only 1 unique card passes -> refund 2, charge 1, remaining 5
    let response = await reqGen(3);
    assert.equal(response.status, 200);
    const partial = (await response.json()) as { cards: unknown[]; quotaCharged: number };
    assert.deepEqual(partial.cards, [gap]);
    assert.equal(partial.quotaCharged, 1);
    assert.equal(remaining, 5);

    // Request 6 > remaining 5 -> 429 without charging
    response = await reqGen(6);
    assert.equal(response.status, 429);
    assert.equal(((await response.json()) as { quotaCharged: number }).quotaCharged, 0);

    // Invalid JSON -> full refund, quotaCharged 0, remaining stays 5
    modelOutput = 'invalid JSON';
    response = await reqGen(2);
    assert.equal(response.status, 502);
    const malformed = (await response.json()) as { error: string; quotaCharged: number };
    assert.match(malformed.error, /неверном формате/);
    assert.equal(malformed.quotaCharged, 0);
    assert.equal(remaining, 5);
  } finally {
    await srv.close();
  }
});

test('per-user generation lock allows different accounts concurrently while blocking same account without charging quota', async () => {
  let releaseFirst!: () => void;
  let notifyFirst!: () => void;
  const firstStarted = new Promise<void>(resolve => { notifyFirst = resolve; });
  const firstGate = new Promise<void>(resolve => { releaseFirst = resolve; });
  let quotaCalls = 0;

  const authClient = createMockAuthClient({
    getSession: async cookie => ({ id: Number(cookie?.split('=')[1] || 1) }),
    consumeQuota: async (_id, amount) => {
      quotaCalls += amount;
      return { allowed: true, remaining: 500 - quotaCalls, limit: 500 };
    }
  });

  let calls = 0;
  const app = createAiApp({
    apiKey: 'test-only',
    accounts: true,
    authClient,
    contentProvider: createSampleContentProvider(),
    request: async () => {
      calls++;
      if (calls === 1) {
        notifyFirst();
        await firstGate;
      }
      return Response.json({
        choices: [{
          message: {
            content: JSON.stringify({
              examples: [
                ['She reads books every day.', 'Она читает книги каждый день.', ['она', 'читает', 'книги', 'каждый', 'день']],
                ['We walk to school together.', 'Мы ходим в школу вместе.', ['мы', 'ходим', 'в', 'школу', 'вместе']]
              ]
            })
          }
        }]
      });
    }
  });

  const srv = await startTestServer(app);
  try {
    const callGenerate = (userId: number) => fetch(`${srv.baseUrl}/api/generate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Sec-Fetch-Site': 'same-origin',
        cookie: `uid=${userId}`
      },
      body: JSON.stringify({ kind: 'examples', id: 'present-simple' })
    });

    const p1 = callGenerate(1);
    await firstStarted;

    const sameUserRes = await callGenerate(1);
    assert.equal(sameUserRes.status, 429);
    assert.equal(((await sameUserRes.json()) as { quotaCharged: number }).quotaCharged, 0);

    const otherUserRes = await callGenerate(2);
    assert.equal(otherUserRes.status, 200);

    releaseFirst();
    const firstRes = await p1;
    assert.equal(firstRes.status, 200);
    assert.equal(quotaCalls, 4); // 2 examples * 2 users = 4, NOT 6
  } finally {
    await srv.close();
  }
});

test('/api/settings, /api/settings/test, and body size limits work in localSettings and accounts modes', async () => {
  let savedSettings: { source: 'shared' | 'personal'; apiKey?: string; model: string } | null = null;
  const authClient = createMockAuthClient({
    saveAiSettings: async (_id, payload) => { savedSettings = payload; }
  });

  const app = createAiApp({
    apiKey: 'sk-pv-shared',
    accounts: true,
    authClient,
    contentProvider: createSampleContentProvider(),
    request: async () => Response.json({
      choices: [{
        message: {
          content: JSON.stringify({
            sentence: 'She ___ coffee every morning.',
            cue: 'drink',
            answers: ['drinks'],
            answerGloss: 'пьёт',
            translation: 'Она пьёт кофе каждое утро.',
            glosses: ['она', 'кофе', 'каждое', 'утро'],
            explanation: 'В Present Simple для she добавляется -s.'
          })
        }
      }]
    })
  });

  const srv = await startTestServer(app);
  try {
    const getRes = await fetch(`${srv.baseUrl}/api/settings`);
    assert.equal(getRes.status, 200);
    const getJson = (await getRes.json()) as { configured: boolean; keySource: string; models: unknown[] };
    assert.equal(getJson.configured, true);
    assert.equal(getJson.keySource, 'shared');
    assert.deepEqual(getJson.models, MODELS);

    const badKey = await fetch(`${srv.baseUrl}/api/settings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Sec-Fetch-Site': 'same-origin' },
      body: JSON.stringify({ model: MODELS[0].id, keySource: 'personal', apiKey: 'invalid-key' })
    });
    assert.equal(badKey.status, 400);

    const tooBigSettings = await fetch(`${srv.baseUrl}/api/settings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Sec-Fetch-Site': 'same-origin' },
      body: JSON.stringify({ model: MODELS[0].id, keySource: 'shared', pad: 'x'.repeat(1100) })
    });
    assert.equal(tooBigSettings.status, 413);

    const okSave = await fetch(`${srv.baseUrl}/api/settings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Sec-Fetch-Site': 'same-origin' },
      body: JSON.stringify({ model: 'gpt-6-luna', keySource: 'personal', apiKey: 'sk-pv-user123' })
    });
    assert.equal(okSave.status, 200);
    assert.deepEqual(savedSettings, { source: 'personal', apiKey: 'sk-pv-user123', model: 'gpt-6-luna' });

    const testModelRes = await fetch(`${srv.baseUrl}/api/settings/test`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Sec-Fetch-Site': 'same-origin' },
      body: JSON.stringify({ model: 'gpt-6-luna' })
    });
    assert.equal(testModelRes.status, 200);
    const testJson = (await testModelRes.json()) as { sentence: string };
    assert.equal(testJson.sentence, 'She ___ coffee every morning.');
  } finally {
    await srv.close();
  }
});

test('DeepSeek models receive reasoning max_tokens headroom and deck filters excludedWords by level', async () => {
  const captured: Array<{ model: string; max_tokens: number; messages: Array<{ role: string; content: string }> }> = [];
  const app = createAiApp({
    apiKey: 'test-only',
    localSettings: true,
    model: 'deepseek-v4.1-flash-1017',
    contentProvider: createSampleContentProvider(),
    request: async (_url, options) => {
      const body = JSON.parse(options.body) as {
        model: string;
        max_tokens: number;
        messages: Array<{ role: string; content: string }>;
      };
      captured.push(body);
      if (body.messages[1].content.includes('"excludedWords"')) {
        return Response.json({
          choices: [{
            message: {
              content: JSON.stringify({
                cards: [{
                  word: 'milestone',
                  sentence: 'The launch was a major [milestone] for us.',
                  translation: 'Запуск стал важной вехой для нас.',
                  right: 'веха',
                  glosses: ['артикль', 'запуск', 'был', 'артикль', 'важной', 'для', 'нас'],
                  wrongRu: ['препятствие', 'черновик', 'ошибка'],
                  wrongRuEn: ['obstacle', 'draft', 'mistake'],
                  wrongEn: ['hurdle', 'sketch', 'blunder'],
                  wrongEnRu: ['барьер', 'набросок', 'промах']
                }]
              })
            }
          }]
        });
      }
      return Response.json({
        choices: [{
          message: {
            content: JSON.stringify({
              sentence: 'She ___ coffee every morning.',
              cue: 'drink',
              answers: ['drinks'],
              answerGloss: 'пьёт',
              translation: 'Она пьёт кофе каждое утро.',
              glosses: ['она', 'кофе', 'каждое', 'утро'],
              explanation: 'В Present Simple для she добавляется -s.'
            })
          }
        }]
      });
    }
  });

  const srv = await startTestServer(app);
  try {
    const testRes = await fetch(`${srv.baseUrl}/api/settings/test`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Sec-Fetch-Site': 'same-origin' },
      body: JSON.stringify({ model: 'deepseek-v4.1-flash-1017' })
    });
    assert.equal(testRes.status, 200);
    assert.ok(captured[0].max_tokens >= 4096);

    const deckRes = await fetch(`${srv.baseUrl}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Sec-Fetch-Site': 'same-origin' },
      body: JSON.stringify({ kind: 'deck', level: 'B2', part: 'all', count: 6, history: [] })
    });
    assert.equal(deckRes.status, 200);
    assert.ok(captured[1].max_tokens >= 15000);
    const userPayload = JSON.parse(captured[1].messages[1].content) as { excludedWords: string[] };
    // A1 card 'cup' from sampleCards should NOT bloat B2 excludedWords
    assert.equal(userPayload.excludedWords.includes('cup'), false);
  } finally {
    await srv.close();
  }
});

test('/api/generate kind=custom-card creates a validated vocabulary card and rejects invalid words', async () => {
  const app = createAiApp({
    apiKey: 'sk-pv-shared',
    contentProvider: createSampleContentProvider(),
    request: async () => Response.json({
      choices: [{
        message: {
          content: JSON.stringify({
            word: 'resilient',
            right: 'стойкий',
            sentence: 'The team stayed [resilient] during the outage.',
            translation: 'Команда оставалась стойкой во время сбоя.',
            glosses: {
              the: 'артикль',
              team: 'команда',
              stayed: 'оставалась',
              during: 'во время',
              outage: 'сбоя'
            },
            wrongRu: ['хрупкий', 'случайный', 'временный'],
            wrongRuEn: ['fragile', 'random', 'temporary'],
            wrongEn: ['fragile', 'casual', 'brief'],
            wrongEnRu: ['хрупкий', 'небрежный', 'краткий']
          })
        }
      }]
    })
  });

  const srv = await startTestServer(app);
  try {
    const badRes = await fetch(`${srv.baseUrl}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Sec-Fetch-Site': 'same-origin' },
      body: JSON.stringify({ kind: 'custom-card', word: 'слово<script>', level: 'B2', part: 'adj' })
    });
    assert.equal(badRes.status, 400);

    const okRes = await fetch(`${srv.baseUrl}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Sec-Fetch-Site': 'same-origin' },
      body: JSON.stringify({ kind: 'custom-card', word: 'resilient', level: 'B2', part: 'adj' })
    });
    assert.equal(okRes.status, 200);
    const body = (await okRes.json()) as {
      card: {
        word: string;
        right: string;
        level: string;
        part: string;
        options: string[];
        reverseOptions: string[];
        glosses: string[];
      };
    };
    assert.equal(body.card.word, 'resilient');
    assert.equal(body.card.right, 'стойкий');
    assert.equal(body.card.level, 'B2');
    assert.equal(body.card.part, 'adj');
    assert.equal(body.card.options.length, 4);
    assert.equal(body.card.reverseOptions.length, 4);
    assert.equal(body.card.glosses.length, 6);
  } finally {
    await srv.close();
  }
});
