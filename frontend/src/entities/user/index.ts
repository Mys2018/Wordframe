import { allParts, isTranslationMode, modeLabels, partLabels } from '@/entities/word';
import { mixedTopics } from '@/entities/grammar';
import type { AppState, GrammarTopic } from '@/shared/types';

export const DEFAULT_APP_STATE: AppState = {
  level: 'A2',
  part: allParts,
  mode: 'en-ru',
  direction: 'en-ru',
  answerFormat: 'choice',
  gapTopic: mixedTopics,
  saved: [],
  sessions: {},
  records: {},
  days: {},
  review: null,
  aiCards: [],
  aiDeckIds: [],
  activeAiDeck: false,
  gapCount: 6,
  aiGapHistory: [],
  infinite: false,
  sentenceStyle: 'standard',
  aiTheme: '',
  dailyReview: null,
  dailyGoal: 10,
  speechRate: 0.9,
  customAliases: {},
  thinkingDone: {},
  thinkingMode: 'en2en',
  thinkingLevel: 'all-levels',
  thinkingEnFormat: 'choice',
};

export function normalizeAppState(
  raw: unknown,
  validLevels?: Set<string>,
  topicsById?: Map<string, GrammarTopic>
): AppState {
  const input = raw && typeof raw === 'object' && !Array.isArray(raw) ? (raw as Partial<AppState>) : {};
  const next: AppState = {
    ...DEFAULT_APP_STATE,
    ...input,
  };

  if (!['standard', 'complex'].includes(next.sentenceStyle)) next.sentenceStyle = 'standard';
  next.aiTheme = typeof next.aiTheme === 'string' ? next.aiTheme.slice(0, 200) : '';

  if (Array.isArray(next.thinkingDone)) {
    next.thinkingDone = Object.fromEntries(
      (next.thinkingDone as unknown[]).filter((v): v is string => typeof v === 'string' && Boolean(v)).map((id) => [id, 1])
    );
  } else if (!next.thinkingDone || typeof next.thinkingDone !== 'object') {
    next.thinkingDone = {};
  }

  if (!['en2en', 'situation', 'frame'].includes(next.thinkingMode)) next.thinkingMode = 'en2en';
  if (!['all-levels', 'A2', 'B1', 'B2', 'C1'].includes(next.thinkingLevel)) next.thinkingLevel = 'all-levels';
  if (!['choice', 'typed'].includes(next.thinkingEnFormat)) next.thinkingEnFormat = 'choice';

  if (!Array.isArray(next.saved)) next.saved = [];
  if (!Array.isArray(next.aiCards)) next.aiCards = [];
  if (!Array.isArray(next.aiDeckIds)) next.aiDeckIds = [];
  if (!Array.isArray(next.aiGapHistory)) next.aiGapHistory = [];

  if (!Number.isInteger(next.gapCount) || next.gapCount < 1 || next.gapCount > 20) next.gapCount = 6;
  if (![10, 20, 30, 50].includes(next.dailyGoal)) next.dailyGoal = 10;
  if (![0.68, 0.9].includes(next.speechRate)) next.speechRate = 0.9;

  for (const k of ['records', 'days', 'sessions', 'customAliases'] as const) {
    if (!next[k] || typeof next[k] !== 'object' || Array.isArray(next[k])) {
      (next[k] as Record<string, unknown>) = {};
    }
  }

  if (validLevels && !validLevels.has(next.level)) next.level = 'A2';
  if (!partLabels.has(next.part)) next.part = allParts;
  if (!modeLabels.has(next.mode)) next.mode = 'en-ru';
  if (next.answerFormat !== 'typed') next.answerFormat = 'choice';
  if (isTranslationMode(next.mode)) next.direction = next.mode as 'en-ru' | 'ru-en';
  else if (!isTranslationMode(next.direction)) next.direction = 'en-ru';
  if (topicsById && !topicsById.has(next.gapTopic)) next.gapTopic = mixedTopics;

  return next;
}

export function workoutKey(state: AppState): string {
  if (state.mode === 'gap') return `${state.activeAiDeck ? 'ai-gap:' : 'gap:'}${state.gapTopic}`;
  const mode = isTranslationMode(state.mode) && state.answerFormat === 'typed' ? `typed:${state.mode}` : state.mode;
  if (state.activeAiDeck) return `ai-deck:${mode}`;
  const selection = state.part === allParts ? state.level : `${state.level}:${state.part}`;
  return mode === 'en-ru' ? selection : `${mode}:${selection}`;
}
