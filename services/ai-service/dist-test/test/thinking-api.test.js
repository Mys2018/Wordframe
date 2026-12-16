"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const strict_1 = __importDefault(require("node:assert/strict"));
const node_test_1 = require("node:test");
const app_1 = require("../src/app");
const models_1 = require("../src/models");
const thinking_ai_1 = require("../src/thinking-ai");
const fixtures_1 = require("./fixtures");
(0, node_test_1.test)('updated model list exposes verified fast and balanced models with speed badges', async () => {
    strict_1.default.ok(Array.isArray(models_1.MODELS) && models_1.MODELS.length === 4);
    for (const m of models_1.MODELS) {
        strict_1.default.equal(typeof m.id, 'string');
        strict_1.default.equal(typeof m.label, 'string');
        strict_1.default.ok(['fast', 'balanced'].includes(m.speed));
    }
    strict_1.default.equal(models_1.MODELS[0].id, 'deepseek-v4.1-flash-1017');
    const app = (0, app_1.createAiApp)({
        localSettings: true,
        apiKey: 'test-only',
        contentProvider: (0, fixtures_1.createSampleContentProvider)()
    });
    const srv = await (0, fixtures_1.startTestServer)(app);
    try {
        const settingsRes = await fetch(`${srv.baseUrl}/api/settings`);
        strict_1.default.equal(settingsRes.status, 200);
        const settingsData = (await settingsRes.json());
        strict_1.default.deepEqual(settingsData.models, models_1.MODELS);
        strict_1.default.equal(settingsData.model, models_1.MODELS[0].id);
    }
    finally {
        await srv.close();
    }
});
(0, node_test_1.test)('/api/thinking/evaluate validates input, enforces auth/sec-fetch-site/busy lock, charges 1 quota unit, and validates model output', async () => {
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
    const authClient = (0, fixtures_1.createMockAuthClient)({
        getSession: async () => (authed ? { id: 42, name: 'tester' } : null),
        getAiSettings: async () => ({ source: 'shared', key: null, model: 'deprecated-model-id' }),
        consumeQuota: async (_id, amount) => {
            const allowed = amount <= remaining;
            if (allowed)
                remaining -= amount;
            return { allowed, remaining, limit: 500 };
        }
    });
    const captured = [];
    const app = (0, app_1.createAiApp)({
        apiKey: 'test-only',
        accounts: true,
        authClient,
        contentProvider: (0, fixtures_1.createSampleContentProvider)(),
        request: async (_url, options) => {
            captured.push(JSON.parse(options.body));
            return Response.json({ choices: [{ message: { content: JSON.stringify(modelPayload) } }] });
        }
    });
    const srv = await (0, fixtures_1.startTestServer)(app);
    try {
        const post = (body, headers = {}) => fetch(`${srv.baseUrl}/api/thinking/evaluate`, {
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
        authed = false;
        const unauthRes = await post(validBody);
        strict_1.default.equal(unauthRes.status, 401);
        strict_1.default.equal((await unauthRes.json()).quotaCharged, 0);
        authed = true;
        const crossRes = await post(validBody, { 'Sec-Fetch-Site': 'cross-site' });
        strict_1.default.equal(crossRes.status, 403);
        strict_1.default.equal((await post({ ...validBody, mode: 'en2en' })).status, 400);
        strict_1.default.equal((await post({ ...validBody, level: 'A1' })).status, 400);
        strict_1.default.equal((await post({ ...validBody, answer: '   ' })).status, 400);
        strict_1.default.equal((await post({ ...validBody, answer: 'a'.repeat(501) })).status, 400);
        strict_1.default.equal((await post({ ...validBody, answer: '<script>x</script>' })).status, 400);
        strict_1.default.equal(remaining, 5);
        const okRes = await post(validBody);
        strict_1.default.equal(okRes.status, 200);
        const okData = (await okRes.json());
        strict_1.default.equal(okData.score, 4);
        strict_1.default.equal(okData.quotaCharged, 1);
        strict_1.default.equal(okData.chunks.length, 2);
        strict_1.default.equal(remaining, 4);
        strict_1.default.equal(captured[0].model, models_1.MODELS[0].id);
        modelPayload = { ...modelPayload, score: 5, calque: '', chunks: [] };
        const frameRes = await post({
            mode: 'frame',
            level: 'B2',
            prompt: 'Переформулируй через turns out',
            frame: 'turns out',
            answer: 'It turns out we took the wrong train.'
        });
        strict_1.default.equal(frameRes.status, 200);
        const frameData = (await frameRes.json());
        strict_1.default.equal(frameData.score, 5);
        strict_1.default.equal(frameData.calque, '');
        strict_1.default.deepEqual(frameData.chunks, []);
        strict_1.default.equal(frameData.quotaCharged, 1);
        strict_1.default.equal(remaining, 3);
        modelPayload = { ...modelPayload, native: 'Привет world' };
        const badOutRes = await post(validBody);
        strict_1.default.equal(badOutRes.status, 502);
        strict_1.default.equal((await badOutRes.json()).quotaCharged, 1);
        strict_1.default.equal(remaining, 2);
    }
    finally {
        await srv.close();
    }
});
(0, node_test_1.test)('/api/thinking/generate supports en2en, situation, and frame modes with strict schema and count-based quota accounting', async () => {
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
    const authClient = (0, fixtures_1.createMockAuthClient)({
        getSession: async () => ({ id: 9, name: 'learner' }),
        consumeQuota: async (_id, amount) => {
            const allowed = amount <= remaining;
            if (allowed)
                remaining -= amount;
            return { allowed, remaining, limit: 500 };
        }
    });
    const app = (0, app_1.createAiApp)({
        apiKey: 'test-only',
        accounts: true,
        authClient,
        contentProvider: (0, fixtures_1.createSampleContentProvider)(),
        request: async (_url, options) => {
            const body = JSON.parse(options.body);
            const input = JSON.parse(body.messages[1].content);
            return Response.json({
                choices: [{ message: { content: JSON.stringify(responses[input.mode]) } }]
            });
        }
    });
    const srv = await (0, fixtures_1.startTestServer)(app);
    try {
        const post = (body) => fetch(`${srv.baseUrl}/api/thinking/generate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Sec-Fetch-Site': 'same-origin' },
            body: JSON.stringify(body)
        });
        strict_1.default.equal((await post({ mode: 'invalid', level: 'B1', count: 2 })).status, 400);
        strict_1.default.equal((await post({ mode: 'en2en', level: 'B1', count: 6 })).status, 400);
        strict_1.default.equal((await post({ mode: 'en2en', level: 'B1', count: 0 })).status, 400);
        strict_1.default.equal((await post({ mode: 'situation', level: 'B1', theme: '<b>bad</b>' })).status, 400);
        strict_1.default.equal(remaining, 6);
        const enRes = await post({ mode: 'en2en', level: 'B1', count: 2, history: ['already-seen'] });
        strict_1.default.equal(enRes.status, 200);
        const enData = (await enRes.json());
        strict_1.default.equal(enData.quotaCharged, 2);
        strict_1.default.equal(enData.items.length, 2);
        strict_1.default.equal(enData.items[0].word, 'reluctant');
        strict_1.default.equal(enData.items[0].options[0], 'reluctant');
        strict_1.default.equal(enData.items[1].word, 'figure out');
        strict_1.default.notEqual(enData.items[0].id, enData.items[1].id);
        strict_1.default.equal(remaining, 4);
        const sitRes = await post({ mode: 'situation', level: 'B2', theme: 'кофейня' });
        strict_1.default.equal(sitRes.status, 200);
        const sitData = (await sitRes.json());
        strict_1.default.equal(sitData.quotaCharged, 3);
        strict_1.default.equal(sitData.items.length, 1);
        strict_1.default.equal(sitData.items[0].category, 'Кафе и сервис');
        strict_1.default.equal(remaining, 1);
        const overRes = await post({ mode: 'frame', level: 'B1', count: 2 });
        strict_1.default.equal(overRes.status, 429);
        strict_1.default.equal((await overRes.json()).quotaCharged, 0);
        strict_1.default.equal(remaining, 1);
        const frRes = await post({ mode: 'frame', level: 'B1', count: 1 });
        strict_1.default.equal(frRes.status, 200);
        const frData = (await frRes.json());
        strict_1.default.equal(frData.quotaCharged, 1);
        strict_1.default.equal(frData.items.length, 1);
        strict_1.default.equal(frData.items[0].frame, 'might as well');
        strict_1.default.equal(remaining, 0);
    }
    finally {
        await srv.close();
    }
});
(0, node_test_1.test)('thinking-ai spec unit checks reject history duplicates and malformed schemas', () => {
    strict_1.default.equal((0, thinking_ai_1.evaluateSpec)(null), undefined);
    strict_1.default.equal((0, thinking_ai_1.evaluateSpec)({ mode: 'situation', level: 'B1', prompt: 'x', answer: '' }), undefined);
    const gen = (0, thinking_ai_1.thinkingGenerateSpec)({ mode: 'en2en', level: 'A2', count: 2, history: ['Reluctant'] });
    strict_1.default.ok(gen);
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
    strict_1.default.equal(out, undefined);
});
(0, node_test_1.test)('/api/thinking/evaluate shares busyUsers per-user lock without charging quota on 429', async () => {
    let releaseFirst;
    let notifyFirst;
    const firstStarted = new Promise(resolve => { notifyFirst = resolve; });
    const firstGate = new Promise(resolve => { releaseFirst = resolve; });
    let quotaCalls = 0;
    const authClient = (0, fixtures_1.createMockAuthClient)({
        getSession: async (cookie) => ({ id: Number(cookie?.split('=')[1] || 1) }),
        consumeQuota: async (_id, amount) => {
            quotaCalls += amount;
            return { allowed: true, remaining: 500 - quotaCalls, limit: 500 };
        }
    });
    let calls = 0;
    const app = (0, app_1.createAiApp)({
        apiKey: 'test-only',
        accounts: true,
        authClient,
        contentProvider: (0, fixtures_1.createSampleContentProvider)(),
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
    const srv = await (0, fixtures_1.startTestServer)(app);
    try {
        const send = (userId) => fetch(`${srv.baseUrl}/api/thinking/evaluate`, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json',
                'Sec-Fetch-Site': 'same-origin',
                cookie: `uid=${userId}`
            },
            body: JSON.stringify({
                mode: 'frame',
                level: 'B1',
                prompt: 'Переформулируй через turns out',
                frame: 'turns out',
                answer: 'It turns out we were right.'
            })
        });
        const p1 = send(1);
        await firstStarted;
        const busyRes = await send(1);
        strict_1.default.equal(busyRes.status, 429);
        strict_1.default.equal((await busyRes.json()).quotaCharged, 0);
        const otherRes = await send(2);
        strict_1.default.equal(otherRes.status, 200);
        releaseFirst();
        strict_1.default.equal((await p1).status, 200);
        strict_1.default.equal(quotaCalls, 2);
    }
    finally {
        await srv.close();
    }
});
//# sourceMappingURL=thinking-api.test.js.map