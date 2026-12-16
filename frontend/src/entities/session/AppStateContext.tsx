import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  type ReactNode,
} from 'react';
import { api } from '@/shared/api/client';
import {
  calendarDay,
  day,
  phrasalOptions,
  scheduleReview,
  setSpeechAccent,
  shuffle,
  type PhrasalOptionsResult,
} from '@/shared/lib';
import { useNotice } from '@/shared/model';
import {
  ACHIEVEMENTS,
  applyLearningProgress,
  DAILY_GOAL_BONUS_XP,
  evaluateAchievements,
} from '@/entities/gamification';
import { allParts, cardsAtLevel, isTranslationMode, olderAiOptions } from '@/entities/word';
import { DEFAULT_APP_STATE, normalizeAppState, workoutKey } from '@/entities/user';
import type {
  AppState,
  Assessment,
  PageId,
  PracticeMode,
  SessionState,
  TranslationDirection,
  WordCard,
} from '@/shared/types';
import { useAuth } from './AuthContext';
import { useContent } from './ContentContext';

function parseHash(): string[] {
  return (typeof window !== 'undefined' ? window.location.hash : '').slice(1).split('/');
}

interface AppStateContextValue {
  state: AppState;
  bank: Map<string, WordCard>;
  legacyPhrasalOptions: Map<string, PhrasalOptionsResult>;
  route: string[];
  page: PageId;
  navigate: (hash: string) => void;
  dailySession: SessionState | null;
  practiceMode: PracticeMode;
  practiceFormat: 'choice' | 'typed';
  activeSession: SessionState;
  updateState: (updater: (prev: AppState) => AppState) => void;
  replaceState: (next: AppState) => void;
  buildSession: (ids: string[], mode?: PracticeMode, existing?: AppState) => SessionState;
  newWorkout: (targetState?: AppState) => SessionState;
  answerCard: (n: number, response?: string, assessment?: Assessment | null) => void;
  saveWord: (id: string) => void;
  addCustomCard: (card: WordCard) => void;
  removeCustomCard: (id: string) => void;
  resetWordErrors: (id: string) => void;
  awardThinkingXp: (cardId: string, score?: number, countDay?: boolean) => void;
  aiCount: number;
  setAiCount: (count: number) => void;
  filtersOpen: boolean;
  setFiltersOpen: (open: boolean | ((prev: boolean) => boolean)) => void;
  hintOpen: boolean;
  setHintOpen: (open: boolean | ((prev: boolean) => boolean)) => void;
  gapRuleOpen: boolean;
  setGapRuleOpen: (open: boolean | ((prev: boolean) => boolean)) => void;
}

const AppStateContext = createContext<AppStateContextValue | null>(null);

export function AppStateProvider({ children }: { children: ReactNode }) {
  const { user, remoteProgress } = useAuth();
  const { config, words, levels, topicsById, gapBank, verbHeads, loading: contentLoading } = useContent();
  const { note } = useNotice();

  const storageKey = user ? `wf-english-v1:user:${user.id}` : 'wf-english-v1';
  const validLevels = useMemo(() => new Set(['all-levels', ...levels, 'Casualties Unknown']), [levels]);

  const [state, setState] = useState<AppState>(DEFAULT_APP_STATE);
  const [initializedFor, setInitializedFor] = useState<string | null>(null);
  const [route, setRoute] = useState<string[]>(parseHash);
  const [aiCount, setAiCount] = useState(6);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [hintOpen, setHintOpen] = useState(false);
  const [gapRuleOpen, setGapRuleOpen] = useState(false);

  const syncTimerRef = useRef<number | undefined>(undefined);
  const syncQueueRef = useRef<Promise<void>>(Promise.resolve());
  const latestStateRef = useRef<AppState>(state);
  latestStateRef.current = state;
  const knownAchievementsRef = useRef<Set<string> | null>(null);
  const goalBonusNotifiedDayRef = useRef<string>('');

  useEffect(() => {
    setSpeechAccent(state.speechAccent);
  }, [state.speechAccent]);

  useEffect(() => {
    if (!initializedFor) return;
    const current = new Set(state.unlockedAchievements);
    if (!knownAchievementsRef.current) {
      knownAchievementsRef.current = current;
      if (state.dailyMeta.goalBonusClaimed) {
        goalBonusNotifiedDayRef.current = state.dailyMeta.date;
      }
      return;
    }
    for (const id of state.unlockedAchievements) {
      if (!knownAchievementsRef.current.has(id)) {
        knownAchievementsRef.current.add(id);
        const def = ACHIEVEMENTS.find((a) => a.id === id);
        if (def) note(`Достижение открыто: ${def.title}`);
      }
    }
    if (
      state.dailyMeta.goalBonusClaimed &&
      state.dailyMeta.date &&
      goalBonusNotifiedDayRef.current !== state.dailyMeta.date
    ) {
      goalBonusNotifiedDayRef.current = state.dailyMeta.date;
      note(`Цель дня выполнена! +${DAILY_GOAL_BONUS_XP} XP`);
    }
  }, [initializedFor, note, state.dailyMeta.date, state.dailyMeta.goalBonusClaimed, state.unlockedAchievements]);

  useEffect(() => {
    const onHashChange = () => {
      setRoute(parseHash());
      setHintOpen(false);
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, []);

  useEffect(() => {
    if (contentLoading) return;
    const initToken = `${storageKey}:${user?.id ?? 'anon'}:${Boolean(remoteProgress)}`;
    if (initializedFor === initToken) return;

    let initial: unknown = null;
    if (user && remoteProgress) {
      initial = remoteProgress;
      try {
        if (
          localStorage.getItem(`${storageKey}:pending`) &&
          window.confirm(
            'Есть несохранённые на сервере изменения с этого устройства. Использовать их вместо серверного прогресса?'
          )
        ) {
          initial = JSON.parse(localStorage.getItem(storageKey) || 'null') || initial;
        }
      } catch {}
    } else {
      try {
        initial = JSON.parse(localStorage.getItem(storageKey) || 'null');
      } catch {}
    }

    if (user && !initial && !remoteProgress) {
      try {
        const old = localStorage.getItem('wf-english-v1');
        if (old && window.confirm('Перенести сохранённый в этом браузере прогресс в аккаунт?')) {
          initial = JSON.parse(old);
        }
      } catch {}
    }

    const normalized = normalizeAppState(initial, validLevels, topicsById);
    knownAchievementsRef.current = new Set(normalized.unlockedAchievements);
    goalBonusNotifiedDayRef.current = normalized.dailyMeta.goalBonusClaimed ? normalized.dailyMeta.date : '';
    setState(normalized);
    setInitializedFor(initToken);
  }, [contentLoading, initializedFor, remoteProgress, storageKey, topicsById, user, validLevels]);

  const persistState = useCallback(
    (next: AppState) => {
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {}
      if (user) {
        try {
          localStorage.setItem(`${storageKey}:pending`, '1');
        } catch {}
        window.clearTimeout(syncTimerRef.current);
        syncTimerRef.current = window.setTimeout(() => {
          const snapshot = JSON.stringify(next);
          syncQueueRef.current = syncQueueRef.current
            .catch(() => {})
            .then(async () => {
              await api.saveProgress(next);
              if (JSON.stringify(latestStateRef.current) === snapshot) {
                try {
                  localStorage.removeItem(`${storageKey}:pending`);
                } catch {}
              }
            })
            .catch(() => {
              note('Не удалось сохранить прогресс на сервере. Он остался в браузере.');
            });
        }, 500);
      }
    },
    [note, storageKey, user]
  );

  const updateState = useCallback(
    (updater: (prev: AppState) => AppState) => {
      setState((prev) => {
        const next = updater(prev);
        persistState(next);
        return next;
      });
    },
    [persistState]
  );

  const replaceState = useCallback(
    (next: AppState) => {
      const normalized = normalizeAppState(next, validLevels, topicsById);
      setState(normalized);
      persistState(normalized);
    },
    [persistState, topicsById, validLevels]
  );

  const { bank, legacyPhrasalOptions } = useMemo(() => {
    const map = new Map<string, WordCard>(words.map((w) => [w.id, w]));
    const legacyMap = new Map<string, PhrasalOptionsResult>();
    const lastPhrasalIds = new Set(state.aiDeckFilter?.part === 'phrasal' ? state.aiDeckIds : []);
    for (const card of state.aiCards) {
      map.set(card.id, card);
      const opts = olderAiOptions(card, lastPhrasalIds.has(card.id), verbHeads, words);
      if (opts) {
        legacyMap.set(card.id, opts);
      } else if (card.phrasal === undefined && card.legacyPhrasal) {
        const repaired = phrasalOptions(card, words);
        if (repaired) legacyMap.set(card.id, repaired);
      }
    }
    for (const card of state.customCards) {
      map.set(card.id, card);
    }
    return { bank: map, legacyPhrasalOptions: legacyMap };
  }, [state.aiCards, state.aiDeckFilter?.part, state.aiDeckIds, state.customCards, verbHeads, words]);

  const buildSession = useCallback(
    (ids: string[], mode: PracticeMode = state.mode, targetState: AppState = state): SessionState => {
      if (mode === 'gap') return { ids, pos: 0, answers: {}, responses: {} };
      const contexts: Record<string, number | 'ai'> = {};
      for (const id of ids) {
        const count = bank.get(id)?.contexts?.length;
        if (count) contexts[id] = (targetState.records[id]?.n || 0) % count;
      }
      return {
        ids,
        pos: 0,
        answers: {},
        contexts,
        layouts: Object.fromEntries(ids.map((id) => [id, shuffle([0, 1, 2, 3])])),
      };
    },
    [bank, state]
  );

  const newWorkout = useCallback(
    (targetState: AppState = state): SessionState => {
      const items: { id: string }[] =
        targetState.mode === 'gap'
          ? topicsById.get(targetState.gapTopic)?.exercises ?? [...gapBank.values()]
          : cardsAtLevel(words, targetState.level, targetState.includeCasualties).filter(
              (w) =>
                targetState.part === allParts ||
                (targetState.part === 'phrasal' ? Boolean(w.phrasal) : w.part === targetState.part)
            );
      const pool = shuffle(items).sort(
        (a, b) => (targetState.records[a.id]?.n || 0) - (targetState.records[b.id]?.n || 0)
      );
      const wKey = workoutKey(targetState);
      if ((wKey === 'A2' || wKey === 'A2:no-cu') && !targetState.sessions[wKey] && !targetState.records['A2-0']) {
        const first = pool.findIndex((w) => w.id === 'A2-0');
        if (first >= 0) pool.unshift(pool.splice(first, 1)[0]);
      }
      return buildSession(
        pool.slice(0, targetState.mode === 'gap' ? targetState.gapCount : 10).map((w) => w.id),
        targetState.mode,
        targetState
      );
    },
    [buildSession, gapBank, state, topicsById, words]
  );

  const page = useMemo<PageId>(() => {
    const [section] = route;
    if (section === 'settings' && config.localSettings) return 'settings';
    if (['stats', 'dictionary', 'grammar', 'thinking'].includes(section)) return section as PageId;
    return 'practice';
  }, [config.localSettings, route]);

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.body.dataset.page = page;
    }
    if (page !== 'practice') setFiltersOpen(false);
  }, [page]);

  const navigate = useCallback((hash: string) => {
    const normalized = hash.startsWith('#') ? hash.slice(1) : hash;
    window.location.hash = normalized;
  }, []);

  const dailySession = route[0] === 'practice' && route[1] === 'review' ? state.dailyReview : null;
  const practiceMode: PracticeMode = dailySession?.direction ?? state.mode;
  const practiceFormat: 'choice' | 'typed' = dailySession?.format ?? state.answerFormat;

  const activeSession = useMemo<SessionState>(() => {
    if (dailySession) return dailySession;
    if (state.review) return state.review;
    const id = workoutKey(state);
    if (state.sessions[id]) return state.sessions[id];
    const matches =
      state.aiDeckFilter?.level === state.level && state.aiDeckFilter?.part === state.part;
    if (id.startsWith('ai-deck:')) {
      return buildSession(matches || !state.aiDeckFilter ? state.aiDeckIds : []);
    }
    if (id.startsWith('ai-gap:')) {
      return buildSession([], 'gap');
    }
    if (words.length === 0) {
      return { ids: [], pos: 0, answers: {}, responses: {} };
    }
    return newWorkout(state);
  }, [buildSession, dailySession, newWorkout, state, words.length]);

  const answerCard = useCallback(
    (n: number, response?: string, assessment?: Assessment | null) => {
      updateState((prev) => {
        const isDaily = route[0] === 'practice' && route[1] === 'review' && prev.dailyReview;
        const wKey = workoutKey(prev);
        const current = isDaily
          ? prev.dailyReview!
          : prev.review
            ? prev.review
            : prev.sessions[wKey] ?? activeSession;
        const id = current.ids[current.pos];
        if (!id || current.answers[id] !== undefined) return prev;

        const nextSession: SessionState = {
          ...current,
          answers: { ...current.answers, [id]: n },
          responses: response !== undefined ? { ...(current.responses ?? {}), [id]: response } : current.responses,
          assessments: assessment ? { ...(current.assessments ?? {}), [id]: assessment } : current.assessments,
        };
        delete nextSession.draft;

        const nextRecords = { ...prev.records };
        const nextDays = { ...prev.days };
        const todayKey = day();
        if (n !== -1) {
          const prevRec = nextRecords[id] ?? { n: 0, ok: 0 };
          const rec = { ...prevRec, n: prevRec.n + 1, ok: prevRec.ok + (n === 0 ? 1 : 0) };
          const mode: PracticeMode = isDaily ? (prev.dailyReview?.direction as TranslationDirection) : prev.mode;
          if (isTranslationMode(mode) || mode === 'listen' || mode === 'flash') {
            scheduleReview(rec, n === 0, calendarDay());
          }
          nextRecords[id] = rec;
          nextDays[todayKey] = (nextDays[todayKey] || 0) + 1;
        }

        const gam = applyLearningProgress(
          { ...prev, records: nextRecords, days: nextDays },
          {
            correct: n === 0,
            skipped: n === -1,
            todayCountAfter: nextDays[todayKey] || 0,
            todayKey,
            bank,
          }
        );

        const gamFields = {
          xp: gam.xp,
          combo: gam.combo,
          bestCombo: gam.bestCombo,
          dailyMeta: gam.dailyMeta,
          unlockedAchievements: gam.unlockedAchievements,
        };

        if (isDaily) {
          return { ...prev, ...gamFields, dailyReview: nextSession, records: nextRecords, days: nextDays };
        }
        if (prev.review) {
          return { ...prev, ...gamFields, review: nextSession, records: nextRecords, days: nextDays };
        }
        return {
          ...prev,
          ...gamFields,
          sessions: { ...prev.sessions, [wKey]: nextSession },
          records: nextRecords,
          days: nextDays,
        };
      });
      setHintOpen(false);
      setFiltersOpen(false);
    },
    [activeSession, bank, route, updateState]
  );

  const saveWord = useCallback(
    (id: string) => {
      let nowSaved = false;
      updateState((prev) => {
        const idx = prev.saved.indexOf(id);
        nowSaved = idx < 0;
        const nextSaved = nowSaved ? [id, ...prev.saved] : prev.saved.filter((item) => item !== id);
        const nextState = { ...prev, saved: nextSaved };
        const { unlockedIds } = evaluateAchievements(nextState, bank);
        return { ...nextState, unlockedAchievements: unlockedIds };
      });
      note(nowSaved ? 'Слово сохранено' : 'Слово убрано из словаря');
    },
    [bank, note, updateState]
  );

  const addCustomCard = useCallback(
    (card: WordCard) => {
      updateState((prev) => {
        const customCards = [card, ...prev.customCards.filter((c) => c.id !== card.id)].slice(0, 300);
        const saved = [card.id, ...prev.saved.filter((id) => id !== card.id)];
        const nextState = { ...prev, customCards, saved };
        const { unlockedIds } = evaluateAchievements(nextState, bank);
        return { ...nextState, unlockedAchievements: unlockedIds };
      });
      note('Слово добавлено в твой словарь.');
    },
    [bank, note, updateState]
  );

  const removeCustomCard = useCallback(
    (id: string) => {
      updateState((prev) => ({
        ...prev,
        customCards: prev.customCards.filter((c) => c.id !== id),
        saved: prev.saved.filter((item) => item !== id),
      }));
      note('Своя карточка удалена.');
    },
    [note, updateState]
  );

  const resetWordErrors = useCallback(
    (id: string) => {
      updateState((prev) => {
        const rec = prev.records[id];
        if (!rec) return prev;
        return {
          ...prev,
          records: {
            ...prev.records,
            [id]: { ...rec, ok: rec.n },
          },
        };
      });
      note('Ошибки по слову сброшены.');
    },
    [note, updateState]
  );

  const awardThinkingXp = useCallback(
    (cardId: string, score?: number, countDay = true) => {
      updateState((prev) => {
        const prevDone = prev.thinkingDone?.[cardId];
        const nextScore =
          score !== undefined && Number.isInteger(score)
            ? Math.max(Number(prevDone) || 0, score)
            : prevDone || 1;
        const todayKey = day();
        const nextDays = { ...prev.days };
        if (countDay) {
          nextDays[todayKey] = (nextDays[todayKey] || 0) + 1;
        }
        const nextThinkingDone = { ...(prev.thinkingDone || {}), [cardId]: nextScore };
        const gam = applyLearningProgress(
          { ...prev, days: nextDays, thinkingDone: nextThinkingDone },
          {
            correct: true,
            isThinking: true,
            score,
            todayCountAfter: nextDays[todayKey] || 0,
            todayKey,
            bank,
          }
        );
        return {
          ...prev,
          thinkingDone: nextThinkingDone,
          days: nextDays,
          xp: gam.xp,
          combo: gam.combo,
          bestCombo: gam.bestCombo,
          dailyMeta: gam.dailyMeta,
          unlockedAchievements: gam.unlockedAchievements,
        };
      });
    },
    [bank, updateState]
  );

  return (
    <AppStateContext.Provider
      value={{
        state,
        bank,
        legacyPhrasalOptions,
        route,
        page,
        navigate,
        dailySession,
        practiceMode,
        practiceFormat,
        activeSession,
        updateState,
        replaceState,
        buildSession,
        newWorkout,
        answerCard,
        saveWord,
        addCustomCard,
        removeCustomCard,
        resetWordErrors,
        awardThinkingXp,
        aiCount,
        setAiCount,
        filtersOpen,
        setFiltersOpen,
        hintOpen,
        setHintOpen,
        gapRuleOpen,
        setGapRuleOpen,
      }}
    >
      {children}
    </AppStateContext.Provider>
  );
}

export function useAppState(): AppStateContextValue {
  const ctx = useContext(AppStateContext);
  if (!ctx) throw new Error('useAppState must be used inside AppStateProvider');
  return ctx;
}
