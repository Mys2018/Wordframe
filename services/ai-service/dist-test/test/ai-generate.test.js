"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const strict_1 = __importDefault(require("node:assert/strict"));
const node_test_1 = require("node:test");
const app_1 = require("../src/app");
const content_client_1 = require("../src/content-client");
const models_1 = require("../src/models");
const fixtures_1 = require("./fixtures");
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
(0, node_test_1.test)('GET /healthz returns service ok and HttpContentProvider caches internal fetches', async () => {
    let fetches = 0;
    const provider = new content_client_1.HttpContentProvider({
        baseUrl: 'http://content.local:4002',
        internalToken: 'secret-tok',
        fetchFn: async (url, init) => {
            fetches++;
            const headers = init?.headers;
            strict_1.default.equal(headers['x-internal-token'], 'secret-tok');
            if (String(url).endsWith('/internal/content/cards')) {
                return Response.json({ cards: fixtures_1.sampleCards });
            }
            return Response.json({ topics: fixtures_1.sampleTopics });
        }
    });
    const cards1 = await provider.getCards();
    const cards2 = await provider.getCards();
    const topics1 = await provider.getTopics();
    strict_1.default.equal(cards1.size, fixtures_1.sampleCards.length);
    strict_1.default.equal(cards2.size, fixtures_1.sampleCards.length);
    strict_1.default.equal(topics1.size, fixtures_1.sampleTopics.length);
    strict_1.default.equal(fetches, 2);
    const app = (0, app_1.createAiApp)({ contentProvider: provider, apiKey: 'test' });
    const srv = await (0, fixtures_1.startTestServer)(app);
    try {
        const res = await fetch(`${srv.baseUrl}/healthz`);
        strict_1.default.equal(res.status, 200);
        strict_1.default.deepEqual(await res.json(), { ok: true, service: 'ai-service' });
    }
    finally {
        await srv.close();
    }
});
(0, node_test_1.test)('custom theme prompt is forwarded in deck and gap-batch AI requests and invalid themes are rejected', async () => {
    const captured = [];
    const app = (0, app_1.createAiApp)({
        apiKey: 'test-only',
        contentProvider: (0, fixtures_1.createSampleContentProvider)(),
        request: async (_url, options) => {
            const body = JSON.parse(options.body);
            captured.push(body);
            const user = JSON.parse(body.messages[1].content);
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
    const srv = await (0, fixtures_1.startTestServer)(app);
    try {
        const post = (body) => fetch(`${srv.baseUrl}/api/generate`, {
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
        strict_1.default.equal(deckRes.status, 200);
        const deckData = (await deckRes.json());
        strict_1.default.equal(deckData.cards.length, 1);
        strict_1.default.equal(deckData.quotaCharged, null);
        strict_1.default.equal(JSON.parse(captured[0].messages[1].content).theme, 'аэропорт и перелёт');
        strict_1.default.match(captured[0].messages[0].content, /input\.theme/);
        const gapRes = await post({
            kind: 'gap-batch',
            topic: 'present-simple',
            count: 1,
            theme: 'job interview',
            history: []
        });
        strict_1.default.equal(gapRes.status, 200);
        const gapData = (await gapRes.json());
        strict_1.default.equal(gapData.cards.length, 1);
        strict_1.default.equal(JSON.parse(captured[1].messages[1].content).theme, 'job interview');
        strict_1.default.match(captured[1].messages[0].content, /input\.theme/);
        const tooLong = await post({ kind: 'deck', level: 'B1', part: 'all', count: 1, theme: 'a'.repeat(201), history: [] });
        strict_1.default.equal(tooLong.status, 400);
        const badChars = await post({ kind: 'gap-batch', topic: 'present-simple', count: 1, theme: '<script>alert(1)</script>', history: [] });
        strict_1.default.equal(badChars.status, 400);
    }
    finally {
        await srv.close();
    }
});
(0, node_test_1.test)('generation reports the actual quota charge for partial, rejected and invalid results', async () => {
    let remaining = 6;
    let modelOutput = JSON.stringify({ cards: [gap, gap] });
    const authClient = (0, fixtures_1.createMockAuthClient)({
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
        request: async () => Response.json({ choices: [{ message: { content: modelOutput } }] })
    });
    const srv = await (0, fixtures_1.startTestServer)(app);
    try {
        const reqGen = (count) => fetch(`${srv.baseUrl}/api/generate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Sec-Fetch-Site': 'same-origin' },
            body: JSON.stringify({ kind: 'gap-batch', topic: 'present-simple', count, history: [] })
        });
        let response = await reqGen(3);
        strict_1.default.equal(response.status, 200);
        const partial = (await response.json());
        strict_1.default.deepEqual(partial.cards, [gap]);
        strict_1.default.equal(partial.quotaCharged, 3);
        response = await reqGen(4);
        strict_1.default.equal(response.status, 429);
        strict_1.default.equal((await response.json()).quotaCharged, 0);
        modelOutput = 'invalid JSON';
        response = await reqGen(2);
        strict_1.default.equal(response.status, 502);
        const malformed = (await response.json());
        strict_1.default.match(malformed.error, /неверном формате/);
        strict_1.default.equal(malformed.quotaCharged, 2);
        strict_1.default.equal(remaining, 1);
    }
    finally {
        await srv.close();
    }
});
(0, node_test_1.test)('per-user generation lock allows different accounts concurrently while blocking same account without charging quota', async () => {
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
    const srv = await (0, fixtures_1.startTestServer)(app);
    try {
        const callGenerate = (userId) => fetch(`${srv.baseUrl}/api/generate`, {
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
        strict_1.default.equal(sameUserRes.status, 429);
        strict_1.default.equal((await sameUserRes.json()).quotaCharged, 0);
        const otherUserRes = await callGenerate(2);
        strict_1.default.equal(otherUserRes.status, 200);
        releaseFirst();
        const firstRes = await p1;
        strict_1.default.equal(firstRes.status, 200);
        strict_1.default.equal(quotaCalls, 4); // 2 examples * 2 users = 4, NOT 6
    }
    finally {
        await srv.close();
    }
});
(0, node_test_1.test)('/api/settings, /api/settings/test, and body size limits work in localSettings and accounts modes', async () => {
    let savedSettings = null;
    const authClient = (0, fixtures_1.createMockAuthClient)({
        saveAiSettings: async (_id, payload) => { savedSettings = payload; }
    });
    const app = (0, app_1.createAiApp)({
        apiKey: 'sk-pv-shared',
        accounts: true,
        authClient,
        contentProvider: (0, fixtures_1.createSampleContentProvider)(),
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
    const srv = await (0, fixtures_1.startTestServer)(app);
    try {
        const getRes = await fetch(`${srv.baseUrl}/api/settings`);
        strict_1.default.equal(getRes.status, 200);
        const getJson = (await getRes.json());
        strict_1.default.equal(getJson.configured, true);
        strict_1.default.equal(getJson.keySource, 'shared');
        strict_1.default.deepEqual(getJson.models, models_1.MODELS);
        const badKey = await fetch(`${srv.baseUrl}/api/settings`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Sec-Fetch-Site': 'same-origin' },
            body: JSON.stringify({ model: models_1.MODELS[0].id, keySource: 'personal', apiKey: 'invalid-key' })
        });
        strict_1.default.equal(badKey.status, 400);
        const tooBigSettings = await fetch(`${srv.baseUrl}/api/settings`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Sec-Fetch-Site': 'same-origin' },
            body: JSON.stringify({ model: models_1.MODELS[0].id, keySource: 'shared', pad: 'x'.repeat(1100) })
        });
        strict_1.default.equal(tooBigSettings.status, 413);
        const okSave = await fetch(`${srv.baseUrl}/api/settings`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Sec-Fetch-Site': 'same-origin' },
            body: JSON.stringify({ model: 'gpt-6-luna', keySource: 'personal', apiKey: 'sk-pv-user123' })
        });
        strict_1.default.equal(okSave.status, 200);
        strict_1.default.deepEqual(savedSettings, { source: 'personal', apiKey: 'sk-pv-user123', model: 'gpt-6-luna' });
        const testModelRes = await fetch(`${srv.baseUrl}/api/settings/test`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json', 'Sec-Fetch-Site': 'same-origin' },
            body: JSON.stringify({ model: 'gpt-6-luna' })
        });
        strict_1.default.equal(testModelRes.status, 200);
        const testJson = (await testModelRes.json());
        strict_1.default.equal(testJson.sentence, 'She ___ coffee every morning.');
    }
    finally {
        await srv.close();
    }
});
//# sourceMappingURL=ai-generate.test.js.map