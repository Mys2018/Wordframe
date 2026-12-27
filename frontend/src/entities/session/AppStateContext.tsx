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
import { api, ApiError } from '@/shared/api/client';
import {
  calendarDay,
  day,
  evaluateStreakFreezeAutoUse,
  phrasalOptions,
  scheduleReview,
  scheduleReviewGrade,
  setSpeechAccent,
  shuffle,
  type PhrasalOptionsResult,
  type ReviewGrade,
} from '@/shared/lib';
import { useNotice } from '@/shared/model';
import {
  ACHIEVEMENTS,
  applyLearningProgress,
  DAILY_GOAL_BONUS_XP,
  evaluateAchievements,
  MAX_STREAK_FREEZES,
  STREAK_FREEZE_COST,
} from '@/entities/gamification';
import { allParts, cardsAtLevel, isTranslationMode, olderAiOptions } from '@/entities/word';
import { DEFAULT_APP_STATE, mergeAppStates, normalizeAppState, workoutKey } from '@/entities/user';
import type {
  AppState,
  Assessment,
  PageId,
  PracticeMode,
  SessionState,
  ThinkingEn2En,
  ThinkingFrame,
  ThinkingMode,
  ThinkingSituation,
  WordCard,
} from '@/shared/types';
import { useAuth } from './AuthContext';
import { useContent } from './ContentContext';

function parseHash(): string[] {
  return (typeof window !== 'undefined' ? window.location.hash : '').slice(1).split('/');
}

export type SyncStatus = 'idle' | 'saving' | 'saved' | 'offline' | 'error';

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
  syncStatus: SyncStatus;
  updateState: (updater: (prev: AppState) => AppState) => void;
  replaceState: (next: AppState) => void;
  buildSession: (ids: string[], mode?: PracticeMode, existing?: AppState) => SessionState;
  newWorkout: (targetState?: AppState) => SessionState;
  answerCard: (n: number, response?: string, assessment?: Assessment | null) => void;
  rateFlashCard: (grade: ReviewGrade) => void;
  saveWord: (id: string) => void;
  addCustomCard: (card: WordCard) => void;
  updateCustomCard: (card: WordCard) => void;
  importCustomCards: (cards: WordCard[]) => number;
  removeCustomCard: (id: string) => void;
  setWordTags: (id: string, tags: string[]) => void;
  saveThinkingAiItems: (mode: ThinkingMode, items: (ThinkingEn2En | ThinkingSituation | ThinkingFrame)[]) => void;
  resetWordErrors: (id: string) => void;
  awardThinkingXp: (cardId: string, score?: number, countDay?: boolean) => void;
  awardReadingXp: (amount: number) => void;
  addCalques: (entries: Array<{ prompt: string; userAnswer: string; calque: string; native: string }>) => void;
  toggleCalqueResolved: (id: string) => void;
  buyStreakFreeze: () => boolean;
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
  const { user, remoteProgress, remoteProgressVersion } = useAuth();
  const { config, words, levels, topicsById, gapBank, verbHeads, loading: contentLoading } = useContent();
  const { note } = useNotice();

  const storageKey = user ? `wf-english-v1:user:${user.id}` : 'wf-english-v1';
  const validLevels = useMemo(() => new Set(['all-levels', ...levels, 'Casualties Unknown']), [levels]);

  const [state, setState] = useState<AppState>(DEFAULT_APP_STATE);
  const [initializedFor, setInitializedFor] = useState<string | null>(null);
  const [syncStatus, setSyncStatus] = useState<SyncStatus>('idle');
  const [route, setRoute] = useState<string[]>(parseHash);
  const [aiCount, setAiCount] = useState(6);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [hintOpen, setHintOpen] = useState(false);
  const [gapRuleOpen, setGapRuleOpen] = useState(false);

  const syncTimerRef = useRef<number | undefined>(undefined);
  const syncQueueRef = useRef<Promise<void>>(Promise.resolve());
  const inFlightRef = useRef(false);
  const pendingDirtyRef = useRef(false);
  const progressVersionRef = useRef(0);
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
    const freezeCheck = evaluateStreakFreezeAutoUse(
      normalized.days,
      normalized.frozenDays,
      normalized.streakFreezes,
      calendarDay()
    );
    let finalState = normalized;
    if (freezeCheck.consumed && freezeCheck.frozenDayKey) {
      finalState = {
        ...normalized,
        streakFreezes: Math.max(0, normalized.streakFreezes - 1),
        frozenDays: [...normalized.frozenDays, freezeCheck.frozenDayKey].slice(-60),
      };
      try {
        localStorage.setItem(storageKey, JSON.stringify(finalState));
      } catch {}
      note('Заморозка серии защитила твой стрик за вчера!');
    }
    progressVersionRef.current = remoteProgressVersion;
    knownAchievementsRef.current = new Set(finalState.unlockedAchievements);
    goalBonusNotifiedDayRef.current = finalState.dailyMeta.goalBonusClaimed ? finalState.dailyMeta.date : '';
    setState(finalState);
    setInitializedFor(initToken);
    if (user) {
      setSyncStatus(typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'saved');
      if (freezeCheck.consumed || (initial && !remoteProgress)) {
        pendingDirtyRef.current = true;
      }
    }
  }, [contentLoading, initializedFor, note, remoteProgress, remoteProgressVersion, storageKey, topicsById, user, validLevels]);

  const flushSave = useCallback(
    async (next: AppState, keepalive = false) => {
      if (!user) return;
      if (typeof navigator !== 'undefined' && !navigator.onLine) {
        setSyncStatus('offline');
        return;
      }
      if (inFlightRef.current) return;
      inFlightRef.current = true;
      const snapshot = JSON.stringify(next);
      const bodyBytes = new TextEncoder().encode(
        JSON.stringify({ progress: next, version: progressVersionRef.current })
      ).length;
      const useKeepalive = keepalive && bodyBytes <= 58_000;
      setSyncStatus('saving');
      try {
        const res = await api.saveProgress(next, progressVersionRef.current, useKeepalive);
        if (typeof res.progressVersion === 'number') {
          progressVersionRef.current = res.progressVersion;
        }
        if (JSON.stringify(latestStateRef.current) === snapshot) {
          pendingDirtyRef.current = false;
          try {
            localStorage.removeItem(`${storageKey}:pending`);
          } catch {}
        }
        setSyncStatus('saved');
      } catch (err) {
        if (err instanceof ApiError && err.status === 409) {
          const data = err.data as { progress?: AppState | null; progressVersion?: number } | undefined;
          const serverVersion = typeof data?.progressVersion === 'number' ? data.progressVersion : progressVersionRef.current;
          progressVersionRef.current = serverVersion;
          if (data?.progress) {
            const merged = mergeAppStates(latestStateRef.current, normalizeAppState(data.progress, validLevels, topicsById));
            setState(merged);
            latestStateRef.current = merged;
            try {
              localStorage.setItem(storageKey, JSON.stringify(merged));
            } catch {}
            const retryBytes = new TextEncoder().encode(
              JSON.stringify({ progress: merged, version: serverVersion })
            ).length;
            const retryRes = await api.saveProgress(merged, serverVersion, keepalive && retryBytes <= 58_000);
            if (typeof retryRes.progressVersion === 'number') {
              progressVersionRef.current = retryRes.progressVersion;
            }
            pendingDirtyRef.current = false;
            try {
              localStorage.removeItem(`${storageKey}:pending`);
            } catch {}
            setSyncStatus('saved');
            note('Прогресс объединён с изменениями с другого устройства.');
            return;
          }
        }
        setSyncStatus(typeof navigator !== 'undefined' && !navigator.onLine ? 'offline' : 'error');
        note('Не удалось сохранить прогресс на сервере. Он остался в браузере.');
      } finally {
        inFlightRef.current = false;
      }
    },
    [note, storageKey, topicsById, user, validLevels]
  );

  const persistState = useCallback(
    (next: AppState) => {
      try {
        localStorage.setItem(storageKey, JSON.stringify(next));
      } catch {}
      if (user) {
        pendingDirtyRef.current = true;
        try {
          localStorage.setItem(`${storageKey}:pending`, '1');
        } catch {}
        setSyncStatus('saving');
        window.clearTimeout(syncTimerRef.current);
        syncTimerRef.current = window.setTimeout(() => {
          syncQueueRef.current = syncQueueRef.current
            .catch(() => {})
            .then(() => flushSave(latestStateRef.current, false));
        }, 500);
      }
    },
    [flushSave, storageKey, user]
  );

  useEffect(() => {
    if (!user) return;
    const handleFlush = () => {
      if (!pendingDirtyRef.current || inFlightRef.current) return;
      window.clearTimeout(syncTimerRef.current);
      void flushSave(latestStateRef.current, true);
    };
    const onVisibility = () => {
      if (document.visibilityState === 'hidden') handleFlush();
    };
    const onOnline = () => {
      if (pendingDirtyRef.current) {
        void flushSave(latestStateRef.current, false);
      } else {
        setSyncStatus('saved');
      }
    };
    const onOffline = () => setSyncStatus('offline');
    window.addEventListener('pagehide', handleFlush);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('online', onOnline);
    window.addEventListener('offline', onOffline);
    return () => {
      window.removeEventListener('pagehide', handleFlush);
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('online', onOnline);
      window.removeEventListener('offline', onOffline);
    };
  }, [flushSave, user]);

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
    if (['stats', 'dictionary', 'grammar', 'thinking', 'reading'].includes(section)) return section as PageId;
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
  const activeMixItemId = dailySession?.isMix ? dailySession.ids[dailySession.pos] : undefined;
  const practiceMode: PracticeMode = dailySession
    ? (activeMixItemId && dailySession.itemModes?.[activeMixItemId]) || dailySession.direction || state.mode
    : state.mode;
  const practiceFormat: 'choice' | 'typed' = dailySession?.format ?? state.answerFormat;

  const activeSession = useMemo<SessionState>(() => {
    if (dailySession) return dailySession;
    if (state.review) return state.review;
    const id = workoutKey(state);
    const savedSession = state.sessions[id];
    if (savedSession && savedSession.ids.length > 0) return savedSession;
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
          const rec = { ...prevRec, n: prevRec.n + 1, ok: prevRec.ok + (n === 0 ? 1 : 0), updatedAt: Date.now() };
          const mode: PracticeMode = isDaily
            ? (prev.dailyReview?.itemModes?.[id] || prev.dailyReview?.direction || prev.mode)
            : prev.mode;
          if (isTranslationMode(mode) || mode === 'listen' || mode === 'flash' || mode === 'speak' || mode === 'scramble') {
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

  const rateFlashCard = useCallback(
    (grade: ReviewGrade) => {
      const rating: 0 | 1 = grade === 1 ? 1 : 0;
      updateState((prev) => {
        const isDaily = route[0] === 'practice' && route[1] === 'review' && Boolean(prev.dailyReview);
        const wKey = workoutKey(prev);
        const cur = isDaily ? prev.dailyReview! : prev.review ?? prev.sessions[wKey] ?? activeSession;
        const id = cur.ids[cur.pos];
        if (!id) return prev;
        const nextPos = cur.pos + 1;
        const nextRecords = { ...prev.records };
        const nextDays = { ...prev.days };
        const nextAnswers = { ...cur.answers };
        const dKey = day();
        let gamFields: Partial<AppState> = {};
        if (nextAnswers[id] === undefined) {
          nextAnswers[id] = rating;
          const rec = { ...(nextRecords[id] ?? { n: 0, ok: 0 }) };
          rec.n++;
          if (rating === 0) rec.ok++;
          rec.updatedAt = Date.now();
          scheduleReviewGrade(rec, grade, calendarDay());
          nextRecords[id] = rec;
          nextDays[dKey] = (nextDays[dKey] || 0) + 1;
          const gam = applyLearningProgress(
            { ...prev, records: nextRecords, days: nextDays },
            { correct: rating === 0, todayCountAfter: nextDays[dKey] || 0, todayKey: dKey, bank }
          );
          gamFields = {
            xp: gam.xp,
            combo: gam.combo,
            bestCombo: gam.bestCombo,
            dailyMeta: gam.dailyMeta,
            unlockedAchievements: gam.unlockedAchievements,
          };
        }
        if (!isDaily && nextPos >= cur.ids.length && prev.infinite && !prev.review && !prev.activeAiDeck) {
          return {
            ...prev,
            ...gamFields,
            records: nextRecords,
            days: nextDays,
            sessions: { ...prev.sessions, [wKey]: newWorkout({ ...prev, records: nextRecords }) },
          };
        }
        const updated = { ...cur, answers: nextAnswers, pos: nextPos, flashFlipped: false };
        if (isDaily) {
          return { ...prev, ...gamFields, records: nextRecords, days: nextDays, dailyReview: updated };
        }
        return prev.review
          ? { ...prev, ...gamFields, records: nextRecords, days: nextDays, review: updated }
          : { ...prev, ...gamFields, records: nextRecords, days: nextDays, sessions: { ...prev.sessions, [wKey]: updated } };
      });
      setHintOpen(false);
      setGapRuleOpen(false);
      setFiltersOpen(false);
    },
    [activeSession, bank, newWorkout, route, updateState]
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
        const nextWordTags = { ...prev.wordTags };
        if (Array.isArray(card.tags) && card.tags.length > 0) {
          const cleaned = [...new Set(card.tags.map((t) => t.trim().toLowerCase().slice(0, 24)).filter(Boolean))].slice(0, 5);
          if (cleaned.length > 0) nextWordTags[card.id] = cleaned;
        }
        const nextState = { ...prev, customCards, saved, wordTags: nextWordTags };
        const { unlockedIds } = evaluateAchievements(nextState, bank);
        return { ...nextState, unlockedAchievements: unlockedIds };
      });
      note('Слово добавлено в твой словарь.');
    },
    [bank, note, updateState]
  );

  const updateCustomCard = useCallback(
    (card: WordCard) => {
      updateState((prev) => ({
        ...prev,
        customCards: prev.customCards.map((c) => (c.id === card.id ? card : c)),
      }));
      note('Карточка обновлена.');
    },
    [note, updateState]
  );

  const importCustomCards = useCallback(
    (cards: WordCard[]): number => {
      let addedCount = 0;
      updateState((prev) => {
        const existingWords = new Set(prev.customCards.map((c) => c.word.trim().toLowerCase()));
        const unique = cards.filter((c) => {
          const key = c.word.trim().toLowerCase();
          if (!key || existingWords.has(key)) return false;
          existingWords.add(key);
          return true;
        });
        addedCount = unique.length;
        if (!unique.length) return prev;
        const customCards = [...unique, ...prev.customCards].slice(0, 300);
        const saved = [...new Set([...unique.map((c) => c.id), ...prev.saved])];
        const nextWordTags = { ...prev.wordTags };
        for (const c of unique) {
          if (c.tags?.length) nextWordTags[c.id] = c.tags.slice(0, 5);
        }
        const nextState = { ...prev, customCards, saved, wordTags: nextWordTags };
        const { unlockedIds } = evaluateAchievements(nextState, bank);
        return { ...nextState, unlockedAchievements: unlockedIds };
      });
      if (addedCount > 0) note(`Импортировано карточек: ${addedCount}.`);
      return addedCount;
    },
    [bank, note, updateState]
  );

  const setWordTags = useCallback(
    (id: string, tags: string[]) => {
      const cleaned = [...new Set(tags.map((t) => t.trim().toLowerCase().slice(0, 24)).filter(Boolean))].slice(0, 5);
      updateState((prev) => {
        const nextTags = { ...prev.wordTags };
        if (cleaned.length) nextTags[id] = cleaned;
        else delete nextTags[id];
        return { ...prev, wordTags: nextTags };
      });
    },
    [updateState]
  );

  const saveThinkingAiItems = useCallback(
    (mode: ThinkingMode, items: (ThinkingEn2En | ThinkingSituation | ThinkingFrame)[]) => {
      updateState((prev) => {
        const existing = prev.thinkingAiItems?.[mode] ?? [];
        const map = new Map<string, ThinkingEn2En | ThinkingSituation | ThinkingFrame>();
        for (const item of existing) map.set(item.id, item);
        for (const item of items) map.set(item.id, item);
        return {
          ...prev,
          thinkingAiItems: {
            ...prev.thinkingAiItems,
            [mode]: [...map.values()].slice(-60),
          },
        };
      });
    },
    [updateState]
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

  const awardReadingXp = useCallback(
    (amount: number) => {
      if (!Number.isFinite(amount) || amount <= 0) return;
      const gain = Math.min(50, Math.floor(amount));
      updateState((prev) => {
        const todayKey = day();
        const nextDays = { ...prev.days, [todayKey]: (prev.days[todayKey] || 0) + 1 };
        const nextXp = (prev.xp || 0) + gain;
        const preview = { ...prev, days: nextDays, xp: nextXp };
        const { unlockedIds } = evaluateAchievements(preview, bank);
        return { ...preview, unlockedAchievements: unlockedIds };
      });
      note(`Чтение засчитано: +${gain} XP`);
    },
    [bank, note, updateState]
  );

  const addCalques = useCallback(
    (entries: Array<{ prompt: string; userAnswer: string; calque: string; native: string }>) => {
      const cleanEntries = entries.filter((e) => e.calque && e.calque.trim().length > 0);
      if (!cleanEntries.length) return;
      const todayKey = day();
      updateState((prev) => {
        const existingTexts = new Set(prev.savedCalques.map((c) => c.calque.trim().toLowerCase()));
        const added = cleanEntries
          .filter((e) => {
            const key = e.calque.trim().toLowerCase();
            if (existingTexts.has(key)) return false;
            existingTexts.add(key);
            return true;
          })
          .map((e) => ({
            id: `calque-${crypto.randomUUID()}`,
            date: todayKey,
            prompt: e.prompt.slice(0, 300),
            userAnswer: e.userAnswer.slice(0, 300),
            calque: e.calque.trim().slice(0, 400),
            native: e.native.trim().slice(0, 300),
            resolved: false,
          }));
        if (!added.length) return prev;
        return { ...prev, savedCalques: [...added, ...prev.savedCalques].slice(0, 100) };
      });
    },
    [updateState]
  );

  const toggleCalqueResolved = useCallback(
    (id: string) => {
      updateState((prev) => ({
        ...prev,
        savedCalques: prev.savedCalques.map((c) => (c.id === id ? { ...c, resolved: !c.resolved } : c)),
      }));
    },
    [updateState]
  );

  const buyStreakFreeze = useCallback((): boolean => {
    const cur = latestStateRef.current;
    if ((cur.streakFreezes || 0) >= MAX_STREAK_FREEZES) {
      note('У тебя уже максимум заморозок серии (2).');
      return false;
    }
    if ((cur.xp || 0) < STREAK_FREEZE_COST) {
      note(`Нужно ${STREAK_FREEZE_COST} XP для покупки заморозки.`);
      return false;
    }
    updateState((prev) => {
      if ((prev.streakFreezes || 0) >= MAX_STREAK_FREEZES || (prev.xp || 0) < STREAK_FREEZE_COST) {
        return prev;
      }
      return {
        ...prev,
        xp: prev.xp - STREAK_FREEZE_COST,
        streakFreezes: (prev.streakFreezes || 0) + 1,
      };
    });
    note('Заморозка серии добавлена!');
    return true;
  }, [note, updateState]);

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
        syncStatus,
        updateState,
        replaceState,
        buildSession,
        newWorkout,
        answerCard,
        rateFlashCard,
        saveWord,
        addCustomCard,
        updateCustomCard,
        importCustomCards,
        removeCustomCard,
        setWordTags,
        saveThinkingAiItems,
        resetWordErrors,
        awardThinkingXp,
        awardReadingXp,
        addCalques,
        toggleCalqueResolved,
        buyStreakFreeze,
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
