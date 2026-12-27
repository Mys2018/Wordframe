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
import { useNotice } from '@/shared/model';
import { olderAiOptions } from '@/entities/word';
import { workoutKey } from '@/entities/user';
import type { AiSettings, CustomAiConfig, GrammarExercise, WordCard, WordContext } from '@/shared/types';
import { useAppState } from './AppStateContext';
import { useAuth } from './AuthContext';
import { useContent } from './ContentContext';

export interface ModelTestResult {
  label: string;
  speed: string;
  status: string;
  sample?: string;
}

export interface GenerationResult {
  title: string;
  error?: boolean;
  message?: string;
  quota?: string;
  count?: number;
  accept?: () => void;
  matches: () => boolean;
}

interface AiContextValue {
  aiSettings: AiSettings | null;
  settingsLoading: boolean;
  settingsBusy: boolean;
  settingsMessage: string;
  modelTests: Map<string, ModelTestResult>;
  customAi: CustomAiConfig | null;
  usingCustomAi: boolean;
  aiEnabled: boolean;
  aiPending: boolean;
  aiAuto: boolean;
  setAiAuto: (v: boolean) => void;
  pendingWorkout: { kind: 'deck' | 'gap'; matches: () => boolean } | undefined;
  generationResult: GenerationResult | undefined;
  dismissGenerationResult: () => void;
  acceptGenerationResult: () => void;
  aiExamples: Map<string, [string, string, string[]?][]>;
  grammarPendingTopics: Set<string>;
  grammarErrors: Map<string, string>;
  cancelGrammarExamples: (topicId: string) => void;
  dismissGrammarError: (topicId: string) => void;
  loadSettings: () => Promise<void>;
  saveAiSettings: (
    payload: { model: string; keySource?: 'shared' | 'personal'; apiKey?: string; clearPersonalKey?: boolean },
    testBoth: boolean
  ) => Promise<void>;
  saveCustomAi: (cfg: CustomAiConfig) => void;
  disableCustomAi: () => void;
  refreshQuota: () => Promise<void>;
  generate: (kind: 'context' | 'examples' | 'gap' | 'deck', auto?: boolean, explicitTopicId?: string) => Promise<void>;
}

const AiContext = createContext<AiContextValue | null>(null);

function readInitialCustomAi(available: boolean): CustomAiConfig | null {
  if (!available) return null;
  try {
    const raw =
      sessionStorage.getItem('wordframe-custom-ai') ??
      localStorage.getItem('wordframe-custom-ai');
    return JSON.parse(raw || 'null');
  } catch {
    return null;
  }
}

export function AiProvider({ children }: { children: ReactNode }) {
  const { config, levels, words, grammarTopics, topicsById, gapBank, verbHeads } = useContent();
  const { user } = useAuth();
  const {
    state,
    route,
    page,
    activeSession,
    aiCount,
    updateState,
    buildSession,
    setFiltersOpen,
  } = useAppState();
  const { note } = useNotice();

  const [customAi, setCustomAiState] = useState<CustomAiConfig | null>(() =>
    readInitialCustomAi(config.customAi)
  );
  const [aiSettings, setAiSettings] = useState<AiSettings | null>(null);
  const [settingsLoading, setSettingsLoading] = useState(false);
  const [settingsBusy, setSettingsBusy] = useState(false);
  const [settingsMessage, setSettingsMessage] = useState('');
  const [modelTests, setModelTests] = useState<Map<string, ModelTestResult>>(() => new Map());

  const [aiPending, setAiPending] = useState(false);
  const [aiAuto, setAiAuto] = useState(false);
  const [pendingWorkout, setPendingWorkout] = useState<
    { kind: 'deck' | 'gap'; matches: () => boolean } | undefined
  >(undefined);
  const [generationResult, setGenerationResult] = useState<GenerationResult | undefined>(undefined);
  const [aiExamples, setAiExamples] = useState<Map<string, [string, string, string[]?][]>>(
    () => new Map()
  );
  const [grammarPendingTopics, setGrammarPendingTopics] = useState<Set<string>>(() => new Set());
  const [grammarErrors, setGrammarErrors] = useState<Map<string, string>>(() => new Map());
  const grammarControllersRef = useRef<Map<string, AbortController>>(new Map());
  const grammarCanceledRef = useRef<Set<string>>(new Set());

  const stateRef = useRef(state);
  stateRef.current = state;
  const routeRef = useRef(route);
  routeRef.current = route;
  const sessionRef = useRef(activeSession);
  sessionRef.current = activeSession;

  const usingCustomAi = Boolean(customAi?.enabled);
  const aiEnabled = usingCustomAi || Boolean(aiSettings?.configured ?? config.aiEnabled);

  const refreshQuota = useCallback(async () => {
    if (!config.quota || !user) return;
    try {
      const data = await api.getSettings();
      setAiSettings(data);
    } catch {}
  }, [config.quota, user]);

  useEffect(() => {
    if (user && config.quota) {
      void refreshQuota();
    }
  }, [config.quota, refreshQuota, user]);

  const loadSettings = useCallback(async () => {
    if (settingsLoading) return;
    setSettingsLoading(true);
    setSettingsMessage('');
    try {
      const data = await api.getSettings();
      setAiSettings(data);
    } catch {
      setSettingsMessage('Не удалось загрузить настройки.');
    } finally {
      setSettingsLoading(false);
    }
  }, [settingsLoading]);

  const saveAiSettings = useCallback(
    async (
      payload: { model: string; keySource?: 'shared' | 'personal'; apiKey?: string; clearPersonalKey?: boolean },
      testBoth: boolean
    ) => {
      if (settingsBusy) return;
      setSettingsBusy(true);
      setSettingsMessage('');
      try {
        const saved = await api.saveSettings(payload);
        setAiSettings(saved);
        setSettingsMessage('Настройки сохранены.');
        const nextTests = new Map<string, ModelTestResult>();
        setModelTests(nextTests);
        if (testBoth) {
          if (!usingCustomAi && !saved.configured) {
            setSettingsMessage('Добавь ключ, чтобы проверить модели.');
            return;
          }
          for (const model of saved.models) {
            const entry: ModelTestResult = {
              label: model.label,
              speed: model.speed,
              status: 'Проверяю…',
            };
            nextTests.set(model.id, entry);
            setModelTests(new Map(nextTests));
            try {
              const data = await api.testModel(model.id);
              entry.status = 'Получено упражнение.';
              entry.sample = data.sentence.replace('___', () => data.answers[0]);
            } catch (err) {
              entry.status = err instanceof Error ? err.message : 'Ошибка проверки.';
            }
            setModelTests(new Map(nextTests));
          }
        }
      } catch (err) {
        setSettingsMessage(err instanceof Error ? err.message : 'Не удалось сохранить настройки.');
      } finally {
        setSettingsBusy(false);
      }
    },
    [settingsBusy, usingCustomAi]
  );

  const saveCustomAi = useCallback(
    (cfg: CustomAiConfig) => {
      setCustomAiState(cfg);
      try {
        if (cfg.persist) {
          localStorage.setItem('wordframe-custom-ai', JSON.stringify(cfg));
          sessionStorage.removeItem('wordframe-custom-ai');
        } else {
          sessionStorage.setItem('wordframe-custom-ai', JSON.stringify(cfg));
          localStorage.removeItem('wordframe-custom-ai');
        }
      } catch {}
      note(cfg.persist ? 'Свой API подключён и сохранён в этом браузере.' : 'Свой API выбран для генерации.');
    },
    [note]
  );

  const disableCustomAi = useCallback(() => {
    setCustomAiState(null);
    try {
      sessionStorage.removeItem('wordframe-custom-ai');
      localStorage.removeItem('wordframe-custom-ai');
    } catch {}
  }, []);

  const cancelGrammarExamples = useCallback((topicId: string) => {
    const ctrl = grammarControllersRef.current.get(topicId);
    if (ctrl) {
      grammarCanceledRef.current.add(topicId);
      ctrl.abort();
      grammarControllersRef.current.delete(topicId);
    }
    setGrammarPendingTopics((prev) => {
      if (!prev.has(topicId)) return prev;
      const next = new Set(prev);
      next.delete(topicId);
      return next;
    });
  }, []);

  const dismissGrammarError = useCallback((topicId: string) => {
    setGrammarErrors((prev) => {
      if (!prev.has(topicId)) return prev;
      const next = new Map(prev);
      next.delete(topicId);
      return next;
    });
  }, []);

  const generationQuotaText = useCallback(
    (data: { quotaCharged?: number | null } | null | undefined, sharedExpected: boolean): string => {
      if (data?.quotaCharged === null) return 'Общий лимит здесь не используется.';
      if (data?.quotaCharged === 0) return 'Общий лимит не списан.';
      if (typeof data?.quotaCharged === 'number' && Number.isInteger(data.quotaCharged) && data.quotaCharged > 0) {
        return `Списано из общего лимита: ${data.quotaCharged}.`;
      }
      return sharedExpected ? 'Списание общего лимита не удалось подтвердить.' : '';
    },
    []
  );

  const dismissGenerationResult = useCallback(() => setGenerationResult(undefined), []);
  const acceptGenerationResult = useCallback(() => {
    if (!generationResult?.matches() || !generationResult.accept) return;
    generationResult.accept();
    setGenerationResult(undefined);
  }, [generationResult]);

  const generateGapBatch = useCallback(async () => {
    const s = sessionRef.current;
    const st = stateRef.current;
    const count = st.gapCount;
    const originalHash = window.location.hash;
    const originalTopic = st.gapTopic;
    if (!config.aiGapBatch) {
      note('Для создания подборки пропусков требуется обновить сервер.');
      return;
    }
    if (!Number.isInteger(count) || count < 1 || count > 20) {
      note('Укажи количество карточек от 1 до 20.');
      return;
    }
    const sharedExpected = Boolean(config.quota && user && !usingCustomAi && aiSettings?.keySource !== 'personal');
    const matches = () =>
      window.location.hash === originalHash &&
      stateRef.current.mode === 'gap' &&
      stateRef.current.activeAiDeck &&
      stateRef.current.gapTopic === originalTopic &&
      !stateRef.current.review;

    setAiPending(true);
    setGenerationResult(undefined);
    setPendingWorkout({ kind: 'gap', matches });

    try {
      const history = [
        ...st.aiGapHistory,
        ...Object.values(s.aiGaps ?? {}).map((item) => item.sentence),
      ]
        .filter((v) => typeof v === 'string' && v.length <= 280)
        .slice(-50);
      const theme = st.aiTheme.trim();
      const data = await api.generate(
        {
          kind: 'gap-batch',
          topic: originalTopic,
          count,
          history,
          sentenceStyle: st.sentenceStyle,
          ...(theme ? { theme } : {}),
        },
        customAi
      );
      if (!matches()) return;
      const cards = (data as { cards?: GrammarExercise[] }).cards;
      if (!Array.isArray(cards) || !cards.length || cards.length > count) {
        setGenerationResult({
          title: 'Генерация не удалась',
          error: true,
          message: 'Сервер вернул подборку в неверном формате.',
          quota: generationQuotaText(data, sharedExpected),
          matches,
        });
        return;
      }

      const apply = () => {
        const fresh = buildSession([], 'gap');
        fresh.aiGaps = {};
        for (const card of cards) {
          const id = `ai-gap-${crypto.randomUUID()}`;
          fresh.ids.push(id);
          fresh.aiGaps[id] = card;
        }
        updateState((prev) => ({
          ...prev,
          aiGapHistory: [...new Set([...history, ...cards.map((c) => c.sentence)])].slice(-100),
          sessions: { ...prev.sessions, [workoutKey(prev)]: fresh },
        }));
      };

      const partial = cards.length < count;
      if (!partial) {
        apply();
        setGenerationResult({
          title: `Готово ${cards.length} из ${count}`,
          quota: generationQuotaText(data, sharedExpected),
          matches,
        });
      } else {
        setGenerationResult({
          title: `Готово ${cards.length} из ${count}`,
          message: 'Остальные задания не прошли проверку.',
          quota: generationQuotaText(data, sharedExpected),
          count: cards.length,
          accept: apply,
          matches,
        });
      }
    } catch (err) {
      if (matches()) {
        const errData = err instanceof ApiError ? (err.data as { quotaCharged?: number | null }) : null;
        setGenerationResult({
          title: 'Генерация не удалась',
          error: true,
          message: err instanceof Error ? err.message : 'Не удалось получить ответ сервера. Попробуй ещё раз.',
          quota: generationQuotaText(errData, sharedExpected),
          matches,
        });
      }
    } finally {
      void refreshQuota();
      setAiPending(false);
      setPendingWorkout(undefined);
    }
  }, [
    aiSettings?.keySource,
    buildSession,
    config.aiGapBatch,
    config.quota,
    customAi,
    generationQuotaText,
    note,
    refreshQuota,
    updateState,
    user,
    usingCustomAi,
  ]);

  const generate = useCallback(
    async (kind: 'context' | 'examples' | 'gap' | 'deck', auto = false, explicitTopicId?: string) => {
      if (!aiEnabled) return;
      const st = stateRef.current;

      if (kind === 'examples') {
        const topicId = explicitTopicId ?? (topicsById.get(routeRef.current[1]) ?? grammarTopics[0])?.id;
        if (!topicId || grammarControllersRef.current.has(topicId)) return;
        const controller = new AbortController();
        grammarControllersRef.current.set(topicId, controller);
        grammarCanceledRef.current.delete(topicId);
        setGrammarPendingTopics((prev) => new Set(prev).add(topicId));
        setGrammarErrors((prev) => {
          if (!prev.has(topicId)) return prev;
          const next = new Map(prev);
          next.delete(topicId);
          return next;
        });
        const timeoutId = window.setTimeout(() => controller.abort(), 60_000);
        try {
          const theme = st.aiTheme.trim();
          const data = await api.generate(
            {
              kind: 'examples',
              id: topicId,
              sentenceStyle: st.sentenceStyle,
              ...(theme ? { theme } : {}),
            },
            customAi,
            controller.signal
          );
          const examples = (data as { examples?: [string, string, string[]?][] }).examples ?? [];
          if (examples.length) {
            setAiExamples((prev) => {
              const next = new Map(prev);
              const existing = next.get(topicId) ?? [];
              next.set(topicId, [...existing, ...examples].slice(-6));
              return next;
            });
          }
        } catch (err) {
          const wasCanceled = grammarCanceledRef.current.has(topicId);
          if (!wasCanceled) {
            const isAbort = err instanceof DOMException && err.name === 'AbortError';
            const msg = isAbort
              ? 'Модель не успела ответить за 60 секунд. Попробуй ещё раз.'
              : err instanceof Error
                ? err.message
                : 'Не удалось получить примеры. Попробуй ещё раз.';
            setGrammarErrors((prev) => new Map(prev).set(topicId, msg));
          }
        } finally {
          window.clearTimeout(timeoutId);
          grammarControllersRef.current.delete(topicId);
          grammarCanceledRef.current.delete(topicId);
          setGrammarPendingTopics((prev) => {
            if (!prev.has(topicId)) return prev;
            const next = new Set(prev);
            next.delete(topicId);
            return next;
          });
          void refreshQuota();
        }
        return;
      }

      if (aiPending) return;
      if (kind === 'gap' && !auto && st.activeAiDeck && !st.review) {
        await generateGapBatch();
        return;
      }

      const batch = kind === 'deck';
      const requestedCount = aiCount;
      const s = sessionRef.current;
      const cardId = s?.ids[s.pos];
      const originalHash = window.location.hash;
      const originalMode = st.mode;
      const originalLevel = st.level;
      const originalPart = st.part;
      const sharedExpected = Boolean(config.quota && user && !usingCustomAi && aiSettings?.keySource !== 'personal');

      const matches = () =>
        window.location.hash === originalHash &&
        (batch
          ? stateRef.current.mode !== 'gap' &&
            stateRef.current.activeAiDeck &&
            stateRef.current.level === originalLevel &&
            stateRef.current.part === originalPart &&
            !stateRef.current.review
          : stateRef.current.mode === originalMode && sessionRef.current.ids[sessionRef.current.pos] === cardId);

      const currentEx = s && cardId ? (s.aiGaps?.[cardId] ?? gapBank.get(cardId)) : undefined;
      const gapTopic =
        kind === 'gap'
          ? (currentEx?.topicId ? topicsById.get(currentEx.topicId) : undefined) ??
            topicsById.get(st.gapTopic) ??
            grammarTopics[Math.floor(Math.random() * grammarTopics.length)]
          : null;
      const id = batch ? 'deck' : kind === 'gap' ? gapTopic?.id : cardId;
      if (!id) return;

      if (batch && st.level === 'C1' && !config.aiC1) {
        note('Для ИИ-подборок C1 требуется обновить сервер.');
        return;
      }
      if (batch && (!Number.isInteger(requestedCount) || requestedCount < 1 || requestedCount > 20)) {
        note('Укажи количество карточек от 1 до 20.');
        setFiltersOpen(true);
        return;
      }
      if (batch && st.aiCards.length + requestedCount > 800) {
        note('Достигнут предел истории подборок. Новая пачка не создана.');
        return;
      }
      if (kind === 'gap' && s && Object.keys(s.aiGaps ?? {}).length >= 10) {
        note('В этой подборке уже десять заданий от ИИ. Открой новую подборку для продолжения.');
        return;
      }

      setAiPending(true);
      setGenerationResult(undefined);
      if (batch) setPendingWorkout({ kind: 'deck', matches });

      try {
        const theme = st.aiTheme.trim();
        const payload = batch
          ? {
              kind,
              level: levels.includes(st.level) ? st.level : 'B1',
              part: st.part,
              count: requestedCount,
              sentenceStyle: st.sentenceStyle,
              ...(theme ? { theme } : {}),
              history: st.aiCards.map((c) => [c.word, c.sentence]),
            }
          : {
              kind,
              id,
              sentenceStyle: st.sentenceStyle,
              ...(theme ? { theme } : {}),
            };

        const data = await api.generate(payload, customAi);
        if (!matches()) return;

        if (batch) {
          const cards = (data as { cards?: WordCard[] }).cards;
          if (!Array.isArray(cards) || !cards.length || cards.length > requestedCount) {
            setGenerationResult({
              title: 'Генерация не удалась',
              error: true,
              message: 'Сервер вернул подборку в неверном формате.',
              quota: generationQuotaText(data, sharedExpected),
              matches,
            });
            return;
          }

          const apply = () => {
            const enriched = cards.map((card) => {
              const pairs = olderAiOptions(card, originalPart === 'phrasal', verbHeads, words);
              return {
                ...card,
                ...(pairs ? { ...pairs, part: 'verb', phrasal: true } : {}),
                id: `ai-word-${crypto.randomUUID()}`,
              };
            });
            updateState((prev) => {
              const nextSessions = { ...prev.sessions };
              for (const k of Object.keys(nextSessions)) {
                if (k.startsWith('ai-deck:')) delete nextSessions[k];
              }
              return {
                ...prev,
                aiCards: [...prev.aiCards, ...enriched],
                aiDeckIds: enriched.map((c) => c.id),
                aiDeckFilter: { level: originalLevel, part: originalPart },
                sessions: nextSessions,
              };
            });
            setFiltersOpen(false);
          };

          const partial = cards.length < requestedCount;
          if (!partial) {
            apply();
            setGenerationResult({
              title: `Готово ${cards.length} из ${requestedCount}`,
              quota: generationQuotaText(data, sharedExpected),
              matches,
            });
          } else {
            setGenerationResult({
              title: `Готово ${cards.length} из ${requestedCount}`,
              message: 'Остальные задания не прошли проверку.',
              quota: generationQuotaText(data, sharedExpected),
              count: cards.length,
              accept: apply,
              matches,
            });
          }
          return;
        }

        if (kind === 'context' && cardId) {
          const ctxData = data as WordContext;
          updateState((prev) => {
            const wKey = workoutKey(prev);
            const cur = prev.review ?? prev.sessions[wKey] ?? sessionRef.current;
            const updatedSession = {
              ...cur,
              aiContexts: { ...(cur.aiContexts ?? {}), [cardId]: ctxData },
              contexts: { ...(cur.contexts ?? {}), [cardId]: 'ai' as const },
            };
            return prev.review
              ? { ...prev, review: updatedSession }
              : { ...prev, sessions: { ...prev.sessions, [wKey]: updatedSession } };
          });
          return;
        }

        if (kind === 'gap') {
          const ex = data as GrammarExercise;
          const exerciseId = `ai-gap-${crypto.randomUUID()}`;
          updateState((prev) => {
            const wKey = workoutKey(prev);
            const cur = prev.review ?? prev.sessions[wKey] ?? sessionRef.current;
            const nextIds = [...cur.ids];
            let nextPos = cur.pos;
            if (!auto && cardId && cur.answers[cardId] !== undefined) nextPos++;
            nextIds.splice(nextPos, auto ? 1 : 0, exerciseId);
            const updatedSession = {
              ...cur,
              ids: nextIds,
              pos: nextPos,
              aiGaps: { ...(cur.aiGaps ?? {}), [exerciseId]: { ...ex, topicId: id } },
            };
            return prev.review
              ? { ...prev, review: updatedSession }
              : { ...prev, sessions: { ...prev.sessions, [wKey]: updatedSession } };
          });
        }
      } catch (err) {
        if (matches()) {
          const errData = err instanceof ApiError ? (err.data as { quotaCharged?: number | null }) : null;
          setGenerationResult({
            title: 'Генерация не удалась',
            error: true,
            message: err instanceof Error ? err.message : 'Не удалось получить ответ сервера. Попробуй ещё раз.',
            quota: generationQuotaText(errData, sharedExpected),
            matches,
          });
        }
        if (auto) setAiAuto(false);
      } finally {
        void refreshQuota();
        setAiPending(false);
        setPendingWorkout(undefined);
      }
    },
    [
      aiCount,
      aiEnabled,
      aiPending,
      aiSettings?.keySource,
      config.aiC1,
      config.quota,
      customAi,
      gapBank,
      generateGapBatch,
      generationQuotaText,
      grammarTopics,
      levels,
      note,
      refreshQuota,
      setFiltersOpen,
      topicsById,
      updateState,
      user,
      usingCustomAi,
      verbHeads,
      words,
    ]
  );

  useEffect(() => {
    if (generationResult && !generationResult.matches()) {
      setGenerationResult(undefined);
    }
  }, [page, route, generationResult]);

  const value = useMemo<AiContextValue>(
    () => ({
      aiSettings,
      settingsLoading,
      settingsBusy,
      settingsMessage,
      modelTests,
      customAi,
      usingCustomAi,
      aiEnabled,
      aiPending,
      aiAuto,
      setAiAuto,
      pendingWorkout,
      generationResult,
      dismissGenerationResult,
      acceptGenerationResult,
      aiExamples,
      grammarPendingTopics,
      grammarErrors,
      cancelGrammarExamples,
      dismissGrammarError,
      loadSettings,
      saveAiSettings,
      saveCustomAi,
      disableCustomAi,
      refreshQuota,
      generate,
    }),
    [
      acceptGenerationResult,
      aiAuto,
      aiEnabled,
      aiExamples,
      aiPending,
      aiSettings,
      cancelGrammarExamples,
      customAi,
      disableCustomAi,
      dismissGenerationResult,
      dismissGrammarError,
      generate,
      generationResult,
      grammarErrors,
      grammarPendingTopics,
      loadSettings,
      modelTests,
      pendingWorkout,
      refreshQuota,
      saveAiSettings,
      saveCustomAi,
      settingsBusy,
      settingsLoading,
      settingsMessage,
      usingCustomAi,
    ]
  );

  return <AiContext.Provider value={value}>{children}</AiContext.Provider>;
}

export function useAi(): AiContextValue {
  const ctx = useContext(AiContext);
  if (!ctx) throw new Error('useAi must be used inside AiProvider');
  return ctx;
}
