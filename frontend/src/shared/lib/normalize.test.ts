import { describe, expect, it } from 'vitest';
import {
  normalizeAnswer,
  normalizeDictation,
  normalizeTranslation,
  translationMeanings,
} from './normalize';

describe('normalize helpers', () => {
  it('normalizes whitespace, apostrophes, and trailing punctuation', () => {
    expect(normalizeAnswer('  Don’t   stop!  ')).toBe("don't stop");
    expect(normalizeAnswer('Yes.')).toBe('yes');
  });

  it('normalizes ё to е and dashes in translations', () => {
    expect(normalizeTranslation('Заберём — быстро')).toBe('заберем - быстро');
  });

  it('normalizes dictation punctuation while preserving internal apostrophes', () => {
    expect(normalizeDictation("I'm ready, 'let's' go!")).toBe("i'm ready let's go");
  });

  it('splits translation meanings on ; / and , except relative clauses', () => {
    expect(translationMeanings('отложить; перенести')).toContain('отложить');
    expect(translationMeanings('отложить; перенести')).toContain('перенести');
    expect(new Set(translationMeanings('дом, который стоит на холме'))).toEqual(
      new Set(['дом, который стоит на холме'])
    );
  });
});
