import { shuffle } from '@/shared/lib';
import type {
  ThinkingData,
  ThinkingEn2En,
  ThinkingFrame,
  ThinkingLevelFilter,
  ThinkingMode,
  ThinkingSessionState,
  ThinkingSituation,
} from '@/shared/types';

export const thinkingLevels = ['A2', 'B1', 'B2', 'C1'] as const;

export const thinkingLevelLabels = new Map<ThinkingLevelFilter, string>([
  ['all-levels', 'Все уровни'],
  ...thinkingLevels.map((l): [ThinkingLevelFilter, string] => [l, l]),
]);

export const thinkingModes = new Map<ThinkingMode, { label: string; sub: string }>([
  ['en2en', { label: 'Без перевода', sub: 'EN → EN' }],
  ['situation', { label: 'Ситуация → Фраза', sub: 'Речь' }],
  ['frame', { label: 'Фреймы и перефраз', sub: 'Конструкции' }],
]);

export function thinkingPool(
  data: ThinkingData,
  mode: ThinkingMode
): (ThinkingEn2En | ThinkingSituation | ThinkingFrame)[] {
  const list = mode === 'en2en' ? data.en2en : mode === 'situation' ? data.situations : data.frames;
  return Array.isArray(list) ? list : [];
}

export function isThinkingDone(thinkingDone: Record<string, number>, id: string): boolean {
  return Boolean(thinkingDone && thinkingDone[id]);
}

export function buildThinkingSession(
  data: ThinkingData,
  mode: ThinkingMode,
  level: ThinkingLevelFilter,
  thinkingDone: Record<string, number>
): ThinkingSessionState {
  const pool = thinkingPool(data, mode).filter((item) => level === 'all-levels' || item.level === level);
  const unseen = shuffle(pool.filter((item) => !isThinkingDone(thinkingDone, item.id)));
  const seen = shuffle(pool.filter((item) => isThinkingDone(thinkingDone, item.id)));
  const limit = mode === 'en2en' ? 10 : 8;
  const items = [...unseen, ...seen].slice(0, limit);
  const layouts: Record<string, number[]> = {};
  for (const item of items) {
    if (mode === 'en2en') layouts[item.id] = shuffle([0, 1, 2, 3]);
  }
  return {
    mode,
    level,
    items,
    pos: 0,
    answers: {},
    responses: {},
    assessments: {},
    layouts,
    chunksOpen: {},
    sourceRuOpen: {},
    revealed: {},
    evaluations: {},
    evalErrors: {},
    counted: {},
  };
}
