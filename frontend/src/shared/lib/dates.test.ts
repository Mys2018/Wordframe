import { describe, expect, it } from 'vitest';
import {
  calendarDay,
  computeReviewForecast,
  computeStreaks,
  dayNumberToKey,
  previewReviewIntervals,
  scheduleReview,
  scheduleReviewGrade,
} from './dates';
import type { WordCard, WordRecord } from '@/shared/types';

describe('dates and SRS', () => {
  it('computes current and best streaks accurately', () => {
    const today = calendarDay(new Date(2026, 10, 15));
    const days: Record<string, number> = {
      [dayNumberToKey(today - 10)]: 3,
      [dayNumberToKey(today - 9)]: 4,
      [dayNumberToKey(today - 8)]: 1,
      [dayNumberToKey(today - 7)]: 2,
      [dayNumberToKey(today - 2)]: 1,
      [dayNumberToKey(today - 1)]: 5,
      [dayNumberToKey(today)]: 2,
    };
    expect(computeStreaks(days, today)).toEqual({ current: 3, best: 4 });
  });

  it('advances and resets SRS intervals (legacy boolean wrapper)', () => {
    const rec: WordRecord = { n: 1, ok: 1 };
    scheduleReview(rec, true, 100);
    expect(rec.reviewStage).toBe(1);
    expect(rec.reviewDue).toBe(102);

    scheduleReview(rec, false, 102);
    expect(rec.reviewStage).toBe(0);
    expect(rec.reviewDue).toBe(103);
  });

  it('supports 4-grade adaptive SM-2 scheduling and previews', () => {
    const rec: WordRecord = { n: 1, ok: 1 };
    const preview = previewReviewIntervals(rec);
    expect(preview).toEqual({ 1: 1, 2: 1, 3: 2, 4: 4 });

    scheduleReviewGrade(rec, 3, 100);
    expect(rec.interval).toBe(2);
    expect(rec.reviewDue).toBe(102);

    scheduleReviewGrade(rec, 4, 102);
    expect(rec.interval).toBeGreaterThan(rec.reviewStage!);
    expect(rec.ease).toBeGreaterThan(2.5);
  });

  it('computes 7-day review forecast buckets', () => {
    const bank = new Map<string, WordCard>([
      ['w1', { id: 'w1', level: 'A1', part: 'noun', word: 'a', right: 'а', options: [], sentence: '', translation: '' }],
      ['w2', { id: 'w2', level: 'A1', part: 'noun', word: 'b', right: 'б', options: [], sentence: '', translation: '' }],
      ['w3', { id: 'w3', level: 'A1', part: 'noun', word: 'c', right: 'в', options: [], sentence: '', translation: '' }],
    ]);
    const forecast = computeReviewForecast(
      { w1: { n: 1, ok: 1, reviewDue: 99 }, w2: { n: 1, ok: 1, reviewDue: 101 } },
      ['w3'],
      bank,
      100,
      7
    );
    expect(forecast).toHaveLength(7);
    expect(forecast[0].count).toBe(2); // w1 overdue + w3 saved/new due today
    expect(forecast[1].count).toBe(1); // w2 tomorrow
  });
});
