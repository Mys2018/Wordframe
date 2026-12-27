import type { WordCard, WordRecord } from '@/shared/types';

export type ReviewGrade = 1 | 2 | 3 | 4;

export const reviewIntervals = [2, 4, 7, 14, 30, 60];
export const DEFAULT_EASE = 2.5;
export const MIN_EASE = 1.3;
export const MAX_EASE = 3.0;

export function day(d = new Date()): string {
  return [d.getFullYear(), d.getMonth() + 1, d.getDate()].join('-');
}

export function calendarDay(date = new Date()): number {
  return Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / 86400000;
}

export function dayKeyToDayNumber(key: string): number | null {
  const parts = String(key).split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isInteger(n))) return null;
  return Math.floor(Date.UTC(parts[0], parts[1] - 1, parts[2]) / 86400000);
}

export function dayNumberToKey(dayNum: number): string {
  const d = new Date(dayNum * 86400000);
  return [d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate()].join('-');
}

export function computeStreaks(
  days: Record<string, number>,
  today = calendarDay(),
  frozenDays: string[] = []
): { current: number; best: number } {
  const active = new Set<number>();
  for (const [k, v] of Object.entries(days)) {
    if (v > 0) {
      const n = dayKeyToDayNumber(k);
      if (n !== null) active.add(n);
    }
  }
  if (!active.size) return { current: 0, best: 0 };

  const frozen = new Set<number>();
  for (const k of frozenDays) {
    const n = dayKeyToDayNumber(k);
    if (n !== null) frozen.add(n);
  }

  const bridged = new Set<number>([...active, ...frozen]);
  const sorted = [...bridged].sort((a, b) => a - b);
  let best = 0;
  let runActive = 0;
  let prevDay: number | null = null;
  for (const d of sorted) {
    if (prevDay !== null && d === prevDay + 1) {
      if (active.has(d)) runActive += 1;
    } else {
      runActive = active.has(d) ? 1 : 0;
    }
    if (runActive > best) best = runActive;
    prevDay = d;
  }

  let cursor: number | null = active.has(today)
    ? today
    : active.has(today - 1) || frozen.has(today - 1)
      ? today - 1
      : null;
  let current = 0;
  while (cursor !== null && bridged.has(cursor)) {
    if (active.has(cursor)) current++;
    cursor--;
  }
  return { current, best };
}

export function evaluateStreakFreezeAutoUse(
  days: Record<string, number>,
  frozenDays: string[],
  streakFreezes: number,
  today = calendarDay()
): { consumed: boolean; frozenDayKey?: string } {
  if (streakFreezes <= 0) return { consumed: false };
  const yesterdayKey = dayNumberToKey(today - 1);
  const twoDaysAgoKey = dayNumberToKey(today - 2);
  const frozenSet = new Set(frozenDays);
  const activeYesterday = (days[yesterdayKey] || 0) > 0;
  const activeTwoDaysAgo = (days[twoDaysAgoKey] || 0) > 0 || frozenSet.has(twoDaysAgoKey);
  if (!activeYesterday && activeTwoDaysAgo && !frozenSet.has(yesterdayKey)) {
    return { consumed: true, frozenDayKey: yesterdayKey };
  }
  return { consumed: false };
}

export const heatmapDateFormat = new Intl.DateTimeFormat('ru', {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
});

export function reviewDue(record?: WordRecord | null): number {
  return Number.isInteger(record?.reviewDue) ? (record!.reviewDue as number) : 0;
}

function clampEase(value: number): number {
  return Math.round(Math.min(MAX_EASE, Math.max(MIN_EASE, value)) * 100) / 100;
}

function computeNextSm2(record: WordRecord, grade: ReviewGrade): { stage: number; ease: number; interval: number } {
  const stage = Number.isInteger(record.reviewStage) ? (record.reviewStage as number) : 0;
  const ease = Number.isFinite(record.ease) ? (record.ease as number) : DEFAULT_EASE;
  const prevInterval =
    Number.isInteger(record.interval) && (record.interval as number) > 0
      ? (record.interval as number)
      : stage > 0
        ? reviewIntervals[Math.min(stage - 1, reviewIntervals.length - 1)]
        : 0;

  if (grade === 1) {
    return { stage: 0, ease: clampEase(ease - 0.2), interval: 1 };
  }
  if (grade === 2) {
    const interval = stage === 0 ? 1 : Math.max(2, Math.round(prevInterval * 1.2));
    return { stage: Math.max(1, stage), ease: clampEase(ease - 0.15), interval: Math.min(180, interval) };
  }
  if (grade === 4) {
    const interval = stage === 0 ? 4 : Math.max(4, Math.round(prevInterval * ease * 1.3));
    return { stage: stage + 2, ease: clampEase(ease + 0.15), interval: Math.min(240, interval) };
  }
  // grade === 3 (Good)
  const interval = stage === 0 ? 2 : stage === 1 ? 4 : Math.max(4, Math.round(prevInterval * ease));
  return { stage: stage + 1, ease: clampEase(ease), interval: Math.min(180, interval) };
}

export function scheduleReviewGrade(record: WordRecord, grade: ReviewGrade, today: number): void {
  const { stage, ease, interval } = computeNextSm2(record, grade);
  record.reviewStage = stage;
  record.ease = ease;
  record.interval = interval;
  record.reviewDue = today + interval;
}

export function previewReviewIntervals(record: WordRecord | undefined | null): Record<ReviewGrade, number> {
  const base: WordRecord = record ?? { n: 0, ok: 0 };
  return {
    1: computeNextSm2(base, 1).interval,
    2: computeNextSm2(base, 2).interval,
    3: computeNextSm2(base, 3).interval,
    4: computeNextSm2(base, 4).interval,
  };
}

export function scheduleReview(record: WordRecord, correct: boolean, today: number): void {
  if (correct && reviewDue(record) > today) return;
  scheduleReviewGrade(record, correct ? 3 : 1, today);
}

export interface ReviewForecastDay {
  dayOffset: number;
  label: string;
  count: number;
}

const weekdayFormat = new Intl.DateTimeFormat('ru', { weekday: 'short', timeZone: 'UTC' });

export function computeReviewForecast(
  records: Record<string, WordRecord>,
  saved: string[],
  bank: Map<string, WordCard>,
  today = calendarDay(),
  daysCount = 7
): ReviewForecastDay[] {
  const ids = new Set([...Object.keys(records), ...saved]);
  const counts = new Array<number>(daysCount).fill(0);

  for (const id of ids) {
    if (!bank.has(id)) continue;
    const rec = records[id];
    const due = reviewDue(rec);
    const offset = due <= today ? 0 : due - today;
    if (offset >= 0 && offset < daysCount) {
      counts[offset] += 1;
    }
  }

  return counts.map((count, dayOffset) => ({
    dayOffset,
    label:
      dayOffset === 0
        ? 'Сегодня'
        : dayOffset === 1
          ? 'Завтра'
          : weekdayFormat.format(new Date((today + dayOffset) * 86400000)),
    count,
  }));
}
