import { createContext, useCallback, useContext, useEffect, useMemo, useState, type ReactNode } from 'react';
import { api } from '@/shared/api/client';
import { buildKnownWordsSet, createReverseChoiceResolver } from '@/shared/lib';
import { allLevels, gameCollection } from '@/entities/word';
import type { ResolvedGapExercise } from '@/entities/grammar';
import type { AppConfig, ContentBootstrap, GrammarTopic, GrammarVisual, ThinkingData, WordCard } from '@/shared/types';

export type { ResolvedGapExercise };

const DEFAULT_CONFIG: AppConfig = {
  accounts: false,
  quota: false,
  localSettings: false,
  aiEnabled: false,
  aiBatch: true,
  aiCount: true,
  aiC1: true,
  aiGapBatch: true,
  customAi: true,
  cardReport: true,
  thinkingAi: true,
};

const RETRY_DELAYS_MS = [600, 1500] as const;

function isValidConfig(cfg: unknown): cfg is AppConfig {
  return Boolean(cfg && typeof cfg === 'object' && typeof (cfg as AppConfig).accounts === 'boolean');
}

function isValidBootstrap(data: unknown): data is ContentBootstrap {
  return Boolean(
    data &&
      typeof data === 'object' &&
      Array.isArray((data as ContentBootstrap).words) &&
      (data as ContentBootstrap).words.length > 0 &&
      Array.isArray((data as ContentBootstrap).grammarTopics)
  );
}

interface ContentContextValue {
  config: AppConfig;
  loading: boolean;
  error: string | null;
  words: WordCard[];
  glosses: Record<string, string[]>;
  levels: string[];
  levelLabels: Map<string, string>;
  authoredDistractors: Record<string, string[]>;
  grammarTopics: GrammarTopic[];
  grammarVisuals: Record<string, GrammarVisual>;
  topicsById: Map<string, GrammarTopic>;
  topicsByGroup: Map<string, GrammarTopic[]>;
  gapBank: Map<string, ResolvedGapExercise>;
  thinkingData: ThinkingData;
  verbHeads: Set<string>;
  knownWords: Set<string>;
  reverseChoices: (id: string, legacy?: boolean) => string[] | undefined;
  reload: () => void;
}

const ContentContext = createContext<ContentContextValue | null>(null);

export function ContentProvider({ children }: { children: ReactNode }) {
  const [config, setConfig] = useState<AppConfig>(DEFAULT_CONFIG);
  const [bootstrap, setBootstrap] = useState<ContentBootstrap | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tick, setTick] = useState(0);

  const reload = useCallback(() => setTick((t) => t + 1), []);

  useEffect(() => {
    let cancelled = false;
    let timerId: ReturnType<typeof setTimeout> | undefined;
    setLoading(true);
    setError(null);

    const load = (attempt: number) => {
      Promise.all([api.getConfig(), api.getBootstrap()])
        .then(([cfg, data]) => {
          if (cancelled) return;
          if (!isValidConfig(cfg) || !isValidBootstrap(data)) {
            throw new Error('Invalid bootstrap payload');
          }
          setConfig(cfg);
          setBootstrap(data);
          setLoading(false);
        })
        .catch(() => {
          if (cancelled) return;
          const delay = RETRY_DELAYS_MS[attempt];
          if (delay !== undefined) {
            timerId = setTimeout(() => load(attempt + 1), delay);
            return;
          }
          setError('Не удалось загрузить данные Wordframe. Попробуй обновить страницу.');
          setLoading(false);
        });
    };

    load(0);
    return () => {
      cancelled = true;
      if (timerId !== undefined) clearTimeout(timerId);
    };
  }, [tick]);

  const value = useMemo<ContentContextValue>(() => {
    const words = bootstrap?.words ?? [];
    const glosses = bootstrap?.glosses ?? {};
    const levels = bootstrap?.levels ?? ['A1', 'A2', 'B1', 'B2', 'C1'];
    const authoredDistractors = bootstrap?.authoredDistractors ?? {};
    const grammarTopics = bootstrap?.grammarTopics ?? [];
    const grammarVisuals = bootstrap?.grammarVisuals ?? {};
    const thinkingData = bootstrap?.thinkingData ?? { en2en: [], situations: [], frames: [] };

    const levelLabels = new Map<string, string>([
      [allLevels, 'Все уровни'],
      ...levels.map((l): [string, string] => [l, l]),
      [gameCollection, gameCollection],
    ]);

    const topicsById = new Map<string, GrammarTopic>(grammarTopics.map((t) => [t.id, t]));
    const topicsByGroup = new Map<string, GrammarTopic[]>();
    for (const topic of grammarTopics) {
      const groupList = topicsByGroup.get(topic.group);
      if (groupList) groupList.push(topic);
      else topicsByGroup.set(topic.group, [topic]);
    }

    const gapBank = new Map<string, ResolvedGapExercise>(
      grammarTopics.flatMap((topic) => topic.exercises.map((ex) => [ex.id, { ...ex, topic }]))
    );

    const verbHeads = new Set(
      words.filter((card) => card.part === 'verb').map((card) => card.word.toLowerCase().split(' ')[0])
    );
    const knownWords = buildKnownWordsSet(words);
    const reverseChoices = createReverseChoiceResolver(words, authoredDistractors);

    return {
      config,
      loading,
      error,
      words,
      glosses,
      levels,
      levelLabels,
      authoredDistractors,
      grammarTopics,
      grammarVisuals,
      topicsById,
      topicsByGroup,
      gapBank,
      thinkingData,
      verbHeads,
      knownWords,
      reverseChoices,
      reload,
    };
  }, [bootstrap, config, error, loading, reload]);

  return <ContentContext.Provider value={value}>{children}</ContentContext.Provider>;
}

export function useContent(): ContentContextValue {
  const ctx = useContext(ContentContext);
  if (!ctx) throw new Error('useContent must be used inside ContentProvider');
  return ctx;
}
