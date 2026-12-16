import { describe, expect, it } from 'vitest';
import type { WordCard } from '@/shared/types';
import { looksPhrasal, phrasalOptions } from './phrasal';

describe('phrasal helpers', () => {
  it('identifies phrasal verbs and excludes non-phrasal phrases', () => {
    expect(looksPhrasal('give up')).toBe(true);
    expect(looksPhrasal('look forward to')).toBe(true);
    expect(looksPhrasal('the end')).toBe(false);
    expect(looksPhrasal('up to')).toBe(false);
  });

  it('builds 4 distinct phrasal options without family or context collisions', () => {
    const cards: WordCard[] = [
      {
        id: 'p1',
        level: 'B1',
        part: 'verb',
        phrasal: true,
        word: 'give up',
        right: 'сдаваться',
        options: ['сдаваться'],
        sentence: 'Never [give up] on your dream.',
        translation: 'Никогда не сдавайся.',
      },
      {
        id: 'p2',
        level: 'B1',
        part: 'verb',
        phrasal: true,
        word: 'put off',
        right: 'откладывать',
        options: ['откладывать'],
        sentence: 'Do not [put off] the call.',
        translation: 'Не откладывай звонок.',
      },
      {
        id: 'p3',
        level: 'B1',
        part: 'verb',
        phrasal: true,
        word: 'look after',
        right: 'присматривать за',
        options: ['присматривать за'],
        sentence: 'Please [look after] the cat.',
        translation: 'Присмотри за котом.',
      },
      {
        id: 'p4',
        level: 'B1',
        part: 'verb',
        phrasal: true,
        word: 'carry on',
        right: 'продолжать',
        options: ['продолжать'],
        sentence: 'Please [carry on] reading.',
        translation: 'Продолжай читать.',
      },
    ];

    const res = phrasalOptions(cards[0], cards);
    expect(res).toBeDefined();
    expect(res!.options).toHaveLength(4);
    expect(res!.reverseOptions).toHaveLength(4);
    expect(res!.options[0]).toBe('сдаваться');
    expect(res!.reverseOptions[0]).toBe('give up');
  });
});
