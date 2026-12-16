"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.sampleTopics = exports.sampleCards = void 0;
exports.createSampleContentProvider = createSampleContentProvider;
exports.createMockAuthClient = createMockAuthClient;
exports.startTestServer = startTestServer;
const content_client_1 = require("../src/content-client");
exports.sampleCards = [
    {
        id: 'A1-1',
        word: 'ticket',
        right: 'билет',
        sentence: 'Buy a [ticket] at the counter.',
        translation: 'Купите билет на стойке.',
        level: 'A1',
        part: 'noun',
        collection: 'core'
    },
    {
        id: 'B1-2',
        word: 'look after',
        right: 'присмотреть за',
        sentence: 'Can you [look after] my bag?',
        translation: 'Можешь присмотреть за моей сумкой?',
        level: 'B1',
        part: 'verb',
        phrasal: true,
        collection: 'core'
    },
    {
        id: 'B1-3',
        word: 'put off',
        right: 'отложить',
        sentence: 'Let us not [put off] the meeting.',
        translation: 'Давайте не будем откладывать встречу.',
        level: 'B1',
        part: 'verb',
        phrasal: true,
        collection: 'core'
    },
    {
        id: 'B1-4',
        word: 'run into',
        right: 'случайно встретить',
        sentence: 'I [run into] old friends here.',
        translation: 'Я случайно встречаю здесь старых друзей.',
        level: 'B1',
        part: 'verb',
        phrasal: true,
        collection: 'core'
    },
    {
        id: 'B1-5',
        word: 'check in',
        right: 'зарегистрироваться',
        sentence: 'We need to [check in] early.',
        translation: 'Нам нужно зарегистрироваться заранее.',
        level: 'B1',
        part: 'verb',
        phrasal: true,
        collection: 'core'
    },
    {
        id: 'B2-1',
        word: 'turn down',
        right: 'отклонить',
        sentence: 'She had to [turn down] the offer.',
        translation: 'Ей пришлось отклонить предложение.',
        level: 'B2',
        part: 'verb',
        phrasal: true,
        collection: 'work'
    }
];
exports.sampleTopics = [
    {
        id: 'present-simple',
        title: 'Present Simple',
        level: 'A1',
        rule: 'Use base verb (add -s/-es for he/she/it) for habits and facts.',
        examples: [
            ['She works in an office.', 'Она работает в офисе.', ['она', 'работает', 'в', 'офисе']],
            ['They drink coffee every morning.', 'Они пьют кофе каждое утро.', ['они', 'пьют', 'кофе', 'каждое', 'утро']]
        ],
        exercises: [
            { sentence: 'He ___ to work by bus every day.' }
        ]
    }
];
function createSampleContentProvider() {
    return (0, content_client_1.createStaticContentProvider)(exports.sampleCards, exports.sampleTopics);
}
function createMockAuthClient(overrides = {}) {
    return {
        getSession: async () => ({ id: 1, name: 'tester' }),
        getAiSettings: async () => ({ source: 'shared', key: null, model: 'gpt-6.1-terra' }),
        saveAiSettings: async () => { },
        getQuota: async () => ({ limit: 500, remaining: 500, resetsAt: null, allowed: true }),
        consumeQuota: async (_id, amount) => ({ limit: 500, remaining: 500 - amount, resetsAt: null, allowed: true }),
        ...overrides
    };
}
async function startTestServer(app) {
    const server = await new Promise(resolve => {
        const s = app.listen(0, '127.0.0.1', () => resolve(s));
    });
    const addr = server.address();
    return {
        baseUrl: `http://127.0.0.1:${addr.port}`,
        close: () => new Promise(resolve => server.close(() => resolve()))
    };
}
//# sourceMappingURL=fixtures.js.map