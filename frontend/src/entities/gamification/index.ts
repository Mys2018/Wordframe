import { calendarDay, computeStreaks, day } from '@/shared/lib';
import type { AppState, DailyMeta, WordCard } from '@/shared/types';
import type { IconName } from '@/shared/ui';

export interface RankTier {
  level: number;
  title: string;
  minXp: number;
}

export const RANKS: readonly RankTier[] = [
  { level: 1, title: 'Новичок', minXp: 0 },
  { level: 2, title: 'Собеседник', minXp: 100 },
  { level: 3, title: 'Практик', minXp: 250 },
  { level: 4, title: 'Знаток', minXp: 500 },
  { level: 5, title: 'Стилист', minXp: 900 },
  { level: 6, title: 'Полиглот', minXp: 1500 },
  { level: 7, title: 'Мастер слова', minXp: 2300 },
  { level: 8, title: 'Виртуоз', minXp: 3400 },
  { level: 9, title: 'Хранитель языка', minXp: 4800 },
  { level: 10, title: 'Носитель духа', minXp: 6500 },
];

export const DAILY_GOAL_BONUS_XP = 30;
export const THINKING_BASE_XP = 15;
export const STREAK_FREEZE_COST = 150;
export const MAX_STREAK_FREEZES = 2;

export interface RankProgress {
  level: number;
  title: string;
  currentXp: number;
  levelStartXp: number;
  nextLevelXp: number;
  progressPct: number;
  xpToNext: number;
}

export function getRankProgress(rawXp: number): RankProgress {
  const currentXp = Math.max(0, Math.floor(Number.isFinite(rawXp) ? rawXp : 0));
  const lastTier = RANKS[RANKS.length - 1];
  if (currentXp >= lastTier.minXp) {
    const extraLevels = Math.floor((currentXp - lastTier.minXp) / 2000);
    const level = lastTier.level + extraLevels;
    const levelStartXp = lastTier.minXp + extraLevels * 2000;
    const nextLevelXp = levelStartXp + 2000;
    const xpToNext = nextLevelXp - currentXp;
    const progressPct = Math.min(100, Math.round(((currentXp - levelStartXp) / 2000) * 100));
    return {
      level,
      title: lastTier.title,
      currentXp,
      levelStartXp,
      nextLevelXp,
      progressPct,
      xpToNext,
    };
  }

  let idx = 0;
  for (let i = RANKS.length - 1; i >= 0; i--) {
    if (currentXp >= RANKS[i].minXp) {
      idx = i;
      break;
    }
  }
  const tier = RANKS[idx];
  const next = RANKS[idx + 1];
  const span = Math.max(1, next.minXp - tier.minXp);
  const progressPct = Math.min(100, Math.round(((currentXp - tier.minXp) / span) * 100));
  return {
    level: tier.level,
    title: tier.title,
    currentXp,
    levelStartXp: tier.minXp,
    nextLevelXp: next.minXp,
    progressPct,
    xpToNext: Math.max(0, next.minXp - currentXp),
  };
}

export function computeAnswerXp(comboAfterAnswer: number): number {
  const bonus = Math.min(10, Math.max(0, comboAfterAnswer - 1) * 2);
  return 10 + bonus;
}

export function estimateBaselineXp(state: Pick<AppState, 'records' | 'thinkingDone'>): number {
  const totalOk = Object.values(state.records || {}).reduce((sum, rec) => sum + (rec?.ok || 0), 0);
  const thinkingCount = Object.keys(state.thinkingDone || {}).length;
  return totalOk * 10 + thinkingCount * THINKING_BASE_XP;
}

export interface AchievementContext {
  totalAnswers: number;
  bestCombo: number;
  bestStreak: number;
  savedCount: number;
  customCount: number;
  thinkingCount: number;
  masteredCount: number;
}

export interface AchievementDef {
  id: string;
  title: string;
  desc: string;
  icon: IconName;
  check: (ctx: AchievementContext) => boolean;
}

export const ACHIEVEMENTS: readonly AchievementDef[] = [
  {
    id: 'first-step',
    title: 'Первый шаг',
    desc: 'Сделай 10 ответов в тренажёре',
    icon: 'check',
    check: (ctx) => ctx.totalAnswers >= 10,
  },
  {
    id: 'century',
    title: 'Сотня',
    desc: 'Сделай 100 ответов в тренажёре',
    icon: 'chart',
    check: (ctx) => ctx.totalAnswers >= 100,
  },
  {
    id: 'sharp-mind',
    title: 'Без промаха',
    desc: 'Набери серию из 10 верных ответов подряд',
    icon: 'flame',
    check: (ctx) => ctx.bestCombo >= 10,
  },
  {
    id: 'unstoppable',
    title: 'В потоке',
    desc: 'Набери серию из 25 верных ответов подряд',
    icon: 'spark',
    check: (ctx) => ctx.bestCombo >= 25,
  },
  {
    id: 'streak-3',
    title: 'Ритм',
    desc: 'Занимайся 3 дня подряд',
    icon: 'repeat',
    check: (ctx) => ctx.bestStreak >= 3,
  },
  {
    id: 'streak-7',
    title: 'Неделя силы',
    desc: 'Занимайся 7 дней подряд',
    icon: 'trophy',
    check: (ctx) => ctx.bestStreak >= 7,
  },
  {
    id: 'collector',
    title: 'Коллекционер',
    desc: 'Сохрани 15 слов в «Мой словарь»',
    icon: 'save',
    check: (ctx) => ctx.savedCount >= 15,
  },
  {
    id: 'author',
    title: 'Свой словарь',
    desc: 'Добавь первую собственную карточку',
    icon: 'plus',
    check: (ctx) => ctx.customCount >= 1,
  },
  {
    id: 'thinker',
    title: 'Без перевода',
    desc: 'Пройди 10 карточек в «Мышлении»',
    icon: 'brain',
    check: (ctx) => ctx.thinkingCount >= 10,
  },
  {
    id: 'master-25',
    title: 'Уверенный запас',
    desc: 'Закрепи 25 слов в интервальном повторении',
    icon: 'goal',
    check: (ctx) => ctx.masteredCount >= 25,
  },
];

export function evaluateAchievements(
  state: AppState,
  bank?: Map<string, WordCard>,
  today = calendarDay()
): { list: Array<AchievementDef & { unlocked: boolean }>; unlockedIds: string[] } {
  const recordsEntries = Object.entries(state.records || {});
  const totalAnswers = recordsEntries.reduce((sum, [, r]) => sum + (r?.n || 0), 0);
  const masteredCount = recordsEntries.filter(
    ([id, r]) => (!bank || bank.has(id)) && (r?.reviewStage || 0) >= 4
  ).length;
  const streaks = computeStreaks(state.days || {}, today, state.frozenDays || []);
  const ctx: AchievementContext = {
    totalAnswers,
    bestCombo: state.bestCombo || 0,
    bestStreak: streaks.best,
    savedCount: (state.saved || []).length,
    customCount: (state.customCards || []).length,
    thinkingCount: Object.keys(state.thinkingDone || {}).length,
    masteredCount,
  };

  const savedSet = new Set(state.unlockedAchievements || []);
  const list = ACHIEVEMENTS.map((ach) => ({
    ...ach,
    unlocked: savedSet.has(ach.id) || ach.check(ctx),
  }));
  const unlockedIds = list.filter((a) => a.unlocked).map((a) => a.id);
  return { list, unlockedIds };
}

export interface DailyQuest {
  id: string;
  title: string;
  current: number;
  target: number;
  done: boolean;
  rewardLabel?: string;
}

export function normalizeDailyMeta(meta: DailyMeta | undefined, todayKey = day()): DailyMeta {
  if (!meta || meta.date !== todayKey) {
    return { date: todayKey, correct: 0, maxCombo: 0, thinking: 0, goalBonusClaimed: false };
  }
  return {
    date: todayKey,
    correct: Math.max(0, Math.floor(meta.correct || 0)),
    maxCombo: Math.max(0, Math.floor(meta.maxCombo || 0)),
    thinking: Math.max(0, Math.floor(meta.thinking || 0)),
    goalBonusClaimed: Boolean(meta.goalBonusClaimed),
  };
}

export function evaluateDailyQuests(state: AppState, todayKey = day()): DailyQuest[] {
  const goal = state.dailyGoal || 10;
  const todayCount = state.days?.[todayKey] || 0;
  const meta = normalizeDailyMeta(state.dailyMeta, todayKey);
  return [
    {
      id: 'daily-goal',
      title: 'Дневная норма',
      current: Math.min(todayCount, goal),
      target: goal,
      done: todayCount >= goal,
      rewardLabel: `+${DAILY_GOAL_BONUS_XP} XP`,
    },
    {
      id: 'combo-5',
      title: 'Точная серия (5 подряд)',
      current: Math.min(meta.maxCombo, 5),
      target: 5,
      done: meta.maxCombo >= 5,
    },
    {
      id: 'thinking-1',
      title: 'Разминка в «Мышлении»',
      current: Math.min(meta.thinking, 1),
      target: 1,
      done: meta.thinking >= 1,
    },
  ];
}

export interface ProgressMutationOptions {
  correct: boolean;
  skipped?: boolean;
  isThinking?: boolean;
  score?: number;
  todayCountAfter: number;
  todayKey?: string;
  bank?: Map<string, WordCard>;
}

export interface ProgressMutationResult {
  xp: number;
  xpEarned: number;
  combo: number;
  bestCombo: number;
  dailyMeta: DailyMeta;
  unlockedAchievements: string[];
  newlyUnlocked: AchievementDef[];
  goalJustCompleted: boolean;
}

export function applyLearningProgress(
  prev: AppState,
  opts: ProgressMutationOptions
): ProgressMutationResult {
  const todayKey = opts.todayKey ?? day();
  const meta = normalizeDailyMeta(prev.dailyMeta, todayKey);
  const goal = prev.dailyGoal || 10;

  let combo = prev.combo || 0;
  let bestCombo = prev.bestCombo || 0;
  let xpEarned = 0;

  if (opts.isThinking) {
    meta.thinking += 1;
    if (opts.correct) {
      combo += 1;
      bestCombo = Math.max(bestCombo, combo);
      meta.correct += 1;
      meta.maxCombo = Math.max(meta.maxCombo, combo);
    }
    xpEarned =
      typeof opts.score === 'number' && Number.isFinite(opts.score)
        ? THINKING_BASE_XP + Math.max(0, Math.min(5, opts.score)) * 2
        : 12;
  } else if (opts.skipped) {
    // Skip leaves combo intact and grants no XP
  } else if (opts.correct) {
    combo += 1;
    bestCombo = Math.max(bestCombo, combo);
    meta.correct += 1;
    meta.maxCombo = Math.max(meta.maxCombo, combo);
    xpEarned = computeAnswerXp(combo);
  } else {
    combo = 0;
  }

  let goalJustCompleted = false;
  if (!meta.goalBonusClaimed && opts.todayCountAfter >= goal) {
    meta.goalBonusClaimed = true;
    xpEarned += DAILY_GOAL_BONUS_XP;
    goalJustCompleted = true;
  }

  const nextXp = (prev.xp || 0) + xpEarned;
  const prevUnlocked = new Set(prev.unlockedAchievements || []);
  const previewState: AppState = {
    ...prev,
    xp: nextXp,
    combo,
    bestCombo,
    dailyMeta: meta,
  };
  const { list, unlockedIds } = evaluateAchievements(previewState, opts.bank);
  const newlyUnlocked = list.filter((a) => a.unlocked && !prevUnlocked.has(a.id));

  return {
    xp: nextXp,
    xpEarned,
    combo,
    bestCombo,
    dailyMeta: meta,
    unlockedAchievements: unlockedIds,
    newlyUnlocked,
    goalJustCompleted,
  };
}
