const assert = require('node:assert/strict');
const { test } = require('node:test');
const { wordframeServer, models } = require('../server.cjs');
const { evaluateSpec, thinkingGenerateSpec } = require('../thinking-ai.cjs');

test('updated model list exposes verified fast and balanced models with speed badges and injects wordframe-thinking-ai meta', async t => {
  assert.ok(Array.isArray(models) && models.length >= 4 && models.length <= 6);
  for (const m of models) {
    assert.equal(typeof m.id, 'string');
    assert.equal(typeof m.label, 'string');
    assert.ok(['fast', 'balanced'].includes(m.speed), `unexpected speed for ${m.id}: ${m.speed}`);
  }
  assert.ok(models.some(m => m.speed === 'fast'));
  assert.ok(models.some(m => m.speed === 'balanced'));

  const server = wordframeServer({ localSettings: true, apiKey: 'test-only' });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));
  const base = `http://127.0.0.1:${server.address().port}`;

  const settingsRes = await fetch(base + '/api/settings');
  assert.equal(settingsRes.status, 200);
  const settingsData = await settingsRes.json();
  assert.deepEqual(settingsData.models, models);
  assert.equal(settingsData.model, models[0].id);

  const htmlRes = await fetch(base + '/');
  assert.equal(htmlRes.status, 200);
  const html = await htmlRes.text();
  assert.match(html, /<meta name="wordframe-thinking-ai" content="enabled">/);

  const thinkingJsRes = await fetch(base + '/thinking.js');
  assert.equal(thinkingJsRes.status, 200);
  assert.match(thinkingJsRes.headers.get('content-type') || '', /text\/javascript/);

  const staticServer = wordframeServer();
  await new Promise(resolve => staticServer.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => staticServer.close(resolve)));
  const staticHtml = await (await fetch(`http://127.0.0.1:${staticServer.address().port}/`)).text();
  assert.doesNotMatch(staticHtml, /wordframe-thinking-ai/);
});

test('/api/thinking/evaluate validates input, enforces auth/sec-fetch-site/busy lock, charges 1 quota unit, and validates model output', async t => {
  let remaining = 5;
  let authed = true;
  let modelPayload = {
    score: 4,
    verdict: 'Понятно и вежливо, но звучит чуть буквально.',
    corrected: 'Sorry, I am busy all day tomorrow. Can we meet on Thursday?',
    native: 'Sorry, my schedule is packed tomorrow. Would Thursday work for you instead?',
    calque: 'Фраза «all tomorrow» — калька с «весь завтрашний день», по-английски говорят «all day tomorrow».',
    chunks: ['my schedule is packed', 'Would ... work for you?']
  };

  const accountStore = {
    handle: async () => false,
    session: () => (authed ? { id: 42, name: 'tester' } : null),
    aiSettings: () => ({ source: 'shared', model: 'deprecated-model-id' }),
    quota: (_id, amount = 0) => {
      if (!amount) return { allowed: true, remaining, limit: 500 };
      const allowed = amount <= remaining;
      if (allowed) remaining -= amount;
      return { allowed, remaining, limit: 500 };
    }
  };

  const captured = [];
  const server = wordframeServer({
    apiKey: 'test-only',
    accountStore,
    request: async (_url, options) => {
      captured.push(JSON.parse(options.body));
      return Response.json({ choices: [{ message: { content: JSON.stringify(modelPayload) } }] });
    }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));

  const post = (body, headers = {}) => fetch(`http://127.0.0.1:${server.address().port}/api/thinking/evaluate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Sec-Fetch-Site': 'same-origin', ...headers },
    body: JSON.stringify(body)
  });

  const validBody = {
    mode: 'situation',
    level: 'B1',
    prompt: 'Коллега просит перенести встречу на завтра, но вы заняты весь день.',
    goal: 'Вежливо отказать и предложить четверг',
    chunks: ['my schedule is packed'],
    models: ['Sorry, tomorrow is packed for me. How about Thursday?'],
    answer: 'Sorry, I am busy all tomorrow.\nCan we meet on Thursday?'
  };

  // Unauthenticated rejected
  authed = false;
  const unauthRes = await post(validBody);
  assert.equal(unauthRes.status, 401);
  assert.equal((await unauthRes.json()).quotaCharged, 0);
  authed = true;

  // Cross-site rejected
  const crossRes = await post(validBody, { 'Sec-Fetch-Site': 'cross-site' });
  assert.equal(crossRes.status, 403);

  // Validation errors do not charge quota
  assert.equal((await post({ ...validBody, mode: 'en2en' })).status, 400);
  assert.equal((await post({ ...validBody, level: 'A1' })).status, 400);
  assert.equal((await post({ ...validBody, answer: '   ' })).status, 400);
  assert.equal((await post({ ...validBody, answer: 'a'.repeat(501) })).status, 400);
  assert.equal((await post({ ...validBody, answer: '<script>x</script>' })).status, 400);
  assert.equal(remaining, 5);

  // Valid request succeeds, falls back deprecated model to default, charges 1 unit
  const okRes = await post(validBody);
  assert.equal(okRes.status, 200);
  const okData = await okRes.json();
  assert.equal(okData.score, 4);
  assert.equal(okData.quotaCharged, 1);
  assert.equal(okData.chunks.length, 2);
  assert.equal(remaining, 4);
  assert.equal(captured[0].model, models[0].id);

  // Empty calque is permitted
  modelPayload = { ...modelPayload, score: 5, calque: '', chunks: [] };
  const frameRes = await post({
    mode: 'frame',
    level: 'B2',
    prompt: 'Переформулируй через turns out',
    frame: 'turns out',
    answer: 'It turns out we took the wrong train.'
  });
  assert.equal(frameRes.status, 200);
  const frameData = await frameRes.json();
  assert.equal(frameData.score, 5);
  assert.equal(frameData.calque, '');
  assert.deepEqual(frameData.chunks, []);
  assert.equal(frameData.quotaCharged, 1);
  assert.equal(remaining, 3);

  // Invalid model output (Cyrillic in native) returns 502 with quotaCharged: 1
  modelPayload = { ...modelPayload, native: 'Привет world' };
  const badOutRes = await post(validBody);
  assert.equal(badOutRes.status, 502);
  assert.equal((await badOutRes.json()).quotaCharged, 1);
  assert.equal(remaining, 2);
});

test('/api/thinking/generate supports en2en, situation, and frame modes with strict schema and count-based quota accounting', async t => {
  let remaining = 6;
  const responses = {
    en2en: {
      items: [
        {
          word: 'reluctant',
          part: 'adj',
          definition: 'unwilling and hesitant to do something',
          clue: 'She was ___ to share the draft before checking the numbers.',
          options: ['reluctant', 'eager', 'fluent', 'steady'],
          noteRu: 'Часто используется в конструкции be reluctant to do something.'
        },
        {
          // Leaks target word in definition -> should be filtered out
          word: 'postpone',
          part: 'verb',
          definition: 'to postpone an event to a later time',
          clue: 'We had to ___ the call.',
          options: ['postpone', 'cancel', 'attend', 'confirm'],
          noteRu: 'Переносить на более поздний срок.'
        },
        {
          word: 'figure out',
          part: 'phrasal',
          definition: 'to understand or solve a problem after thinking about it',
          clue: 'It took us an hour to ___ why the build failed.',
          options: ['figure out', 'give up', 'turn down', 'put off'],
          noteRu: 'Разговорный фразовый глагол: разобраться, понять.'
        }
      ]
    },
    situation: {
      items: [
        {
          category: 'Кафе и сервис',
          prompt: 'Бариста случайно сделал ваш кофе с обычным молоком вместо овсяного. Вежливо попросите переделать.',
          goal: 'Вежливо указать на ошибку без неловкости',
          chunks: ['Sorry to bother you', 'I actually asked for'],
          models: ['Sorry to bother you, I actually asked for oat milk — would you mind remaking it?'],
          thinkTip: 'В английском просьбу смягчают вводным sorry to bother you и actually, а не прямой констатацией ошибки.'
        }
      ]
    },
    frame: {
      items: [
        {
          frame: 'might as well',
          frameMeaning: 'можно заодно / раз уж так, почему бы не',
          source: 'Since we are already near the station, we can buy the tickets now.',
          sourceRu: 'Раз мы уже рядом со станцией, можно купить билеты сейчас.',
          task: 'Переформулируй предложение естественно через конструкцию might as well.',
          models: ['Since we are already near the station, we might as well grab the tickets now.'],
          thinkTip: 'Конструкция might as well сразу передаёт логику «раз уж сложились обстоятельства».'
        }
      ]
    }
  };

  const accountStore = {
    handle: async () => false,
    session: () => ({ id: 9, name: 'learner' }),
    aiSettings: () => ({ source: 'shared', model: 'gpt-6.1-terra' }),
    quota: (_id, amount = 0) => {
      if (!amount) return { allowed: true, remaining, limit: 500 };
      const allowed = amount <= remaining;
      if (allowed) remaining -= amount;
      return { allowed, remaining, limit: 500 };
    }
  };

  const server = wordframeServer({
    apiKey: 'test-only',
    accountStore,
    request: async (_url, options) => {
      const body = JSON.parse(options.body);
      const input = JSON.parse(body.messages[1].content);
      return Response.json({
        choices: [{ message: { content: JSON.stringify(responses[input.mode]) } }]
      });
    }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));

  const post = body => fetch(`http://127.0.0.1:${server.address().port}/api/thinking/generate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Sec-Fetch-Site': 'same-origin' },
    body: JSON.stringify(body)
  });

  // Validation errors
  assert.equal((await post({ mode: 'invalid', level: 'B1', count: 2 })).status, 400);
  assert.equal((await post({ mode: 'en2en', level: 'B1', count: 6 })).status, 400);
  assert.equal((await post({ mode: 'en2en', level: 'B1', count: 0 })).status, 400);
  assert.equal((await post({ mode: 'situation', level: 'B1', theme: '<b>bad</b>' })).status, 400);
  assert.equal(remaining, 6);

  // en2en: count=2 charges 2, filters leaking item, keeps 2 valid items with unique IDs
  const enRes = await post({ mode: 'en2en', level: 'B1', count: 2, history: ['already-seen'] });
  assert.equal(enRes.status, 200);
  const enData = await enRes.json();
  assert.equal(enData.quotaCharged, 2);
  assert.equal(enData.items.length, 2);
  assert.equal(enData.items[0].word, 'reluctant');
  assert.equal(enData.items[0].options[0], 'reluctant');
  assert.equal(enData.items[1].word, 'figure out');
  assert.notEqual(enData.items[0].id, enData.items[1].id);
  assert.equal(remaining, 4);

  // situation: default count=3 charges 3
  const sitRes = await post({ mode: 'situation', level: 'B2', theme: 'кофейня' });
  assert.equal(sitRes.status, 200);
  const sitData = await sitRes.json();
  assert.equal(sitData.quotaCharged, 3);
  assert.equal(sitData.items.length, 1);
  assert.equal(sitData.items[0].category, 'Кафе и сервис');
  assert.equal(remaining, 1);

  // frame: requesting count=2 exceeds remaining=1 -> 429 with quotaCharged: 0
  const overRes = await post({ mode: 'frame', level: 'B1', count: 2 });
  assert.equal(overRes.status, 429);
  assert.equal((await overRes.json()).quotaCharged, 0);
  assert.equal(remaining, 1);

  // frame: requesting count=1 succeeds
  const frRes = await post({ mode: 'frame', level: 'B1', count: 1 });
  assert.equal(frRes.status, 200);
  const frData = await frRes.json();
  assert.equal(frData.quotaCharged, 1);
  assert.equal(frData.items.length, 1);
  assert.equal(frData.items[0].frame, 'might as well');
  assert.equal(remaining, 0);
});

test('thinking-ai spec unit checks reject history duplicates and malformed schemas', () => {
  assert.equal(evaluateSpec(null), undefined);
  assert.equal(evaluateSpec({ mode: 'situation', level: 'B1', prompt: 'x', answer: '' }), undefined);

  const gen = thinkingGenerateSpec({ mode: 'en2en', level: 'A2', count: 2, history: ['Reluctant'] });
  assert.ok(gen);
  const out = gen.validate({
    items: [
      {
        word: 'reluctant',
        part: 'adj',
        definition: 'unwilling to act quickly',
        clue: 'He seemed ___ to join.',
        options: ['reluctant', 'happy', 'ready', 'calm'],
        noteRu: 'Неохотный.'
      }
    ]
  });
  assert.equal(out, undefined);
});

test('/api/thinking/evaluate shares busyUsers per-user lock without charging quota on 429', async t => {
  let releaseFirst;
  let notifyFirst;
  const firstStarted = new Promise(resolve => { notifyFirst = resolve; });
  const firstGate = new Promise(resolve => { releaseFirst = resolve; });
  let quotaCalls = 0;

  const accountStore = {
    handle: async () => false,
    session: req => ({ id: Number(req.headers['x-test-user'] || 1) }),
    aiSettings: () => ({ source: 'shared', model: models[0].id }),
    quota: (_id, amount = 0) => {
      if (amount) quotaCalls += amount;
      return { allowed: true, remaining: 500 - quotaCalls, limit: 500 };
    }
  };

  let calls = 0;
  const server = wordframeServer({
    apiKey: 'test-only',
    accountStore,
    request: async () => {
      if (++calls === 1) {
        notifyFirst();
        await firstGate;
      }
      return Response.json({
        choices: [{
          message: {
            content: JSON.stringify({
              score: 5,
              verdict: 'Отличный естественный ответ.',
              corrected: 'It turns out we were right.',
              native: 'Turns out we were right all along.',
              calque: '',
              chunks: ['turns out', 'all along']
            })
          }
        }]
      });
    }
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => new Promise(resolve => server.close(resolve)));

  const send = userId => fetch(`http://127.0.0.1:${server.address().port}/api/thinking/evaluate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'Sec-Fetch-Site': 'same-origin', 'x-test-user': String(userId) },
    body: JSON.stringify({ mode: 'frame', level: 'B1', prompt: 'Переформулируй через turns out', frame: 'turns out', answer: 'It turns out we were right.' })
  });

  const p1 = send(1);
  await firstStarted;
  const busyRes = await send(1);
  assert.equal(busyRes.status, 429);
  assert.equal((await busyRes.json()).quotaCharged, 0);

  const otherRes = await send(2);
  assert.equal(otherRes.status, 200);
  releaseFirst();
  assert.equal((await p1).status, 200);
  assert.equal(quotaCalls, 2);
});
