import { calendarDay, looksPhrasal, phrasalOptions, reviewDue } from '@/shared/lib';
import type { GrammarExercise, PracticeMode, SessionState, WordCard, WordContext, WordRecord } from '@/shared/types';

export const gameCollection = 'Casualties Unknown';
export const allLevels = 'all-levels';
export const allParts = 'all';

export const modeLabels = new Map<PracticeMode, string>([
  ['en-ru', 'EN → RU'],
  ['ru-en', 'RU → EN'],
  ['gap', 'Пропуски'],
  ['flash', 'Карточки'],
  ['listen', 'Аудирование'],
  ['speak', 'Произношение'],
  ['scramble', 'Сборка фразы'],
]);

export const partLabels = new Map<string, string>([
  [allParts, 'Все части речи'],
  ['phrasal', 'Фразовые глаголы'],
  ['verb', 'Глаголы'],
  ['noun', 'Существительные'],
  ['adj', 'Прилагательные'],
  ['adv', 'Наречия'],
  ['prep', 'Предлоги'],
  ['conj', 'Союзы'],
  ['det', 'Определители'],
]);

export function isTranslationMode(mode: PracticeMode | string): boolean {
  return mode === 'en-ru' || mode === 'ru-en';
}

export function cardsAtLevel(
  words: WordCard[],
  level: string,
  includeCasualties = true
): WordCard[] {
  if (level === gameCollection) {
    return words.filter((w) => w.collection === gameCollection);
  }
  const pool = includeCasualties
    ? words
    : words.filter((w) => w.collection !== gameCollection);
  if (level === allLevels) return pool;
  return pool.filter((w) => w.level === level);
}

export function contextLabel(index: number | 'ai'): string {
  if (index === 'ai') return 'Пример от ИИ';
  return index === 0 ? 'Игровая ситуация' : 'Простой пример';
}

export function contextIndex(w: WordCard, s: SessionState): number | 'ai' {
  return s.contexts?.[w.id] ?? 0;
}

export function currentContext(w: WordCard, s: SessionState): WordContext {
  const idx = contextIndex(w, s);
  if (idx === 'ai' && s.aiContexts?.[w.id]) return s.aiContexts[w.id];
  if (typeof idx === 'number' && w.contexts?.[idx]) return w.contexts[idx];
  return w.contexts?.[0] ?? w;
}

export function wordStatus(
  id: string,
  records: Record<string, WordRecord>,
  today = calendarDay()
): { key: 'new' | 'due' | 'mastered' | 'learning'; label: string; cls: string } {
  const r = records[id];
  if (!r || !r.n) return { key: 'new', label: 'Новое', cls: 'badge-new' };
  if (reviewDue(r) <= today) return { key: 'due', label: 'К повторению', cls: 'badge-due' };
  if ((r.reviewStage || 0) >= 4) return { key: 'mastered', label: 'Закреплено', cls: 'badge-ok' };
  const left = reviewDue(r) - today;
  return { key: 'learning', label: `Через ${left} дн.`, cls: 'badge-learn' };
}

export function weakWordIds(records: Record<string, WordRecord>, bank: Map<string, WordCard>): string[] {
  return Object.entries(records)
    .filter(([id, r]) => bank.has(id) && r && r.n > r.ok)
    .sort(([, a], [, b]) => a.ok / a.n - b.ok / b.n || b.n - b.ok - (a.n - a.ok))
    .map(([id]) => id);
}

export function wordsDue(
  records: Record<string, WordRecord>,
  saved: string[],
  bank: Map<string, WordCard>,
  today = calendarDay()
): string[] {
  const ids = new Set([...Object.keys(records), ...saved]);
  return [...ids].filter((id) => bank.has(id) && reviewDue(records[id]) <= today);
}

export function olderAiOptions(
  card: WordCard,
  phrasalBatch: boolean,
  verbHeads: Set<string>,
  allWords: WordCard[]
) {
  if (card.phrasal !== undefined || !looksPhrasal(card.word)) return undefined;
  if (phrasalBatch || card.legacyPhrasal || verbHeads.has(card.word.toLowerCase().split(' ')[0])) {
    return phrasalOptions(card, allWords);
  }
  return undefined;
}

export function cardReportData(
  s: SessionState,
  w: WordCard | (GrammarExercise & { topic?: { id: string } }),
  gap = false
): { kind: 'vocabulary' | 'context' | 'gap'; sentence: string; answer: string; translation: string } | null {
  if (gap) {
    const ex = w as GrammarExercise;
    return s.aiGaps?.[ex.id]
      ? {
          kind: 'gap',
          sentence: ex.sentence,
          answer: ex.answers.join(' / '),
          translation: ex.translation ?? '',
        }
      : null;
  }
  const card = w as WordCard;
  const isContext = contextIndex(card, s) === 'ai' && s.aiContexts?.[card.id];
  if (!isContext && !card.id.startsWith('ai-word-')) return null;
  const context = currentContext(card, s);
  return {
    kind: isContext ? 'context' : 'vocabulary',
    sentence: context.sentence,
    answer: `${card.word} — ${card.right}`,
    translation: context.translation,
  };
}
