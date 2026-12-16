import type { WordRecord } from '@/shared/types';

export const reviewIntervals = [2, 4, 7, 14, 30, 60];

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

export function computeStreaks(days: Record<string, number>, today = calendarDay()): { current: number; best: number } {
  const active = new Set<number>();
  for (const [k, v] of Object.entries(days)) {
    if (v > 0) {
      const n = dayKeyToDayNumber(k);
      if (n !== null) active.add(n);
    }
  }
  if (!active.size) return { current: 0, best: 0 };
  const sorted = [...active].sort((a, b) => a - b);
  let best = 1;
  let run = 1;
  for (let i = 1; i < sorted.length; i++) {
    run = sorted[i] === sorted[i - 1] + 1 ? run + 1 : 1;
    if (run > best) best = run;
  }
  let cursor: number | null = active.has(today) ? today : active.has(today - 1) ? today - 1 : null;
  let current = 0;
  while (cursor !== null && active.has(cursor)) {
    current++;
    cursor--;
  }
  return { current, best };
}

export const heatmapDateFormat = new Intl.DateTimeFormat('ru', {
  day: 'numeric',
  month: 'short',
  timeZone: 'UTC',
});

export function reviewDue(record?: WordRecord | null): number {
  return Number.isInteger(record?.reviewDue) ? (record!.reviewDue as number) : 0;
}

export function scheduleReview(record: WordRecord, correct: boolean, today: number): void {
  if (correct && reviewDue(record) > today) return;
  const stage = Number.isInteger(record.reviewStage) ? (record.reviewStage as number) : 0;
  record.reviewStage = correct ? Math.min(stage + 1, reviewIntervals.length) : 0;
  record.reviewDue = today + (correct ? reviewIntervals[record.reviewStage - 1] : 1);
}
