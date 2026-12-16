"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
const strict_1 = __importDefault(require("node:assert/strict"));
const node_test_1 = require("node:test");
const custom_ai_1 = require("../src/custom-ai");
const deck_1 = require("../src/deck");
const glosses_1 = require("../src/glosses");
const phrasal_1 = require("../src/phrasal");
const fixtures_1 = require("./fixtures");
const isRu = (v, lim) => typeof v === 'string' && v.trim().length > 0 && v.length <= lim && /\p{Script=Cyrillic}/u.test(v);
(0, node_test_1.test)('resolveGlosses accepts exact positional arrays', () => {
    const out = (0, glosses_1.resolveGlosses)('The manager  the meeting.', ['артикль', 'менеджер', 'артикль', 'встречу'], isRu);
    strict_1.default.deepEqual(out, ['артикль', 'менеджер', 'артикль', 'встречу']);
});
(0, node_test_1.test)('resolveGlosses resolves object maps with common function-word fallbacks', () => {
    const out = (0, glosses_1.resolveGlosses)('The manager  the meeting because of rain.', {
        manager: 'менеджер',
        meeting: 'встречу',
        rain: 'дождя'
    }, isRu);
    strict_1.default.deepEqual(out, ['артикль', 'менеджер', 'артикль', 'встречу', 'потому что', 'из / о', 'дождя']);
});
(0, node_test_1.test)('resolveGlosses rejects object maps missing content words', () => {
    const out = (0, glosses_1.resolveGlosses)('The manager  the meeting.', {
        manager: 'менеджер'
    }, isRu);
    strict_1.default.equal(out, undefined);
});
const cardsMap = new Map(fixtures_1.sampleCards.map(c => [c.id, c]));
const phrasals = fixtures_1.sampleCards.filter(c => c.phrasal);
function checkPairs(card, english) {
    const options = card.options;
    const optionTranslations = card.optionTranslations;
    strict_1.default.equal(options[0], card.right);
    strict_1.default.equal(english[0], card.word);
    strict_1.default.equal(new Set(english).size, 4);
    strict_1.default.equal(new Set(options).size, 4);
    for (let i = 1; i < 4; i++) {
        strict_1.default.equal(optionTranslations[i], english[i]);
        strict_1.default.ok(phrasals.some(peer => peer.word === english[i] && peer.right === options[i]));
    }
}
const modelCard = {
    word: 'brush off',
    sentence: 'Please [brush off] the criticism.',
    right: 'отмахнуться',
    translation: 'Пожалуйста, отмахнись от критики.',
    glosses: ['пожалуйста', 'артикль', 'критика'],
    wrongRu: ['плыть', 'стоять', 'прыгать'],
    wrongRuEn: ['swim', 'stand', 'jump'],
    wrongEn: ['swim', 'stand', 'jump'],
    wrongEnRu: ['плыть', 'стоять', 'прыгать']
};
(0, node_test_1.test)('the phrasal deck replaces ordinary model alternatives with verified pairs', () => {
    const spec = (0, deck_1.deckSpec)({ part: 'phrasal', count: 1, level: 'B1', history: [] }, cardsMap);
    strict_1.default.ok(spec);
    const out = spec.validate({ cards: [modelCard] });
    strict_1.default.ok(out);
    const result = out.cards[0];
    strict_1.default.equal(result.phrasal, true);
    checkPairs(result, result.reverseOptions);
    strict_1.default.deepEqual(result.reverseTranslations, result.options);
});
(0, node_test_1.test)('a partially valid batch returns distinct accepted cards without changing subsequent validation', () => {
    const deck = (0, deck_1.deckSpec)({ part: 'phrasal', count: 6, level: 'B1', history: [] }, cardsMap);
    strict_1.default.ok(deck);
    const response = { cards: [modelCard, {}, modelCard] };
    strict_1.default.deepEqual(deck.validate(response)?.cards.map(card => card.word), ['brush off']);
    strict_1.default.deepEqual(deck.validate(response)?.cards.map(card => card.word), ['brush off']);
    strict_1.default.equal(deck.validate({ cards: [{}] }), undefined);
});
(0, node_test_1.test)('three-word phrasal targets in mixed decks can omit distractors, and a one-word phrasal target is rejected', () => {
    const word = 'put up with';
    const card = {
        ...modelCard,
        word,
        right: 'мириться с',
        phrasal: true,
        sentence: 'We [put up with] delays.',
        translation: 'Мы миримся с задержками.',
        glosses: ['мы', 'задержки'],
        wrongEn: undefined
    };
    const allSpec = (0, deck_1.deckSpec)({ part: 'all', count: 1, level: 'B1', history: [] }, cardsMap);
    strict_1.default.ok(allSpec);
    const out = allSpec.validate({ cards: [card] });
    strict_1.default.ok(out);
    checkPairs(out.cards[0], out.cards[0].reverseOptions);
    const phrasalOnly = (0, deck_1.deckSpec)({ part: 'phrasal', count: 1, level: 'B1', history: [] }, cardsMap);
    strict_1.default.ok(phrasalOnly);
    strict_1.default.equal(phrasalOnly.validate({ cards: [{ ...modelCard, word: 'hurry', sentence: 'Please [hurry] the discussion.' }] }), undefined);
    strict_1.default.equal((0, phrasal_1.looksPhrasal)('put up with'), true);
    strict_1.default.equal((0, phrasal_1.looksPhrasal)('hurry'), false);
    strict_1.default.ok((0, phrasal_1.phrasalOptions)({ word: 'brush off', right: 'отмахнуться', sentence: 'x', translation: 'y', level: 'B1' }, fixtures_1.sampleCards));
});
(0, node_test_1.test)('customConfig enforces HTTPS, no port/auth/query, valid hostname, and normalizes paths', () => {
    strict_1.default.equal((0, custom_ai_1.customConfig)({ format: 'openai', endpoint: 'http://api.example.com/v1', model: 'gpt', key: 'k' }), undefined);
    strict_1.default.equal((0, custom_ai_1.customConfig)({ format: 'openai', endpoint: 'https://127.0.0.1/v1', model: 'gpt', key: 'k' }), undefined);
    strict_1.default.equal((0, custom_ai_1.customConfig)({ format: 'openai', endpoint: 'https://api.example.com:8443/v1', model: 'gpt', key: 'k' }), undefined);
    const openai = (0, custom_ai_1.customConfig)({ format: 'openai', endpoint: 'https://api.example.com', model: 'gpt-4o', key: 'sk-123' });
    strict_1.default.equal(openai?.url.toString(), 'https://api.example.com/v1/chat/completions');
    const anthropic = (0, custom_ai_1.customConfig)({ format: 'anthropic', endpoint: 'https://api.anthropic.com/v1', model: 'claude', key: 'sk-ant' });
    strict_1.default.equal(anthropic?.url.toString(), 'https://api.anthropic.com/v1/messages');
});
//# sourceMappingURL=glosses-and-phrasal.test.js.map