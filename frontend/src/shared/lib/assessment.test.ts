import { describe, expect, it } from 'vitest';
import { assessTranslation, isMinorTypo } from './assessment';

describe('assessment', () => {
  const card = {
    id: 'A2-1',
    word: 'take off',
    right: 'снимать',
  };

  it('accepts exact match, alias, and custom alias', () => {
    expect(assessTranslation(card, 'снимать', false)).toEqual({ kind: 'exact' });
    expect(assessTranslation(card, 'снять', false)).toEqual({ kind: 'alias' });
    expect(assessTranslation(card, 'take off', true)).toEqual({ kind: 'exact' });
    expect(
      assessTranslation(card, 'стянуть', false, { 'ru:A2-1': ['стянуть'] })
    ).toEqual({ kind: 'alias' });
  });

  it('detects other-sense in EN->RU mode', () => {
    expect(assessTranslation(card, 'взлететь', false)).toEqual({ kind: 'other-sense' });
  });

  it('tolerates a single minor typo on words of length >= 5 not in knownWords', () => {
    const known = new Set(['снимать', 'другой']);
    expect(isMinorTypo('снимат', 'снимать', known)).toBe(true);
    expect(isMinorTypo('снмиать', 'снимать', known)).toBe(true);
    expect(isMinorTypo('другой', 'снимать', known)).toBe(false);
    expect(assessTranslation(card, 'снимат', false, {}, known)).toEqual({
      kind: 'typo',
      expected: 'снимать',
    });
  });
});
