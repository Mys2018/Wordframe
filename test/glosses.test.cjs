const assert = require('node:assert/strict');
const { test } = require('node:test');
const { resolveGlosses } = require('../glosses.cjs');

const isRu = (v, lim) => typeof v === 'string' && v.trim().length > 0 && v.length <= lim && /\p{Script=Cyrillic}/u.test(v);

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
