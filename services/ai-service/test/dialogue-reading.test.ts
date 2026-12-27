import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createAiApp } from '../src/app';
import { createMockAuthClient, createSampleContentProvider, startTestServer } from './fixtures';

test('/api/thinking/dialogue handles turn, summary, & characters, validation, and quota refunds', async () => {
  let remaining = 5;
  let mode: 'turn' | 'summary' | 'invalid' = 'turn';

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
    request: async () => {
      if (mode === 'invalid') {
        return Response.json({ choices: [{ message: { content: 'not json' } }] });
      }
      if (mode === 'turn') {
        return Response.json({
          choices: [{
            message: {
              content: JSON.stringify({
                reply: 'Sure, oat milk latte coming right up! Anything else?',
                replyRu: 'Конечно, латте на овсяном молоке уже готовлю! Что-нибудь ещё?',
                nudge: 'Поблагодари и спроси про оплату картой',
                quickCorrection: 'Лучше сказать "Could I get", а не "Give me".',
                done: false
              })
            }
          }]
        });
      }
      return Response.json({
        choices: [{
          message: {
            content: JSON.stringify({
              score: 4,
              verdict: 'Отличный живой диалог с понятной целью.',
              highlights: ['Вежливо объяснил ситуацию'],
              improvements: [{ original: 'Give me oat milk', better: 'Could I have oat milk?', noteRu: 'Звучит мягче и естественнее.' }],
              calques: ['Фраза "I want coffee" звучит резко для сервиса.'],
              chunks: [{ phrase: 'coming right up', translationRu: 'уже готовлю', example: 'Your order is [coming right up].', exampleRu: 'Ваш заказ уже готовится.' }]
            })
          }
        }]
      });
    }
  });

  const srv = await startTestServer(app);
  try {
    const post = (body: unknown) => fetch(`${srv.baseUrl}/api/thinking/dialogue`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Sec-Fetch-Site': 'same-origin' },
      body: JSON.stringify(body)
    });

    // Rejects invalid level / empty messages
    assert.equal((await post({ action: 'turn', level: 'A1', scenario: 'Cafe', role: 'Barista', messages: [], turnNumber: 1, maxTurns: 4 })).status, 400);
    assert.equal(remaining, 5);

    // Accepts '&' in learner turn
    const turnRes = await post({
      action: 'turn',
      level: 'B1',
      scenario: 'Coffee shop order and R&D team coffee run',
      role: 'Barista',
      messages: [{ role: 'user', text: 'Hi, I need a latte for our R&D meeting!' }],
      turnNumber: 1,
      maxTurns: 4
    });
    assert.equal(turnRes.status, 200);
    const turnData = (await turnRes.json()) as { reply: string; quotaCharged: number; done: boolean };
    assert.equal(turnData.quotaCharged, 1);
    assert.equal(turnData.done, false);
    assert.ok(turnData.reply.includes('oat milk'));
    assert.equal(remaining, 4);

    mode = 'summary';
    const sumRes = await post({
      action: 'summary',
      level: 'B1',
      scenario: 'Coffee shop',
      messages: [
        { role: 'assistant', text: 'Hi! What can I get for you?' },
        { role: 'user', text: 'Give me oat milk latte.' }
      ]
    });
    assert.equal(sumRes.status, 200);
    const sumData = (await sumRes.json()) as { score: number; chunks: unknown[]; calques: string[]; quotaCharged: number };
    assert.equal(sumData.score, 4);
    assert.equal(sumData.chunks.length, 1);
    assert.equal(sumData.calques.length, 1);
    assert.equal(sumData.quotaCharged, 1);
    assert.equal(remaining, 3);

    mode = 'invalid';
    const badRes = await post({
      action: 'turn',
      level: 'B1',
      scenario: 'Cafe',
      role: 'Barista',
      messages: [{ role: 'user', text: 'Hello' }],
      turnNumber: 2,
      maxTurns: 4
    });
    assert.equal(badRes.status, 502);
    assert.equal(((await badRes.json()) as { quotaCharged: number }).quotaCharged, 0);
    assert.equal(remaining, 3);
  } finally {
    await srv.close();
  }
});

test('/api/reading/story validates input, charges 2 quota units, and refunds on failure', async () => {
  let remaining = 4;
  let shouldFail = false;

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
    request: async () => {
      if (shouldFail) return Response.json({ choices: [{ message: { content: '{}' } }] });
      return Response.json({
        choices: [{
          message: {
            content: JSON.stringify({
              title: 'Morning Coffee',
              titleRu: 'Утренний кофе',
              paragraphs: [
                { en: 'Mia bought a [ticket] early in the morning.', ru: 'Миа купила билет рано утром.' },
                { en: 'She asked her friend to [look after] her bag.', ru: 'Она попросила подругу присмотреть за сумкой.' }
              ],
              wordGlosses: { bought: 'купила', early: 'рано', morning: 'утром', friend: 'подруга' },
              questions: [
                { question: 'What did Mia buy?', options: ['A ticket', 'A phone', 'A book', 'A jacket'], explanationRu: 'Она купила билет.' },
                { question: 'What did she ask her friend to do?', options: ['Look after her bag', 'Drive a car', 'Make tea', 'Call a taxi'], explanationRu: 'Присмотреть за сумкой.' }
              ]
            })
          }
        }]
      });
    }
  });

  const srv = await startTestServer(app);
  try {
    const post = (body: unknown) => fetch(`${srv.baseUrl}/api/reading/story`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Sec-Fetch-Site': 'same-origin' },
      body: JSON.stringify(body)
    });

    assert.equal((await post({ level: 'B1', words: [] })).status, 400);
    assert.equal(remaining, 4);

    const okRes = await post({ level: 'B1', words: ['ticket', 'look after'], style: 'story', theme: 'Q&A travel' });
    assert.equal(okRes.status, 200);
    const data = (await okRes.json()) as { title: string; quotaCharged: number; questions: unknown[] };
    assert.equal(data.title, 'Morning Coffee');
    assert.equal(data.quotaCharged, 2);
    assert.equal(data.questions.length, 2);
    assert.equal(remaining, 2);

    shouldFail = true;
    const failRes = await post({ level: 'B1', words: ['ticket'] });
    assert.equal(failRes.status, 502);
    assert.equal(((await failRes.json()) as { quotaCharged: number }).quotaCharged, 0);
    assert.equal(remaining, 2);
  } finally {
    await srv.close();
  }
});

test('deck generation sets part on non-phrasal cards and settings supports clearPersonalKey', async () => {
  let savedPayload = null as { source: 'shared' | 'personal'; apiKey?: string; model: string; clearPersonalKey?: boolean } | null;
  let storedKey: string | null = 'sk-pv-secret';
  const authClient = createMockAuthClient({
    getAiSettings: async () => ({ source: 'personal', key: storedKey, model: 'gpt-6-luna' }),
    saveAiSettings: async (_id, payload) => {
      savedPayload = payload;
      if (payload.clearPersonalKey) storedKey = null;
    }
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
            cards: [{
              word: 'lantern',
              sentence: 'She carried a warm [lantern] outside.',
              translation: 'Она вынесла тёплый фонарь наружу.',
              right: 'фонарь',
              glosses: { she: 'она', carried: 'несла', a: 'артикль', warm: 'тёплый', outside: 'наружу' },
              wrongRu: ['компас', 'палатка', 'весло'],
              wrongRuEn: ['compass', 'tent', 'oar'],
              wrongEn: ['compass', 'tent', 'paddle'],
              wrongEnRu: ['компас', 'палатка', 'весло']
            }]
          })
        }
      }]
    })
  });

  const srv = await startTestServer(app);
  try {
    const deckRes = await fetch(`${srv.baseUrl}/api/generate`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Sec-Fetch-Site': 'same-origin' },
      body: JSON.stringify({ kind: 'deck', level: 'B1', part: 'noun', count: 1, history: [] })
    });
    assert.equal(deckRes.status, 200);
    const deck = (await deckRes.json()) as { cards: Array<{ part?: string }> };
    assert.equal(deck.cards[0].part, 'noun');

    const getBefore = await (await fetch(`${srv.baseUrl}/api/settings`)).json() as { hasPersonalKey?: boolean };
    assert.equal(getBefore.hasPersonalKey, true);

    const clearRes = await fetch(`${srv.baseUrl}/api/settings`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', 'Sec-Fetch-Site': 'same-origin' },
      body: JSON.stringify({ model: 'gpt-6-luna', keySource: 'shared', clearPersonalKey: true })
    });
    assert.equal(clearRes.status, 200);
    const clearBody = await clearRes.json() as { hasPersonalKey?: boolean; keySource?: string };
    assert.equal(clearBody.keySource, 'shared');
    assert.equal(clearBody.hasPersonalKey, false);
    assert.equal(savedPayload?.clearPersonalKey, true);
  } finally {
    await srv.close();
  }
});
