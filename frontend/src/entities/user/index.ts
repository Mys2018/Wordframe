import { allParts, gameCollection, isTranslationMode, modeLabels, partLabels } from '@/entities/word';
import { estimateBaselineXp, evaluateAchievements } from '@/entities/gamification';
import { mixedTopics } from '@/entities/grammar';
import type { AppState, GrammarTopic, ThinkingMode, WordCard } from '@/shared/types';
export { mergeAppStates } from './mergeState';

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
  includeCasualties: false,
  sentenceStyle: 'standard',
  aiTheme: '',
  dailyReview: null,
  dailyGoal: 10,
  speechRate: 0.9,
  speechAccent: 'en-US',
  autoSpeak: false,
  customAliases: {},
  customCards: [],
  wordTags: {},
  xp: 0,
  combo: 0,
  bestCombo: 0,
  dailyMeta: { date: '', correct: 0, maxCombo: 0, thinking: 0 },
  unlockedAchievements: [],
  thinkingDone: {},
  thinkingMode: 'en2en',
  thinkingLevel: 'all-levels',
  thinkingEnFormat: 'choice',
  thinkingAiItems: { en2en: [], situation: [], frame: [], dialogue: [] },
  savedCalques: [],
  streakFreezes: 1,
  frozenDays: [],
  placementDone: false,
  listeningMode: 'full',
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
  next.includeCasualties = Boolean(input.includeCasualties);
  next.aiTheme = typeof next.aiTheme === 'string' ? next.aiTheme.slice(0, 200) : '';

  if (Array.isArray(next.thinkingDone)) {
    next.thinkingDone = Object.fromEntries(
      (next.thinkingDone as unknown[]).filter((v): v is string => typeof v === 'string' && Boolean(v)).map((id) => [id, 1])
    );
  } else if (!next.thinkingDone || typeof next.thinkingDone !== 'object') {
    next.thinkingDone = {};
  }

  if (!['en2en', 'situation', 'frame', 'dialogue'].includes(next.thinkingMode)) next.thinkingMode = 'en2en';
  if (!['all-levels', 'A2', 'B1', 'B2', 'C1'].includes(next.thinkingLevel)) next.thinkingLevel = 'all-levels';
  if (!['choice', 'typed'].includes(next.thinkingEnFormat)) next.thinkingEnFormat = 'choice';
  if (next.listeningMode !== 'cloze') next.listeningMode = 'full';
  next.autoSpeak = Boolean(input.autoSpeak);
  next.placementDone = Boolean(input.placementDone);
  next.streakFreezes =
    typeof input.streakFreezes === 'number' && Number.isFinite(input.streakFreezes)
      ? Math.max(0, Math.min(2, Math.floor(input.streakFreezes)))
      : DEFAULT_APP_STATE.streakFreezes;
  next.frozenDays = Array.isArray(input.frozenDays)
    ? [...new Set(input.frozenDays.filter((d): d is string => typeof d === 'string' && /^\d{4}-\d{1,2}-\d{1,2}$/.test(d)))].slice(-60)
    : [];
  next.savedCalques = Array.isArray(input.savedCalques)
    ? input.savedCalques
        .filter((c): c is AppState['savedCalques'][number] => Boolean(c && typeof c === 'object' && typeof c.id === 'string' && typeof c.calque === 'string'))
        .slice(0, 100)
    : [];

  if (!input.wordTags || typeof input.wordTags !== 'object' || Array.isArray(input.wordTags)) {
    next.wordTags = {};
  } else {
    const cleanTags: Record<string, string[]> = {};
    for (const [id, list] of Object.entries(input.wordTags)) {
      if (Array.isArray(list)) {
        const filtered = [...new Set(list.filter((t): t is string => typeof t === 'string' && t.trim().length > 0).map((t) => t.trim().slice(0, 24)))].slice(0, 5);
        if (filtered.length) cleanTags[id] = filtered;
      }
    }
    next.wordTags = cleanTags;
  }

  const rawThAi = input.thinkingAiItems;
  const cleanThAi: AppState['thinkingAiItems'] = { en2en: [], situation: [], frame: [], dialogue: [] };
  if (rawThAi && typeof rawThAi === 'object' && !Array.isArray(rawThAi)) {
    for (const mode of ['en2en', 'situation', 'frame', 'dialogue'] as ThinkingMode[]) {
      const list = (rawThAi as Record<string, unknown>)[mode];
      if (Array.isArray(list)) {
        cleanThAi[mode] = list.filter((it): it is AppState['thinkingAiItems'][ThinkingMode][number] => Boolean(it && typeof it === 'object' && typeof (it as { id?: unknown }).id === 'string')).slice(-60);
      }
    }
  }
  next.thinkingAiItems = cleanThAi;

  if (!Array.isArray(next.saved)) next.saved = [];
  if (!Array.isArray(next.aiCards)) next.aiCards = [];
  if (!Array.isArray(next.aiDeckIds)) next.aiDeckIds = [];
  if (!Array.isArray(next.aiGapHistory)) next.aiGapHistory = [];

  if (!Number.isInteger(next.gapCount) || next.gapCount < 1 || next.gapCount > 20) next.gapCount = 6;
  if (![10, 20, 30, 50].includes(next.dailyGoal)) next.dailyGoal = 10;
  if (![0.68, 0.9, 1.1].includes(next.speechRate)) next.speechRate = 0.9;
  if (next.speechAccent !== 'en-GB') next.speechAccent = 'en-US';

  if (!Array.isArray(next.customCards)) {
    next.customCards = [];
  } else {
    next.customCards = next.customCards
      .filter((c): c is WordCard => Boolean(c && typeof c === 'object' && typeof c.id === 'string' && typeof c.word === 'string' && typeof c.right === 'string'))
      .slice(0, 300);
  }
  next.combo = Number.isFinite(next.combo) && next.combo > 0 ? Math.floor(next.combo) : 0;
  next.bestCombo = Math.max(next.combo, Number.isFinite(next.bestCombo) && next.bestCombo > 0 ? Math.floor(next.bestCombo) : 0);
  if (!next.dailyMeta || typeof next.dailyMeta !== 'object' || Array.isArray(next.dailyMeta)) {
    next.dailyMeta = { date: '', correct: 0, maxCombo: 0, thinking: 0 };
  }
  next.unlockedAchievements = Array.isArray(next.unlockedAchievements)
    ? next.unlockedAchievements.filter((v): v is string => typeof v === 'string')
    : [];

  for (const k of ['records', 'days', 'sessions', 'customAliases'] as const) {
    if (!next[k] || typeof next[k] !== 'object' || Array.isArray(next[k])) {
      (next[k] as Record<string, unknown>) = {};
    }
  }

  const cleanSessions: AppState['sessions'] = {};
  for (const [key, sess] of Object.entries(next.sessions)) {
    if (sess && typeof sess === 'object' && Array.isArray(sess.ids) && sess.ids.length > 0) {
      cleanSessions[key] = sess;
    }
  }
  next.sessions = cleanSessions;

  if (input.xp === undefined || !Number.isFinite(input.xp) || input.xp < 0) {
    next.xp = estimateBaselineXp(next);
  } else {
    next.xp = Math.floor(input.xp);
  }
  if (input.unlockedAchievements === undefined) {
    next.unlockedAchievements = evaluateAchievements(next).unlockedIds;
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
  const baseSelection = state.part === allParts ? state.level : `${state.level}:${state.part}`;
  const selection =
    state.level !== gameCollection && !state.includeCasualties
      ? `${baseSelection}:no-cu`
      : baseSelection;
  return mode === 'en-ru' ? selection : `${mode}:${selection}`;
}
