import { describe, expect, it } from 'vitest';
import { DEFAULT_APP_STATE } from '@/entities/user';
import type { AppState } from '@/shared/types';
import {
  applyLearningProgress,
  computeAnswerXp,
  DAILY_GOAL_BONUS_XP,
  evaluateAchievements,
  evaluateDailyQuests,
  getRankProgress,
} from './index';

function makeState(overrides: Partial<AppState> = {}): AppState {
  return { ...DEFAULT_APP_STATE, ...overrides };
}

describe('gamification entity', () => {
  it('computes rank progression and prestige tiers cleanly', () => {
    const start = getRankProgress(0);
    expect(start.level).toBe(1);
    expect(start.title).toBe('Новичок');
    expect(start.progressPct).toBe(0);
    expect(start.xpToNext).toBe(100);

    const mid = getRankProgress(300);
    expect(mid.level).toBe(3);
    expect(mid.title).toBe('Практик');
    expect(mid.xpToNext).toBe(200);

    const prestige = getRankProgress(8700);
    expect(prestige.level).toBe(11);
    expect(prestige.title).toBe('Носитель духа');
    expect(prestige.xpToNext).toBe(1800);
  });

  it('scales answer XP with combo up to +10 bonus', () => {
    expect(computeAnswerXp(1)).toBe(10);
    expect(computeAnswerXp(2)).toBe(12);
    expect(computeAnswerXp(6)).toBe(20);
    expect(computeAnswerXp(20)).toBe(20);
  });

  it('updates combo, daily goal bonus, and unlocks achievements', () => {
    const todayKey = '2026-12-16';
    const base = makeState({
      dailyGoal: 10,
      combo: 9,
      bestCombo: 9,
      days: { [todayKey]: 10 },
      records: { 'A1-0': { n: 10, ok: 10 } },
    });
    const res = applyLearningProgress(base, {
      correct: true,
      todayCountAfter: 10,
      todayKey,
    });
    expect(res.combo).toBe(10);
    expect(res.bestCombo).toBe(10);
    expect(res.goalJustCompleted).toBe(true);
    expect(res.xpEarned).toBe(20 + DAILY_GOAL_BONUS_XP);
    const unlockedIds = res.newlyUnlocked.map((a) => a.id);
    expect(unlockedIds).toContain('first-step');
    expect(unlockedIds).toContain('sharp-mind');

    const wrongRes = applyLearningProgress(
      makeState({ ...base, combo: res.combo, bestCombo: res.bestCombo, dailyMeta: res.dailyMeta }),
      { correct: false, todayCountAfter: 11, todayKey }
    );
    expect(wrongRes.combo).toBe(0);
    expect(wrongRes.bestCombo).toBe(10);
    expect(wrongRes.xpEarned).toBe(0);
  });

  it('evaluates daily quests and custom/mastered achievements', () => {
    const todayKey = '2026-12-16';
    const st = makeState({
      dailyGoal: 10,
      days: { [todayKey]: 10 },
      dailyMeta: { date: todayKey, correct: 6, maxCombo: 5, thinking: 1, goalBonusClaimed: true },
      customCards: [
        {
          id: 'custom-word-1',
          level: 'B1',
          part: 'noun',
          word: 'spark',
          right: 'искра',
          options: ['искра', 'огонь', 'свет', 'тень'],
          sentence: 'A [spark] started it.',
          translation: 'Искра начала это.',
        },
      ],
      saved: Array.from({ length: 15 }, (_, i) => `A1-${i}`),
    });

    const quests = evaluateDailyQuests(st, todayKey);
    expect(quests).toHaveLength(3);
    expect(quests.every((q) => q.done)).toBe(true);

    const { unlockedIds } = evaluateAchievements(st);
    expect(unlockedIds).toContain('author');
    expect(unlockedIds).toContain('collector');
  });
});
