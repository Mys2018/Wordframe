const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const { join } = require('node:path');
const { test } = require('node:test');
const { runInNewContext } = require('node:vm');
const { deckSpec } = require('../deck.cjs');

const source = name => readFileSync(join(__dirname, '../docs', name + '.js'), 'utf8');
const { words, reverseChoices } = runInNewContext(source('words') + '\n' + source('reverse') + '\n;({words,reverseChoices})');
const cards = new Map(words.map(card => [card.id,card]));
const phrasals = words.filter(card => card.phrasal);

function checkPairs(card, english) {
  assert.equal(card.options[0],card.right);
  assert.equal(english[0],card.word);
  assert.equal(new Set(english).size,4);
  assert.equal(new Set(card.options).size,4);
  for (let i = 1; i < 4; i++) {
    assert.equal(card.optionTranslations[i],english[i]);
    assert.ok(phrasals.some(peer => peer.word === english[i] && peer.right === card.options[i]),
      `${card.word}: ${english[i]} / ${card.options[i]}`);
  }
}

test('all prepared phrasal questions use three matching phrasal-verb distractors in both directions', () => {
  assert.ok(phrasals.length > 3);
  for (const card of phrasals) checkPairs(card,reverseChoices(card.id));
});

test('a completed exercise can recover its earlier answer indices in both languages', () => {
  const card = cards.get('B1-2');
  assert.deepEqual(Array.from(card.legacyOptions),['присмотреть за','поискать','посмотреть на','сфотографировать']);
  assert.deepEqual(Array.from(reverseChoices(card.id,true)),['look after','put off','ran into','check in']);
});

const modelCard = {
  word:'brush off', sentence:'Please [brush off] the criticism.', right:'отмахнуться',
  translation:'Пожалуйста, отмахнись от критики.', glosses:['пожалуйста','артикль','критика'],
  wrongRu:['плыть','стоять','прыгать'], wrongRuEn:['swim','stand','jump'],
  wrongEn:['swim','stand','jump'], wrongEnRu:['плыть','стоять','прыгать']
};
const spec = part => deckSpec({part,count:1,level:'B1',history:[]},cards);

test('the phrasal deck replaces ordinary model alternatives with verified pairs', () => {
  const { cards:[result] } = spec('phrasal').validate({cards:[modelCard]});
  assert.equal(result.phrasal,true);
  checkPairs(result,result.reverseOptions);
  assert.deepEqual(result.reverseTranslations,result.options);
});

test('a partially valid batch returns distinct accepted cards without changing subsequent validation', () => {
  const deck = deckSpec({part:'phrasal',count:6,level:'B1',history:[]},cards);
  const response = {cards:[modelCard, {}, modelCard]};
  assert.deepEqual(deck.validate(response).cards.map(card => card.word), ['brush off']);
  assert.deepEqual(deck.validate(response).cards.map(card => card.word), ['brush off']);
  assert.equal(deck.validate({cards:[{}]}), undefined);
});

test('three-word phrasal targets in mixed decks can omit distractors, and a one-word phrasal target is rejected', () => {
  const word = 'put up with';
  const card = {...modelCard, word, right:'мириться с', phrasal:true, sentence:'We [put up with] delays.',
    translation:'Мы миримся с задержками.',glosses:['мы','задержки'],wrongEn:undefined};
  const { cards:[result] } = spec('all').validate({cards:[card]});
  checkPairs(result,result.reverseOptions);
  assert.equal(spec('phrasal').validate({cards:[{...modelCard,word:'hurry',sentence:'Please [hurry] the discussion.'}]}),undefined);
});
