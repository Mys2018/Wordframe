const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');
const { runInNewContext } = require('node:vm');

const { thinkingData } = require('../dist/thinking.js');

const LEVELS = ['A2', 'B1', 'B2', 'C1'];
const PARTS = ['noun', 'verb', 'adj', 'adv', 'phrasal'];
const CYRILLIC_RE = /[А-Яа-яЁё]/;
const LATIN_RE = /[A-Za-z]/;
const UNSAFE_HTML_RE = /[<>&]/;
const BROKEN_APOSTROPHE_RE = /\b(someone|anyone|everyone|else)\s+s\b|\bo\s+clock\b/i;

function escapeRegex(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function assertCleanString(value, label) {
  assert.equal(typeof value, 'string', `${label} must be a string`);
  assert.ok(value.trim().length > 0, `${label} must be non-empty`);
  assert.equal(value, value.trim(), `${label} must not have leading/trailing whitespace`);
  assert.ok(!UNSAFE_HTML_RE.test(value), `${label} must not contain <, >, or &: ${value}`);
  assert.ok(!BROKEN_APOSTROPHE_RE.test(value), `${label} has a broken apostrophe: ${value}`);
}

function assertEnglish(value, label) {
  assertCleanString(value, label);
  assert.ok(!CYRILLIC_RE.test(value), `${label} must not contain Cyrillic: ${value}`);
  assert.ok(LATIN_RE.test(value), `${label} must contain English letters: ${value}`);
}

function assertRussian(value, label) {
  assertCleanString(value, label);
  assert.ok(CYRILLIC_RE.test(value), `${label} must contain Russian text: ${value}`);
}

test('dist/thinking.js loads cleanly in both Node and browser script context', () => {
  const source = readFileSync(join(__dirname, '../dist/thinking.js'), 'utf8');
  const browserContext = runInNewContext(`${source}\n;({ thinkingData })`);
  assert.ok(browserContext.thinkingData);
  assert.equal(browserContext.thinkingData.en2en.length, thinkingData.en2en.length);
  assert.equal(browserContext.thinkingData.situations.length, thinkingData.situations.length);
  assert.equal(browserContext.thinkingData.frames.length, thinkingData.frames.length);
});

test('thinkingData meets minimum dataset sizes and globally unique IDs', () => {
  assert.ok(Array.isArray(thinkingData.en2en));
  assert.ok(Array.isArray(thinkingData.situations));
  assert.ok(Array.isArray(thinkingData.frames));

  assert.ok(thinkingData.en2en.length >= 60, `Expected >= 60 en2en cards, got ${thinkingData.en2en.length}`);
  assert.ok(thinkingData.situations.length >= 36, `Expected >= 36 situations, got ${thinkingData.situations.length}`);
  assert.ok(thinkingData.frames.length >= 40, `Expected >= 40 frames, got ${thinkingData.frames.length}`);

  const allIds = new Set();
  for (const [section, prefix] of [['en2en', 't-en-'], ['situations', 't-sit-'], ['frames', 't-fr-']]) {
    for (const item of thinkingData[section]) {
      assertCleanString(item.id, `${section} item id`);
      assert.ok(item.id.startsWith(prefix), `${item.id} must start with ${prefix}`);
      assert.ok(!allIds.has(item.id), `Duplicate ID found: ${item.id}`);
      allIds.add(item.id);
    }
  }
});

test('en2en cards pass full schema, level balance, POS coverage, option rules, and leak checks', () => {
  const levelCounts = Object.fromEntries(LEVELS.map(level => [level, 0]));
  const partCounts = Object.fromEntries(PARTS.map(part => [part, 0]));
  const seenWords = new Set();

  for (const card of thinkingData.en2en) {
    const label = `en2en[${card.id}]`;
    assert.ok(LEVELS.includes(card.level), `${label} invalid level: ${card.level}`);
    assert.ok(PARTS.includes(card.part), `${label} invalid part: ${card.part}`);
    levelCounts[card.level] += 1;
    partCounts[card.part] += 1;

    assertEnglish(card.word, `${label}.word`);
    assertEnglish(card.definition, `${label}.definition`);
    assertEnglish(card.clue, `${label}.clue`);
    assertRussian(card.noteRu, `${label}.noteRu`);

    const normalizedWord = card.word.toLowerCase();
    assert.ok(!seenWords.has(normalizedWord), `Duplicate en2en target word: ${card.word}`);
    seenWords.add(normalizedWord);

    const blanks = card.clue.match(/___/g) || [];
    assert.equal(blanks.length, 1, `${label}.clue must contain exactly one ___: ${card.clue}`);

    const leakPattern = new RegExp(`\\b${escapeRegex(card.word)}\\b`, 'i');
    assert.ok(!leakPattern.test(card.definition), `${label}.definition leaks target word "${card.word}": ${card.definition}`);
    assert.ok(!leakPattern.test(card.clue), `${label}.clue leaks target word "${card.word}": ${card.clue}`);

    assert.ok(Array.isArray(card.options), `${label}.options must be an array`);
    assert.equal(card.options.length, 4, `${label}.options must have exactly 4 items`);
    assert.equal(card.options[0], card.word, `${label}.options[0] must equal word`);

    const optionSet = new Set();
    for (let i = 0; i < card.options.length; i += 1) {
      assertEnglish(card.options[i], `${label}.options[${i}]`);
      const lower = card.options[i].toLowerCase();
      assert.ok(!optionSet.has(lower), `${label}.options has duplicate option: ${card.options[i]}`);
      optionSet.add(lower);
    }
  }

  for (const level of LEVELS) {
    assert.ok(levelCounts[level] >= 15, `en2en level ${level} should have >= 15 cards, got ${levelCounts[level]}`);
  }
  for (const part of PARTS) {
    assert.ok(partCounts[part] >= 4, `en2en part ${part} should have >= 4 cards, got ${partCounts[part]}`);
  }
});

test('situations pass full schema, category diversity, level coverage, and language checks', () => {
  const levelCounts = Object.fromEntries(LEVELS.map(level => [level, 0]));
  const categories = new Set();

  for (const item of thinkingData.situations) {
    const label = `situations[${item.id}]`;
    assert.ok(LEVELS.includes(item.level), `${label} invalid level: ${item.level}`);
    levelCounts[item.level] += 1;

    assertRussian(item.category, `${label}.category`);
    assertRussian(item.prompt, `${label}.prompt`);
    assertRussian(item.goal, `${label}.goal`);
    assertRussian(item.thinkTip, `${label}.thinkTip`);
    categories.add(item.category);

    assert.ok(Array.isArray(item.chunks), `${label}.chunks must be an array`);
    assert.ok(item.chunks.length >= 2 && item.chunks.length <= 4, `${label}.chunks must have 2-4 items`);
    const chunkSet = new Set();
    for (let i = 0; i < item.chunks.length; i += 1) {
      assertEnglish(item.chunks[i], `${label}.chunks[${i}]`);
      const lower = item.chunks[i].toLowerCase();
      assert.ok(!chunkSet.has(lower), `${label}.chunks has duplicate: ${item.chunks[i]}`);
      chunkSet.add(lower);
    }

    assert.ok(Array.isArray(item.models), `${label}.models must be an array`);
    assert.equal(item.models.length, 2, `${label}.models must have exactly 2 responses`);
    const modelSet = new Set();
    for (let i = 0; i < item.models.length; i += 1) {
      assertEnglish(item.models[i], `${label}.models[${i}]`);
      const lower = item.models[i].toLowerCase();
      assert.ok(!modelSet.has(lower), `${label}.models has duplicate: ${item.models[i]}`);
      modelSet.add(lower);
    }
  }

  for (const level of LEVELS) {
    assert.ok(levelCounts[level] >= 9, `situations level ${level} should have >= 9 items, got ${levelCounts[level]}`);
  }
  for (const expectedCategory of ['Работа', 'Общение', 'Кафе и сервис', 'Поездки', 'Мнение', 'Повседневность']) {
    assert.ok(categories.has(expectedCategory), `Missing expected situation category: ${expectedCategory}`);
  }
});

test('frames pass full schema, uniqueness, level coverage, and language checks', () => {
  const levelCounts = Object.fromEntries(LEVELS.map(level => [level, 0]));
  const seenFrames = new Set();

  for (const item of thinkingData.frames) {
    const label = `frames[${item.id}]`;
    assert.ok(LEVELS.includes(item.level), `${label} invalid level: ${item.level}`);
    levelCounts[item.level] += 1;

    assertEnglish(item.frame, `${label}.frame`);
    assertRussian(item.frameMeaning, `${label}.frameMeaning`);
    assertEnglish(item.source, `${label}.source`);
    assertRussian(item.sourceRu, `${label}.sourceRu`);
    assertRussian(item.task, `${label}.task`);
    assertRussian(item.thinkTip, `${label}.thinkTip`);

    const normalizedFrame = item.frame.toLowerCase();
    assert.ok(!seenFrames.has(normalizedFrame), `Duplicate frame: ${item.frame}`);
    seenFrames.add(normalizedFrame);

    assert.ok(Array.isArray(item.models), `${label}.models must be an array`);
    assert.equal(item.models.length, 2, `${label}.models must have exactly 2 paraphrases`);
    const modelSet = new Set();
    for (let i = 0; i < item.models.length; i += 1) {
      assertEnglish(item.models[i], `${label}.models[${i}]`);
      assert.notEqual(item.models[i].toLowerCase(), item.source.toLowerCase(), `${label}.models[${i}] must differ from source`);
      const lower = item.models[i].toLowerCase();
      assert.ok(!modelSet.has(lower), `${label}.models has duplicate: ${item.models[i]}`);
      modelSet.add(lower);
    }
  }

  for (const level of LEVELS) {
    assert.ok(levelCounts[level] >= 10, `frames level ${level} should have >= 10 items, got ${levelCounts[level]}`);
  }
});
