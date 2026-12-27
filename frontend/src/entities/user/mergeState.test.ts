import { describe, expect, it } from 'vitest';
import { DEFAULT_APP_STATE } from './index';
import { mergeAppStates } from './mergeState';

describe('mergeAppStates', () => {
  it('keeps SRS fields atomically from the newer updatedAt record (preserving forgotten words)', () => {
    const local = {
      ...DEFAULT_APP_STATE,
      records: {
        'A1-0': { n: 5, ok: 3, reviewStage: 0, reviewDue: 101, ease: 2.3, interval: 1, updatedAt: 2000 },
      },
      savedCalques: [
        { id: 'c1', date: '2026-12-27', prompt: 'p', userAnswer: 'a', calque: 'x', native: 'y', resolved: true },
      ],
      frozenDays: ['2026-12-26'],
      streakFreezes: 2,
    };
    const remote = {
      ...DEFAULT_APP_STATE,
      records: {
        'A1-0': { n: 4, ok: 3, reviewStage: 5, reviewDue: 130, ease: 2.65, interval: 30, updatedAt: 1000 },
      },
      savedCalques: [
        { id: 'c1', date: '2026-12-27', prompt: 'p', userAnswer: 'a', calque: 'x', native: 'y', resolved: false },
        { id: 'c2', date: '2026-12-27', prompt: 'p2', userAnswer: 'a2', calque: 'x2', native: 'y2', resolved: false },
      ],
      frozenDays: ['2026-12-25'],
      streakFreezes: 1,
    };

    const merged = mergeAppStates(local, remote);
    expect(merged.records['A1-0'].reviewStage).toBe(0);
    expect(merged.records['A1-0'].reviewDue).toBe(101);
    expect(merged.records['A1-0'].ease).toBe(2.3);
    expect(merged.records['A1-0'].interval).toBe(1);
    expect(merged.savedCalques).toHaveLength(2);
    expect(merged.savedCalques.find((c) => c.id === 'c1')?.resolved).toBe(true);
    expect(merged.frozenDays).toEqual(['2026-12-25', '2026-12-26']);
    expect(merged.streakFreezes).toBe(2);
  });
});
