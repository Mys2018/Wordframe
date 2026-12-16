import assert from 'node:assert/strict';
import { test } from 'node:test';
import { customConfig } from '../src/custom-ai';
import { deckSpec } from '../src/deck';
import { resolveGlosses } from '../src/glosses';
import { looksPhrasal, phrasalOptions } from '../src/phrasal';
import { sampleCards } from './fixtures';

const isRu = (v: unknown, lim: number): boolean =>
  typeof v === 'string' && v.trim().length > 0 && v.length <= lim && /\p{Script=Cyrillic}/u.test(v);

test('resolveGlosses accepts exact positional arrays', () => {
  const out = resolveGlosses('The manager  the meeting.', ['артикль', 'менеджер', 'артикль', 'встречу'], isRu);
  assert.deepEqual(out, ['артикль', 'менеджер', 'артикль', 'встречу']);
});

test('resolveGlosses resolves object maps with common function-word fallbacks', () => {
  const out = resolveGlosses('The manager  the meeting because of rain.', {
    manager: 'менеджер',
    meeting: 'встречу',
    rain: 'дождя'
  }, isRu);
  assert.deepEqual(out, ['артикль', 'менеджер', 'артикль', 'встречу', 'потому что', 'из / о', 'дождя']);
});

test('resolveGlosses rejects object maps missing content words', () => {
  const out = resolveGlosses('The manager  the meeting.', {
    manager: 'менеджер'
  }, isRu);
  assert.equal(out, undefined);
});

const cardsMap = new Map(sampleCards.map(c => [c.id, c]));
const phrasals = sampleCards.filter(c => c.phrasal);

function checkPairs(card: Record<string, unknown>, english: string[]) {
  const options = card.options as string[];
  const optionTranslations = card.optionTranslations as string[];
  assert.equal(options[0], card.right);
  assert.equal(english[0], card.word);
  assert.equal(new Set(english).size, 4);
  assert.equal(new Set(options).size, 4);
  for (let i = 1; i < 4; i++) {
    assert.equal(optionTranslations[i], english[i]);
    assert.ok(phrasals.some(peer => peer.word === english[i] && peer.right === options[i]));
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

test('the phrasal deck replaces ordinary model alternatives with verified pairs', () => {
  const spec = deckSpec({ part: 'phrasal', count: 1, level: 'B1', history: [] }, cardsMap);
  assert.ok(spec);
  const out = spec.validate({ cards: [modelCard] });
  assert.ok(out);
  const result = out.cards[0];
  assert.equal(result.phrasal, true);
  checkPairs(result, result.reverseOptions as string[]);
  assert.deepEqual(result.reverseTranslations, result.options);
});

test('a partially valid batch returns distinct accepted cards without changing subsequent validation', () => {
  const deck = deckSpec({ part: 'phrasal', count: 6, level: 'B1', history: [] }, cardsMap);
  assert.ok(deck);
  const response = { cards: [modelCard, {}, modelCard] };
  assert.deepEqual(deck.validate(response)?.cards.map(card => card.word), ['brush off']);
  assert.deepEqual(deck.validate(response)?.cards.map(card => card.word), ['brush off']);
  assert.equal(deck.validate({ cards: [{}] }), undefined);
});

test('three-word phrasal targets in mixed decks can omit distractors, and a one-word phrasal target is rejected', () => {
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
  const allSpec = deckSpec({ part: 'all', count: 1, level: 'B1', history: [] }, cardsMap);
  assert.ok(allSpec);
  const out = allSpec.validate({ cards: [card] });
  assert.ok(out);
  checkPairs(out.cards[0], out.cards[0].reverseOptions as string[]);

  const phrasalOnly = deckSpec({ part: 'phrasal', count: 1, level: 'B1', history: [] }, cardsMap);
  assert.ok(phrasalOnly);
  assert.equal(
    phrasalOnly.validate({ cards: [{ ...modelCard, word: 'hurry', sentence: 'Please [hurry] the discussion.' }] }),
    undefined
  );
  assert.equal(looksPhrasal('put up with'), true);
  assert.equal(looksPhrasal('hurry'), false);
  assert.ok(phrasalOptions({ word: 'brush off', right: 'отмахнуться', sentence: 'x', translation: 'y', level: 'B1' }, sampleCards));
});

test('customConfig enforces HTTPS, no port/auth/query, valid hostname, and normalizes paths', () => {
  assert.equal(customConfig({ format: 'openai', endpoint: 'http://api.example.com/v1', model: 'gpt', key: 'k' }), undefined);
  assert.equal(customConfig({ format: 'openai', endpoint: 'https://127.0.0.1/v1', model: 'gpt', key: 'k' }), undefined);
  assert.equal(customConfig({ format: 'openai', endpoint: 'https://api.example.com:8443/v1', model: 'gpt', key: 'k' }), undefined);

  const openai = customConfig({ format: 'openai', endpoint: 'https://api.example.com', model: 'gpt-4o', key: 'sk-123' });
  assert.equal(openai?.url.toString(), 'https://api.example.com/v1/chat/completions');

  const anthropic = customConfig({ format: 'anthropic', endpoint: 'https://api.anthropic.com/v1', model: 'claude', key: 'sk-ant' });
  assert.equal(anthropic?.url.toString(), 'https://api.anthropic.com/v1/messages');
});
