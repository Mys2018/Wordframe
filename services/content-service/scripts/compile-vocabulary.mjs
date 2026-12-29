import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const serviceDir = path.resolve(__dirname, '..');
const vocabDir = path.join(serviceDir, 'vocabulary');
const dataDir = path.join(serviceDir, 'data');

const expandedParts = { v: 'verb', n: 'noun', a: 'adj', d: 'adv', p: 'phrasal', pr: 'prep', c: 'conj', dt: 'det' };
const partMetadata = part => (part === 'phrasal' ? { part: 'verb', phrasal: true } : { part });

const RU_VERB_INFINITIVE = {
  'бросил': 'бросить', 'в итоге': 'в итоге оказаться', 'вернёшься': 'вернуться',
  'вложили средства': 'вложить средства', 'возьмёт на себя': 'взять на себя',
  'воплощают': 'воплощать', 'встают': 'вставать', 'входи': 'входить',
  'выделяет': 'выделять', 'вызывают': 'вызывать', 'выключи': 'выключить',
  'вырастают': 'вырастать', 'выходим куда-то': 'выходить куда-то',
  'давай обещание': 'давать обещание', 'даёт': 'давать',
  'ждём с нетерпением': 'ждать с нетерпением', 'живут': 'жить',
  'заберём': 'забрать', 'загрузи': 'загрузить', 'закончил': 'закончить',
  'заметил': 'заметить', 'заполни': 'заполнить', 'знаю': 'знать',
  'израсходовали всё': 'израсходовать всё', 'исключают': 'исключать',
  'ладят': 'ладить', 'любит': 'любить', 'навестили': 'навестить',
  'надень': 'надеть', 'наняли': 'нанять', 'напиши': 'написать',
  'настраивают': 'настраивать', 'наталкиваюсь на': 'наталкиваться на',
  'не забудь': 'не забыть', 'обещаю': 'обещать',
  'обменяемся новостями': 'обменяться новостями', 'обнаружили': 'обнаружить',
  'объясняют': 'объяснять', 'ответь на': 'ответить на', 'ответь': 'ответить',
  'отличают': 'отличать', 'отправились': 'отправиться', 'охватывает': 'охватывать',
  'передай выше': 'передать выше', 'передают': 'передавать',
  'перезвони': 'перезвонить', 'перерабатывают': 'перерабатывать',
  'переработал': 'переработать', 'пересчитай': 'пересчитать',
  'повесь': 'повесить', 'подбадривают': 'подбадривать', 'подкрепляют': 'подкреплять',
  'подняли': 'поднять', 'подожди': 'подождать', 'подразумевают': 'подразумевать',
  'подрывают': 'подрывать', 'подтверждает': 'подтверждать',
  'подтверждают': 'подтверждать', 'покажи': 'показать', 'покрасим': 'покрасить',
  'положи': 'положить', 'поэтапно запустит': 'поэтапно запустить',
  'предложил': 'предложить', 'предполагай': 'предполагать',
  'предпочитаю': 'предпочитать', 'предупредил': 'предупредить',
  'прибывает': 'прибывать', 'признала': 'признать', 'признали': 'признать',
  'принесёт пользу': 'принести пользу', 'продолжай': 'продолжать',
  'проистекают из': 'проистекать из', 'просыпаюсь': 'просыпаться',
  'пьём': 'пить', 'распространяют': 'распространять',
  'распространяются': 'распространяться', 'с трудом пыталась': 'с трудом пытаться',
  'садись': 'садиться', 'сводятся к': 'сводиться к',
  'сделай резервную копию': 'сделать резервную копию', 'сломалась': 'сломаться',
  'случайно встретил': 'случайно встретить', 'слушаю': 'слушать',
  'собрали': 'собрать', 'собрались': 'собраться', 'согласились': 'согласиться',
  'создала': 'создать', 'сосредоточиваются на': 'сосредоточиться на',
  'сотрудничали': 'сотрудничать', 'сохрани': 'сохранить',
  'способствуют': 'способствовать', 'справляешься с': 'справляться с',
  'спроси': 'спросить', 'столкнулись': 'столкнуться',
  'тренировалась': 'тренироваться', 'укрепляют': 'укреплять',
  'упрощают': 'упрощать', 'устраняет': 'устранять',
  'встаю': 'вставать', 'готовим': 'готовить', 'готовлю': 'готовить',
  'дай': 'дать', 'делегируют': 'делегировать', 'доставит': 'доставить',
  'едим': 'есть', 'зависят': 'зависеть', 'запиши': 'записать',
  'звоню': 'звонить', 'играем': 'играть', 'извинился': 'извиниться',
  'начнётся': 'начаться', 'нужно': 'нуждаться', 'останови': 'остановить',
  'отклонил': 'отклонить', 'перенесли': 'перенести', 'посмотри на': 'посмотреть на',
  'постучи': 'постучать', 'принадлежит': 'принадлежать', 'работают': 'работать',
  'решили': 'решить', 'снимают': 'снимать', 'сплю': 'спать',
  'сумел': 'суметь', 'указывают': 'указывать', 'улыбаются': 'улыбаться',
  'хочу': 'хотеть'
};
const EN_PHRASAL_LEMMA = {
  'backs up': 'back up', 'broke down': 'break down', 'gave up': 'give up',
  'ran into': 'run into', 'ran out of': 'run out of'
};
const normalizeRuVerb = value => RU_VERB_INFINITIVE[value] ?? value;

const common = {
  a: 'неопределённый артикль', an: 'неопределённый артикль', the: 'определённый артикль',
  i: 'я', you: 'ты / вы', he: 'он', she: 'она', it: 'это / он / она', we: 'мы', they: 'они',
  me: 'мне / меня', him: 'ему / его', us: 'нам / нас', them: 'им / их', my: 'мой', your: 'твой / ваш',
  his: 'его', her: 'её / ей', its: 'его / её', our: 'наш', their: 'их',
  this: 'этот', that: 'тот / что', these: 'эти', those: 'те', some: 'немного / несколько', any: 'любой / какой-либо',
  is: 'быть · настоящее время', am: 'быть · настоящее время', are: 'быть · настоящее время', was: 'был / была',
  were: 'были', be: 'быть', can: 'мочь', could: 'мог бы', would: 'бы', should: 'стоит', may: 'может',
  might: 'может', must: 'нужно', need: 'нужно', will: 'показатель будущего времени', so: 'поэтому / так',
  have: 'иметь / вспомогательный глагол', has: 'иметь / вспомогательный глагол', had: 'имел / вспомогательный глагол',
  do: 'делать / вспомогательный глагол', does: 'делать / вспомогательный глагол', not: 'не', no: 'нет / никакой',
  cannot: 'не может', and: 'и', or: 'или', but: 'но', because: 'потому что', if: 'если', even: 'даже',
  for: 'для / в течение', on: 'на', in: 'в', at: 'в / у', of: 'связь с последующим словом', to: 'к / частица инфинитива',
  with: 'с', from: 'из / от', by: 'у / с помощью', after: 'после', before: 'перед / до того как',
  during: 'во время', until: 'до / пока не', when: 'когда', while: 'пока', who: 'кто', what: 'что',
  why: 'почему', how: 'как', without: 'без', about: 'о / об', into: 'внутрь / в', over: 'над / через',
  under: 'под', between: 'между', around: 'вокруг', through: 'через', behind: 'за', beside: 'рядом с',
  above: 'над', inside: 'внутри', near: 'возле', across: 'через / напротив', throughout: 'на протяжении',
  against: 'от / против', despite: 'несмотря на', within: 'в пределах', than: 'чем', as: 'как / по мере того как',
  there: 'там / конструкция наличия', here: 'здесь', please: 'пожалуйста', every: 'каждый', each: 'каждый',
  another: 'ещё один', one: 'один', two: 'два', three: 'три', ten: 'десять', twelve: 'двенадцать',
  several: 'несколько', all: 'все', only: 'только', less: 'меньше', more: 'больше', very: 'очень', too: 'слишком',
  still: 'всё ещё', rather: 'скорее', case: 'случай', away: 'вдали', gets: 'становится', half: 'половина',
  put: 'положи', below: 'ниже / под', checked: 'проверил', take: 'брать', prices: 'цены', use: 'использовать', get: 'получить',
  "don't": 'не', "doesn't": 'не', "didn't": 'не', "won't": 'не будет', "can't": 'не может',
  "isn't": 'не является', "aren't": 'не являются', "wasn't": 'не был', "weren't": 'не были',
  "haven't": 'не', "hasn't": 'не', "wouldn't": 'не стал бы', "shouldn't": 'не стоит', "couldn't": 'не мог',
  "it's": 'это', "that's": 'это', "there's": 'есть', "we're": 'мы', "they're": 'они', "you're": 'ты', "i'm": 'я',
  "he's": 'он', "she's": 'она', been: 'был', being: 'будучи', did: 'делал', done: 'сделано',
  going: 'собирающийся', goes: 'идёт', went: 'пошёл', come: 'приходить', came: 'пришёл',
  make: 'делать', made: 'сделал', say: 'сказать', said: 'сказал', says: 'говорит',
  tell: 'рассказать', told: 'сказал', think: 'думать', thought: 'думал', know: 'знать', knew: 'знал',
  see: 'видеть', saw: 'видел', want: 'хотеть', wanted: 'хотел', needed: 'нуждался',
  like: 'любить', liked: 'нравился', work: 'работать', worked: 'работал',
  time: 'время', people: 'люди', way: 'способ', day: 'день', year: 'год', years: 'лет',
  new: 'новый', good: 'хороший', first: 'первый', last: 'последний', long: 'длинный', great: 'отличный',
  big: 'большой', small: 'маленький', old: 'старый', right: 'правый / верный', left: 'левый / оставил',
  high: 'высокий', low: 'низкий', next: 'следующий', early: 'рано', late: 'поздно',
  just: 'просто', also: 'также', then: 'затем', now: 'сейчас', out: 'наружу', up: 'вверх',
  down: 'вниз', off: 'выкл / с', back: 'назад', again: 'снова', always: 'всегда', never: 'никогда',
  often: 'часто', sometimes: 'иногда', usually: 'обычно', already: 'уже', yet: 'пока ещё', soon: 'скоро',
  where: 'где', which: 'который', whose: 'чей', whom: 'кого', however: 'однако', although: 'хотя',
  though: 'хотя', since: 'с тех пор как', unless: 'если не', whether: 'ли', either: 'либо', neither: 'ни',
  most: 'большинство', few: 'мало', little: 'мало / маленький', other: 'другой', both: 'оба', such: 'такой',
  own: 'собственный', same: 'тот же', sure: 'уверен', best: 'лучший', better: 'лучше', worse: 'хуже',
  many: 'много', keep: 'держи', help: 'помоги', got: 'стал / получил', felt: 'чувствовали',
  honest: 'честно говоря', let: 'давай', toward: 'в сторону'
};

function stableRank(value) {
  let hash = 2166136261;
  for (const char of value) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  return hash >>> 0;
}

function phrasalOptions(target, cards) {
  const key = value => value.toLowerCase().replaceAll('ё', 'е').replace(/[^\p{L}]+/gu, ' ').trim();
  const irregular = new Map(Object.entries({
    gave: 'give', given: 'give', ran: 'run', taken: 'take', took: 'take', made: 'make',
    went: 'go', gone: 'go', brought: 'bring', came: 'come', got: 'get', gotten: 'get', woke: 'wake', woken: 'wake'
  }));
  const family = word => key(word).replace(/^[a-z]+/, head =>
    (irregular.get(head) ?? head).replace(/(?:ies|ied)$/, 'y').replace(/(?:ing|ed|s)$/, '').replace(/e$/, ''));
  const meanings = text => text.split(/[,;/]|\s+или\s+/i).map(key).filter(Boolean);
  const seenEn = new Set([family(target.word)]);
  const seenRu = new Set(meanings(target.right));
  const contexts = target.contexts ?? [target];
  const inContext = (field, value) => contexts.some(context => (' ' + key(context[field]) + ' ').includes(' ' + key(value) + ' '));
  const peers = cards.filter(card => card.phrasal).map(card => ({
    card,
    priority: Number(card.level === target.level) * 2 + Number(card.collection === target.collection),
    rank: stableRank(target.word + '|' + card.word)
  })).sort((a, b) => b.priority - a.priority || a.rank - b.rank);
  const en = [target.word];
  const ru = [target.right];
  for (const { card } of peers) {
    const enVal = EN_PHRASAL_LEMMA[card.word] ?? card.word;
    const ruVal = normalizeRuVerb(card.right);
    const english = family(card.word);
    const normalizedEnglish = family(enVal);
    const russian = [...new Set([...meanings(card.right), ...meanings(ruVal)])];
    if (seenEn.has(english) || seenEn.has(normalizedEnglish) || russian.some(value => seenRu.has(value)) ||
      inContext('sentence', card.word) || inContext('sentence', enVal) || russian.some(value => inContext('translation', value))) continue;
    en.push(enVal);
    ru.push(ruVal);
    seenEn.add(english);
    seenEn.add(normalizedEnglish);
    for (const value of russian) seenRu.add(value);
    if (en.length === 4) return { options: ru, reverseOptions: en, optionTranslations: en, reverseTranslations: ru };
  }
}

const wordPattern = /[\p{L}]+(?:'[\p{L}]+)*/gu;
const missing = new Map();
const additions = [];
const additionGlosses = {};

for (const level of ['A1', 'A2', 'B1', 'B2', 'C1']) {
  const lines = fs.readFileSync(path.join(vocabDir, `vocabulary-${level.toLowerCase()}.txt`), 'utf8')
    .split(/\r?\n/)
    .map(line => line.trim())
    .filter(line => line && !line.startsWith('#'));
  for (const line of lines) {
    const [partCode, annotated, translation] = line.split('|');
    const part = expandedParts[partCode];
    const glosses = [];
    let word, right;
    const sentence = annotated.replace(/\[([^=\]]+)=([^\]]+)\]|([a-zé]+(?:'[a-zé]+)*)(?:=([\p{Script=Cyrillic}0-9]+(?:[ -][\p{Script=Cyrillic}0-9]+)*))?/giu,
      (match, target, targetGloss, plain, plainGloss, offset) => {
        if (target) {
          word = target;
          right = targetGloss;
          return '[' + target + ']';
        }
        let value = plainGloss;
        const key = plain.toLowerCase();
        if (!value && key === 'to') {
          const previous = annotated.slice(0, offset);
          value = /(?:need|want|had|have|has|managed|tried|expected|free|aims|offered|asked|stopped|agreed)(?:=[\p{Script=Cyrillic} -]+)? $/iu.test(previous)
            || /^(?:to \[|to [a-z]+=)/i.test(annotated.slice(offset)) ? 'частица инфинитива' : 'к / в / на';
        }
        value ||= common[key];
        if (!value) {
          if (!missing.has(key)) missing.set(key, annotated);
          value = plain;
        }
        glosses.push(value);
        return plain;
      });
    if (!part || !word || !right || !translation || /[\p{Script=Cyrillic}=]/u.test(sentence)
      || (sentence.replace(/\[[^\]]+\]/, '').match(wordPattern) ?? []).length !== glosses.length) {
      throw new Error('Malformed row: ' + line + '\n' + sentence);
    }
    const id = level + '-extra-' + word.toLowerCase().replace(/[^a-z]+/g, '-');
    additions.push({ level, word, sentence, right, translation, ...partMetadata(part), id });
    additionGlosses[sentence] = glosses;
  }
}

if (missing.size) {
  throw new Error([...missing].map(([word, sentence]) => word + ': ' + sentence).join('\n'));
}

for (const card of additions) {
  const isVerbLike = card.part === 'verb' || card.phrasal;
  const alternatives = additions.filter(candidate => candidate.level === card.level && candidate.part === card.part
    && candidate.right !== card.right && !card.translation.toLowerCase().includes(candidate.right.toLowerCase()));
  const start = [...card.word].reduce((total, char) => (total * 31 + char.charCodeAt(0)) >>> 0, 7) % alternatives.length;
  const options = new Set([card.right]);
  for (let i = 0; options.size < 4 && i < alternatives.length; i++) {
    const candidate = alternatives[(start + i) % alternatives.length];
    const value = isVerbLike ? normalizeRuVerb(candidate.right) : candidate.right;
    if (value === card.right || options.has(value) || card.translation.toLowerCase().includes(value.toLowerCase())) continue;
    options.add(value);
  }
  if (options.size !== 4) throw new Error('Insufficient choices: ' + card.word);
  card.options = [...options];
  card.hint = '';
}

const gameCollection = 'Casualties Unknown';
const readGameCards = file => fs.readFileSync(path.join(vocabDir, file), 'utf8').trim().split(/\r?\n/)
  .filter(line => line && !line.startsWith('#')).map(line => {
    const fields = line.split('|');
    const [part, word, right, game, gameTranslation, simple, simpleTranslation, level] = fields;
    const id = 'cu-' + word.toLowerCase().replace(/[^a-z0-9]+/g, '-');
    const contexts = [[game, gameTranslation], [simple, simpleTranslation]].map(([sentence, translation]) => ({ sentence, translation }));
    const targetPattern = /\[([^\[\]]+)\]/g;
    if (fields.length !== 8 || fields.some(field => !field || field !== field.trim() || /[<>&]/.test(field))
      || !['A1', 'A2', 'B1', 'B2'].includes(level) || !['noun', 'adj', 'verb', 'phrasal'].includes(part) || game === simple
      || contexts.some(({ sentence, translation }) => {
        const targets = [...sentence.matchAll(targetPattern)];
        return targets.length !== 1 || /[\[\]\p{Script=Cyrillic}]/u.test(sentence.replace(targetPattern, '$1'))
          || !/\p{Script=Cyrillic}/u.test(translation);
      })) {
      throw new Error('Malformed game vocabulary row: ' + line);
    }
    return { id, level, collection: gameCollection, word, right, contexts, ...partMetadata(part) };
  });

const originalGameCards = readGameCards('vocabulary-casualties-unknown.txt');
const survivalCards = readGameCards('vocabulary-casualties-unknown-survival.txt');
const gameCards = [...originalGameCards, ...survivalCards];
const gameGlosses = new Map(gameCards.filter(card => /^[a-z]+$/.test(card.word)).map(card => [card.word, card.right]));
const glossOverrides = new Map();
const appliedOverrides = new Set();
const glossaryLines = fs.readFileSync(path.join(vocabDir, 'vocabulary-casualties-unknown-glosses.txt'), 'utf8').trim().split(/\r?\n/);

for (const line of glossaryLines) {
  if (!line || line.startsWith('#')) continue;
  const fields = line.split('|');
  const translation = fields.at(-1);
  if (!translation || !/\p{Script=Cyrillic}/u.test(translation)) {
    throw new Error('Missing translation in game glossary: ' + line);
  }
  if (fields.length === 2 && /^[a-z]+(?:'[a-z]+)*$/.test(fields[0])) {
    gameGlosses.set(fields[0], translation);
  } else if (fields.length === 4 && /^[12]$/.test(fields[1])) {
    const key = fields.slice(0, 3).join('|');
    if (glossOverrides.has(key)) throw new Error('Duplicate game glossary override: ' + line);
    glossOverrides.set(key, translation);
  } else {
    throw new Error('Malformed game glossary row: ' + line);
  }
}

for (const card of gameCards) {
  const alternatives = originalGameCards.filter(candidate => candidate.part === card.part && candidate.right !== card.right);
  const start = [...card.id].reduce((total, char) => (total * 31 + char.charCodeAt(0)) >>> 0, 7);
  const options = new Set([card.right]);
  for (let i = 0; options.size < 4 && i < alternatives.length; i++) {
    const { right } = alternatives[(start + i) % alternatives.length];
    if (!card.contexts.some(context => context.translation.toLowerCase().includes(right.toLowerCase()))) options.add(right);
  }
  if (options.size !== 4) throw new Error('Insufficient choices: ' + card.word);
  card.options = [...options];
  for (const [index, context] of card.contexts.entries()) {
    const tokens = context.sentence.replace(/\[[^\]]+\]/, '').match(wordPattern) ?? [];
    context.glosses = tokens.map(token => {
      const word = token.toLowerCase();
      const key = [card.word, index + 1, word].join('|');
      if (glossOverrides.has(key)) appliedOverrides.add(key);
      const translation = glossOverrides.get(key) ?? common[word] ?? gameGlosses.get(word);
      if (!translation) throw new Error('Missing game glossary entry for "' + word + '" in ' + context.sentence);
      return translation;
    });
  }
}

for (const key of glossOverrides.keys()) {
  if (!appliedOverrides.has(key)) throw new Error('Unused game glossary override: ' + key);
}

const currentWords = JSON.parse(fs.readFileSync(path.join(dataDir, 'words.json'), 'utf8'));
const currentGlosses = JSON.parse(fs.readFileSync(path.join(dataDir, 'glosses.json'), 'utf8'));

const baseCards = currentWords.filter(c => !c.id.includes('-extra-') && !c.id.startsWith('cu-'));
const baseGlosses = {};
for (const card of baseCards) {
  if (card.sentence && currentGlosses[card.sentence]) {
    baseGlosses[card.sentence] = currentGlosses[card.sentence];
  }
}

const allCards = [...baseCards, ...additions, ...gameCards];
const phrasalCards = allCards.filter(card => card.phrasal);
for (const card of phrasalCards) {
  const pairs = phrasalOptions(card, phrasalCards);
  if (!pairs) throw new Error('Insufficient phrasal verbs for ' + card.word);
  const rawLegacy = card.legacyOptions ?? card.options;
  const legacyOptions = Array.isArray(rawLegacy)
    ? rawLegacy.map((opt, idx) => (idx === 0 ? opt : normalizeRuVerb(opt)))
    : rawLegacy;
  Object.assign(card, { legacyOptions, options: pairs.options, optionTranslations: pairs.optionTranslations });
}

const ids = new Set();
const levelWords = new Set();
for (const card of allCards) {
  if (ids.has(card.id)) throw new Error('Duplicate card: ' + card.id);
  ids.add(card.id);
  if (card.collection !== gameCollection) {
    const key = `${card.level}|${card.word.toLowerCase()}`;
    if (levelWords.has(key)) {
      console.warn(`Warning: duplicate headword in ${card.level}: "${card.word}" (${card.id})`);
    }
    levelWords.add(key);
  }
}

const nextGlosses = { ...baseGlosses, ...additionGlosses };
fs.writeFileSync(path.join(dataDir, 'words.json'), JSON.stringify(allCards, null, 2) + '\n');
fs.writeFileSync(path.join(dataDir, 'glosses.json'), JSON.stringify(nextGlosses, null, 2) + '\n');
console.log('Compiled cards:', allCards.length, 'glosses:', Object.keys(nextGlosses).length);
