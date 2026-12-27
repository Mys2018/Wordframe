import { describe, expect, it } from 'vitest';
import { buildCsvExport, parseDelimitedLine, parseImportRows } from './csv';
import type { WordCard } from '@/shared/types';

describe('csv export and import helpers', () => {
  it('handles quoted cells and escaped double quotes', () => {
    expect(parseDelimitedLine('"hello; ""world""";привет;a;b', ';')).toEqual([
      'hello; "world"',
      'привет',
      'a',
      'b',
    ]);
  });

  it('exports Casualties Unknown cards without sentence field cleanly and round-trips CSV', () => {
    const cuCard: WordCard = {
      id: 'cu-dressing',
      level: 'B1',
      part: 'noun',
      collection: 'Casualties Unknown',
      word: 'dressing',
      right: 'раневая повязка',
      options: ['раневая повязка', 'а', 'б', 'в'],
      sentence: undefined as unknown as string,
      translation: undefined as unknown as string,
      contexts: [
        {
          sentence: 'A [dressing] in the med-kit can slow bleeding; fast.',
          translation: 'Повязка в аптечке замедляет кровотечение.',
        },
      ],
    };

    const csv = buildCsvExport([cuCard], { 'cu-dressing': ['медицина', 'игра'] });
    expect(csv).toContain('word;translation;sentence;sentence_translation;level;tags');
    expect(csv).toContain('dressing');
    expect(csv).not.toContain('[');

    const parsed = parseImportRows(csv);
    expect(parsed).toHaveLength(1);
    expect(parsed[0]).toEqual({
      word: 'dressing',
      right: 'раневая повязка',
      sentence: 'A dressing in the med-kit can slow bleeding; fast.',
      translation: 'Повязка в аптечке замедляет кровотечение.',
      level: 'B1',
      tags: ['медицина', 'игра'],
    });
  });

  it('skips header rows and allows ampersand while blocking angle brackets', () => {
    const raw = [
      'word;translation',
      'R&D;исследования и разработка;Our [R&D] team rocks.;Наша команда.;B2;work',
      '<script>;bad;bad;bad;A1;x',
    ].join('\n');
    const parsed = parseImportRows(raw);
    expect(parsed).toHaveLength(1);
    expect(parsed[0].word).toBe('R&D');
  });
});
