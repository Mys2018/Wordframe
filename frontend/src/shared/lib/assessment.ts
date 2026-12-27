import type { Assessment, WordCard } from '@/shared/types';
import { normalizeTranslation, translationMeanings } from './normalize';

export interface AliasSense {
  ru?: string[];
  en?: string[];
  other?: string[];
}

export const translationAliases = new Map<string, AliasSense>([
  ['look after|присмотреть за', { ru: ['позаботиться о', 'позаботиться об', 'присматривать за'], en: ['take care of', 'care for'] }],
  ['put off|отложить', { ru: ['перенести', 'отсрочить'], en: ['postpone', 'delay'] }],
  ['choose|выбрать', { ru: ['выбирать'], en: ['select'] }],
  ['fix|починить', { ru: ['отремонтировать'], en: ['repair'] }],
  ['repair|починить', { ru: ['отремонтировать'], en: ['fix'] }],
  ['easy|легкий', { ru: ['простой', 'несложный'] }],
  ['give up|сдаваться', { ru: ['сдаться', 'опустить руки'] }],
  ['take off|снимать', { ru: ['снять'], other: ['взлететь', 'взлетать'] }],
  ['pick up|заберем', { ru: ['подберём', 'заедем за'], other: ['поднять', 'поднимать'] }],
  ['apply|подать заявку', { ru: ['подать заявление', 'податься', 'подать документы'], other: ['распространяются', 'применяться', 'наносить'] }],
  ['apply|распространяются', { ru: ['действуют', 'применяются', 'относятся'], other: ['подать заявку', 'подать заявление', 'наносить'] }],
  ['undermine|подрывают', { ru: ['подрывать', 'подорвать'] }],
  ['undermine|подорвать', { ru: ['подрывать', 'ослабить'] }],
  ['address|заняться решением', { ru: ['решить', 'заняться проблемой'] }],
  ['address|решить', { ru: ['заняться решением', 'устранить'] }],
  ['commitment|преданность', { ru: ['приверженность'] }],
  ['commitment|приверженность', { ru: ['преданность'] }],
  ['alleviate|облегчить', { ru: ['облегчать', 'смягчить', 'смягчать'] }],
  ['alleviate|облегчать', { ru: ['облегчить', 'смягчить'] }],
]);

export function buildKnownWordsSet(words: WordCard[]): Set<string> {
  return new Set(
    words.flatMap((w) => {
      const texts = [w.word, w.right, w.sentence, w.translation];
      if (w.contexts?.length) {
        for (const ctx of w.contexts) {
          texts.push(ctx.sentence, ctx.translation);
        }
      }
      return normalizeTranslation(texts.filter(Boolean).join(' ')).match(/[a-z]+|[а-я]+/gu) ?? [];
    })
  );
}

export function isMinorTypo(entered: string, expected: string, knownWords?: Set<string>): boolean {
  const actual = entered.split(' ');
  const target = expected.split(' ');
  if (actual.length !== target.length) return false;
  const differences = target.map((_, index) => index).filter((index) => actual[index] !== target[index]);
  if (differences.length !== 1) return false;
  let a = actual[differences[0]];
  let b = target[differences[0]];
  if (b.length < 5 || !((/^[a-z]+$/.test(a) && /^[a-z]+$/.test(b)) || (/^[а-я]+$/u.test(a) && /^[а-я]+$/u.test(b)))) {
    return false;
  }
  if (knownWords?.has(a) || Math.abs(a.length - b.length) > 1) return false;
  if (a.length > b.length) [a, b] = [b, a];
  let i = 0;
  while (i < a.length && a[i] === b[i]) i++;
  if (a.length !== b.length) return a.slice(i) === b.slice(i + 1);
  return a.slice(i + 1) === b.slice(i + 1) || (a[i] === b[i + 1] && a[i + 1] === b[i] && a.slice(i + 2) === b.slice(i + 2));
}

export function assessTranslation(
  card: Pick<WordCard, 'id' | 'word' | 'right'>,
  response: string,
  reverse: boolean,
  customAliases: Record<string, string[]> = {},
  knownWords?: Set<string>
): Assessment {
  const entered = normalizeTranslation(response);
  const meanings = translationMeanings(card.right);
  const expected = reverse ? [card.word] : meanings;
  if (expected.some((value) => normalizeTranslation(value) === entered)) return { kind: 'exact' };
  const word = normalizeTranslation(card.word);
  const senses = meanings.map((meaning) => translationAliases.get(`${word}|${normalizeTranslation(meaning)}`)).filter(Boolean) as AliasSense[];
  const aliases = senses.flatMap((sense) => (reverse ? sense.en : sense.ru) ?? []);
  if (aliases.some((value) => normalizeTranslation(value) === entered)) return { kind: 'alias' };
  const custom = (customAliases[`${reverse ? 'en:' : 'ru:'}${card.id}`] ?? []).filter(Boolean);
  if (custom.some((value) => normalizeTranslation(value) === entered)) return { kind: 'alias' };
  if (!reverse && senses.some((sense) => sense.other?.some((value) => normalizeTranslation(value) === entered))) {
    return { kind: 'other-sense' };
  }
  const candidates = new Map([...expected, ...aliases].map((value) => [normalizeTranslation(value), value]));
  const typo = [...candidates].filter(([value]) => isMinorTypo(entered, value, knownWords));
  return typo.length === 1 ? { kind: 'typo', expected: typo[0][1] } : { kind: 'wrong' };
}
