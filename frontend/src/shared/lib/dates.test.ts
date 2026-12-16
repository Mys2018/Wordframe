import { describe, expect, it } from 'vitest';
import { calendarDay, computeStreaks, dayNumberToKey, scheduleReview } from './dates';
import type { WordRecord } from '@/shared/types';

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

  it('advances and resets SRS intervals', () => {
    const rec: WordRecord = { n: 1, ok: 1 };
    scheduleReview(rec, true, 100);
    expect(rec.reviewStage).toBe(1);
    expect(rec.reviewDue).toBe(102);

    scheduleReview(rec, false, 102);
    expect(rec.reviewStage).toBe(0);
    expect(rec.reviewDue).toBe(103);
  });
});
