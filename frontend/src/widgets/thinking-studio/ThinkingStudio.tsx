import { useCallback, useEffect, useMemo, useRef, useState, type FormEvent, type KeyboardEvent } from 'react';
import { useAi, useAppState, useContent } from '@/entities/session';
import { useNotice } from '@/shared/model';
import {
  buildThinkingSession,
  isThinkingDone,
  thinkingLevelLabels,
  thinkingLevels,
  thinkingModes,
  thinkingPool,
} from '@/entities/thinking';
import { ThinkingDialogueCard } from '@/features/thinking-dialogue';
import { ThinkingEn2EnCard } from '@/features/thinking-en2en';
import { ThinkingFrameCard } from '@/features/thinking-frame';
import { ThinkingSituationCard } from '@/features/thinking-situation';
import { api } from '@/shared/api/client';
import { day, shuffle, speakText } from '@/shared/lib';
import type {
  Assessment,
  ChunkDetail,
  ThinkingEn2En,
  ThinkingEvalResult,
  ThinkingFrame,
  ThinkingLevelFilter,
  ThinkingMode,
  ThinkingSessionState,
  ThinkingSituation,
  WordCard,
} from '@/shared/types';
import { buttonStyles, Icon, panelStyles } from '@/shared/ui';
import styles from './ThinkingStudio.module.css';

function ThinkingAiFeedback({
  ev,
  speechRate,
  onSaveChunk,
  savingChunk,
}: {
  ev: ThinkingEvalResult;
  speechRate: number;
  onSaveChunk: (chunk: string, detail?: ChunkDetail) => void;
  savingChunk: string | null;
}) {
  const { note } = useNotice();
  const score = Math.max(1, Math.min(5, Number(ev.score) || 1));
  const toneClass = score >= 4 ? styles.scoreHigh : score === 3 ? styles.scoreMid : styles.scoreLow;

  return (
    <div className={`${styles.thinkingAiFeedback} ${toneClass}`} role="status">
      <div className={styles.thinkingAiHead}>
        <div className={styles.thinkingScoreBadge}>
          <strong>{score} / 5</strong>
          <span className={styles.scorePips} aria-hidden="true">
            {Array.from({ length: 5 }, (_, i) => (
              <span
                key={i}
                className={`${styles.scorePip} ${i < score ? styles.filled : ''}`}
              />
            ))}
          </span>
        </div>
        <p className={styles.thinkingAiVerdict}>{ev.verdict || ''}</p>
      </div>

      {ev.corrected && (
        <div className={styles.thinkingAiSection}>
          <span className={styles.thinkingAiLabel}>Исправленный вариант</span>
          <div className={styles.thinkingModelLine}>
            <span lang="en">{ev.corrected}</span>
            <button
              type="button"
              className={buttonStyles.iconbtn}
              aria-label="Прослушать фразу"
              title="Прослушать фразу"
              onClick={() => speakText(ev.corrected!, speechRate, note)}
            >
              <Icon name="volume" />
            </button>
          </div>
        </div>
      )}

      {ev.native && (
        <div className={styles.thinkingAiSection}>
          <span className={styles.thinkingAiLabel}>Как скажет носитель</span>
          <div className={`${styles.thinkingModelLine} ${styles.thinkingNativeLine}`}>
            <span lang="en">{ev.native}</span>
            <button
              type="button"
              className={buttonStyles.iconbtn}
              aria-label="Прослушать фразу"
              title="Прослушать фразу"
              onClick={() => speakText(ev.native!, speechRate, note)}
            >
              <Icon name="volume" />
            </button>
          </div>
        </div>
      )}

      {ev.calque && ev.calque.trim() && (
        <div className={`${styles.thinkingAiSection} ${styles.thinkingCalqueBox}`}>
          <span className={styles.thinkingAiLabel}>Калька с русского</span>
          <p>{ev.calque}</p>
        </div>
      )}

      {Array.isArray(ev.chunks) && ev.chunks.length > 0 && (
        <div className={styles.thinkingAiSection}>
          <span className={styles.thinkingAiLabel}>Полезные блоки</span>
          <div className={styles.thinkingAiChunks}>
            {ev.chunks.map((c) => {
              const detail = ev.chunkDetails?.find((d) => d.phrase.toLowerCase() === c.toLowerCase());
              const isSaving = savingChunk === c;
              return (
                <span key={c} style={{ display: 'inline-flex', alignItems: 'center', gap: '4px' }}>
                  <button
                    type="button"
                    className={styles.thinkingChunkPill}
                    lang="en"
                    title={detail ? detail.translationRu : 'Прослушать'}
                    onClick={() => speakText(c, speechRate, note)}
                  >
                    {c}
                    <Icon name="volume" />
                  </button>
                  <button
                    type="button"
                    className={buttonStyles.iconbtn}
                    disabled={isSaving}
                    aria-label={`Сохранить «${c}» в словарь`}
                    title={detail ? `Добавить «${detail.translationRu}» в словарь` : 'Сгенерировать карточку и добавить в словарь'}
                    onClick={() => onSaveChunk(c, detail)}
                  >
                    <Icon name={isSaving ? 'refresh' : 'plus'} />
                  </button>
                </span>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

const THINKING_SESSIONS_STORAGE_KEY = 'wf-thinking-sessions-v1';

function loadStoredThinkingSessions(): Map<string, ThinkingSessionState> {
  try {
    const raw = sessionStorage.getItem(THINKING_SESSIONS_STORAGE_KEY);
    if (!raw) return new Map();
    const parsed = JSON.parse(raw) as Record<string, ThinkingSessionState>;
    return new Map(Object.entries(parsed));
  } catch {
    return new Map();
  }
}

export function ThinkingStudio() {
  const { config, thinkingData } = useContent();
  const {
    state,
    updateState,
    awardThinkingXp,
    addCustomCard,
    saveThinkingAiItems,
    addCalques,
    toggleCalqueResolved,
    navigate,
  } = useAppState();
  const { aiEnabled, customAi, refreshQuota } = useAi();
  const { note } = useNotice();

  const [sessions, setSessions] = useState<Map<string, ThinkingSessionState>>(loadStoredThinkingSessions);
  const [aiTheme, setAiTheme] = useState('');
  const [evalPending, setEvalPending] = useState(false);
  const [genPending, setGenPending] = useState(false);
  const [genStatus, setGenStatus] = useState('');
  const [savingChunk, setSavingChunk] = useState<string | null>(null);
  const [calquesOpen, setCalquesOpen] = useState(false);

  const mergedThinkingData = useMemo(
    () => ({
      en2en: [
        ...thinkingData.en2en,
        ...((state.thinkingAiItems?.en2en ?? []) as ThinkingEn2En[]).filter(
          (ai) => !thinkingData.en2en.some((base) => base.id === ai.id)
        ),
      ],
      situations: [
        ...thinkingData.situations,
        ...((state.thinkingAiItems?.situation ?? []) as ThinkingSituation[]).filter(
          (ai) => !thinkingData.situations.some((base) => base.id === ai.id)
        ),
      ],
      frames: [
        ...thinkingData.frames,
        ...((state.thinkingAiItems?.frame ?? []) as ThinkingFrame[]).filter(
          (ai) => !thinkingData.frames.some((base) => base.id === ai.id)
        ),
      ],
    }),
    [state.thinkingAiItems, thinkingData]
  );

  useEffect(() => {
    try {
      sessionStorage.setItem(
        THINKING_SESSIONS_STORAGE_KEY,
        JSON.stringify(Object.fromEntries(sessions.entries()))
      );
    } catch {}
  }, [sessions]);

  const handleSaveChunkToDict = useCallback(
    async (chunk: string, detail?: ChunkDetail) => {
      const clean = chunk.trim();
      if (!clean) return;
      const lvl = ['A2', 'B1', 'B2', 'C1'].includes(state.thinkingLevel) ? state.thinkingLevel : 'B1';
      if (detail) {
        const card: WordCard = {
          id: `custom-word-${crypto.randomUUID()}`,
          level: lvl,
          part: 'verb',
          word: detail.phrase,
          right: detail.translationRu,
          sentence: detail.example.includes('[') ? detail.example : `[${detail.phrase}]`,
          translation: detail.exampleRu,
          options: [detail.translationRu, 'отложить на потом', 'перепроверить план', 'уточнить детали'],
          tags: ['мышление'],
        };
        addCustomCard(card);
        return;
      }
      if (!aiEnabled) {
        note('Чтобы сохранить фразу с переводом, добавь её в «Словаре» или подключи ключ ИИ.');
        navigate('dictionary');
        return;
      }
      if (savingChunk) return;
      setSavingChunk(clean);
      try {
        const data = await api.generate(
          { kind: 'custom-card', word: clean, level: lvl, part: clean.includes(' ') ? 'phrasal' : 'verb' },
          customAi
        );
        const generated = (data as { card?: WordCard }).card;
        if (!generated) {
          note('Не удалось получить перевод выражения. Добавь его вручную в Словаре.');
          return;
        }
        addCustomCard({
          ...generated,
          id: `custom-word-${crypto.randomUUID()}`,
          tags: ['мышление'],
        });
      } catch (err) {
        note(err instanceof Error ? err.message : 'Не удалось создать карточку для фразы.');
      } finally {
        setSavingChunk(null);
        void refreshQuota();
      }
    },
    [addCustomCard, aiEnabled, customAi, navigate, note, refreshQuota, savingChunk, state.thinkingLevel]
  );

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const enInputRef = useRef<HTMLInputElement | null>(null);
  const enNextRef = useRef<HTMLButtonElement | null>(null);

  const mode = state.thinkingMode;
  const level = state.thinkingLevel;
  const sessionKey = `${mode}:${level}`;
  const aiReady = config.thinkingAi && aiEnabled;

  const session = useMemo(() => {
    if (mode === 'dialogue') {
      return buildThinkingSession(mergedThinkingData, 'en2en', level, state.thinkingDone);
    }
    const existing = sessions.get(sessionKey);
    if (existing) return existing;
    return buildThinkingSession(mergedThinkingData, mode, level, state.thinkingDone);
  }, [level, mergedThinkingData, mode, sessionKey, sessions, state.thinkingDone]);

  // Persist lazily created session into map so pos/answers survive re-renders
  useEffect(() => {
    if (mode === 'dialogue') return;
    if (!sessions.has(sessionKey)) {
      setSessions((prev) => {
        if (prev.has(sessionKey)) return prev;
        const next = new Map(prev);
        next.set(sessionKey, session);
        return next;
      });
    }
  }, [mode, session, sessionKey, sessions]);

  const mutateSession = useCallback(
    (updater: (cur: ThinkingSessionState) => ThinkingSessionState) => {
      setSessions((prev) => {
        const cur = prev.get(sessionKey) ?? buildThinkingSession(mergedThinkingData, mode, level, state.thinkingDone);
        const next = new Map(prev);
        next.set(sessionKey, updater(cur));
        return next;
      });
    },
    [level, mergedThinkingData, mode, sessionKey, state.thinkingDone]
  );

  const markDoneAndActivity = useCallback(
    (cardId: string, score?: number, countDay = true) => {
      const alreadyCounted = Boolean(session.counted[cardId]);
      if (countDay && !alreadyCounted) {
        mutateSession((cur) => ({
          ...cur,
          counted: { ...cur.counted, [cardId]: true },
        }));
      }
      awardThinkingXp(cardId, score, countDay && !alreadyCounted);
    },
    [awardThinkingXp, mutateSession, session.counted]
  );

  const handleEn2EnAnswer = useCallback(
    (val: number, response?: string, assessment?: Assessment) => {
      const card = session.items[session.pos] as ThinkingEn2En | undefined;
      if (!card || session.mode !== 'en2en' || session.answers[card.id] !== undefined) return;
      mutateSession((cur) => ({
        ...cur,
        answers: { ...cur.answers, [card.id]: val },
        responses: response !== undefined ? { ...cur.responses, [card.id]: response } : cur.responses,
        assessments: assessment ? { ...cur.assessments, [card.id]: assessment } : cur.assessments,
      }));
      if (val === 0) {
        markDoneAndActivity(card.id, 5, true);
      } else if (val !== -1) {
        const alreadyCounted = Boolean(session.counted[card.id]);
        if (!alreadyCounted) {
          mutateSession((cur) => ({
            ...cur,
            counted: { ...cur.counted, [card.id]: true },
          }));
          updateState((prev) => {
            const todayKey = day();
            return {
              ...prev,
              days: { ...prev.days, [todayKey]: (prev.days[todayKey] || 0) + 1 },
            };
          });
        }
      }
    },
    [markDoneAndActivity, mutateSession, session.answers, session.counted, session.items, session.mode, session.pos, updateState]
  );

  const handleNext = useCallback(() => {
    mutateSession((cur) => ({
      ...cur,
      pos: cur.pos < cur.items.length ? cur.pos + 1 : cur.pos,
    }));
    window.setTimeout(() => {
      if (!window.matchMedia('(max-width: 680px)').matches) {
        enInputRef.current?.focus({ preventScroll: true });
        textareaRef.current?.focus({ preventScroll: true });
      }
    }, 0);
  }, [mutateSession]);

  const handleSkip = useCallback(() => {
    const card = session.items[session.pos];
    if (!card) return;
    if (session.mode === 'en2en' && session.answers[card.id] === undefined) {
      handleEn2EnAnswer(-1);
      return;
    }
    mutateSession((cur) => ({ ...cur, pos: cur.pos + 1 }));
  }, [handleEn2EnAnswer, mutateSession, session.answers, session.items, session.mode, session.pos]);

  const handleNewSession = () => {
    setSessions((prev) => {
      const next = new Map(prev);
      next.set(sessionKey, buildThinkingSession(mergedThinkingData, mode, level, state.thinkingDone));
      return next;
    });
    setGenStatus('');
  };

  const handleToggleReveal = useCallback(() => {
    const card = session.items[session.pos];
    if (!card) return;
    const nextRevealed = !session.revealed[card.id];
    mutateSession((cur) => ({
      ...cur,
      revealed: { ...cur.revealed, [card.id]: nextRevealed },
    }));
    const hasWrittenAnswer = (session.responses[card.id] ?? '').trim().length > 0;
    if (nextRevealed && hasWrittenAnswer) {
      markDoneAndActivity(card.id, undefined, true);
    }
  }, [markDoneAndActivity, mutateSession, session.items, session.pos, session.responses, session.revealed]);

  const handleInsertChunk = (val: string) => {
    const ta = textareaRef.current;
    const card = session.items[session.pos];
    if (!ta || !card || !val) return;
    const start = ta.selectionStart ?? ta.value.length;
    const end = ta.selectionEnd ?? ta.value.length;
    const before = ta.value.slice(0, start);
    const after = ta.value.slice(end);
    const needBefore = before.length > 0 && !/[\s([{"']$/.test(before);
    const needAfter = after.length > 0 && !/^[\s.,!?;:)\]}"']/.test(after);
    const insert = `${needBefore ? ' ' : ''}${val}${needAfter ? ' ' : ''}`;
    const nextVal = (before + insert + after).slice(0, 500);
    mutateSession((cur) => ({
      ...cur,
      responses: { ...cur.responses, [card.id]: nextVal },
    }));
    const cursor = Math.min(nextVal.length, before.length + insert.length);
    window.setTimeout(() => {
      ta.focus();
      ta.setSelectionRange(cursor, cursor);
    }, 0);
  };

  const handleEvaluate = useCallback(async () => {
    if (evalPending) return;
    const card = session.items[session.pos];
    if (!card || !['situation', 'frame'].includes(session.mode)) return;
    const setInlineError = (msg: string) =>
      mutateSession((cur) => ({
        ...cur,
        evalErrors: { ...cur.evalErrors, [card.id]: msg },
      }));

    if (!aiReady) {
      setInlineError('Добавь ключ ИИ (PlusVibe или свой API) в Настройках, чтобы включить разбор ответов.');
      return;
    }
    const answer = (session.responses[card.id] ?? '').trim();
    if (!answer) {
      setInlineError('Напиши свой ответ на английском перед разбором.');
      textareaRef.current?.focus();
      return;
    }
    if (answer.length > 500) {
      setInlineError('Ответ не должен превышать 500 символов.');
      return;
    }
    if (/[<>]/.test(answer)) {
      setInlineError('Убери символы < и > из ответа.');
      return;
    }

    setEvalPending(true);
    mutateSession((cur) => {
      const nextErrors = { ...cur.evalErrors };
      delete nextErrors[card.id];
      return { ...cur, evalErrors: nextErrors };
    });

    const payload =
      session.mode === 'situation'
        ? {
            mode: 'situation',
            level: card.level,
            prompt: (card as ThinkingSituation).prompt,
            goal: (card as ThinkingSituation).goal,
            chunks: (card as ThinkingSituation).chunks,
            models: (card as ThinkingSituation).models,
            answer,
          }
        : {
            mode: 'frame',
            level: card.level,
            prompt: (card as ThinkingFrame).task || (card as ThinkingFrame).source,
            source: (card as ThinkingFrame).source,
            frame: (card as ThinkingFrame).frame,
            models: (card as ThinkingFrame).models,
            answer,
          };

    try {
      const data = await api.evaluateThinking(payload, customAi);
      mutateSession((cur) => ({
        ...cur,
        evaluations: { ...cur.evaluations, [card.id]: data },
      }));
      if (data.calque && data.calque.trim()) {
        addCalques([
          {
            prompt: String(payload.prompt || ''),
            userAnswer: answer,
            calque: data.calque.trim(),
            native: data.native || '',
          },
        ]);
      }
      markDoneAndActivity(card.id, data.score, true);
    } catch (err) {
      const msg =
        err instanceof SyntaxError || err instanceof TypeError
          ? 'Не удалось связаться с сервером. Попробуй ещё раз.'
          : err instanceof Error
            ? err.message
            : 'Не удалось получить разбор от ИИ.';
      setInlineError(msg);
    } finally {
      setEvalPending(false);
      void refreshQuota();
    }
  }, [addCalques, aiReady, customAi, evalPending, markDoneAndActivity, mutateSession, refreshQuota, session.items, session.mode, session.pos, session.responses]);

  const handleGenerate = async (e?: FormEvent) => {
    e?.preventDefault();
    if (!aiReady || genPending) return;
    const reqLevel = (thinkingLevels as readonly string[]).includes(level) ? level : 'B1';
    const theme = aiTheme.trim().slice(0, 200);
    if (theme && /[<>]/.test(theme)) {
      note('Тема не должна содержать символы < и >.');
      return;
    }
    const history = session.items
      .map((item) => {
        if (mode === 'frame') return String((item as ThinkingFrame).source || '');
        if (mode === 'en2en') return String((item as ThinkingEn2En).word || '');
        return String((item as ThinkingSituation).prompt || '');
      })
      .map((s) => s.slice(0, 260))
      .filter(Boolean)
      .slice(-20);

    setGenPending(true);
    setGenStatus('Генерируем 3 новых задания…');
    try {
      const data = await api.generateThinking(
        { mode, level: reqLevel, ...(theme ? { theme } : {}), count: 3, history },
        customAi
      );
      if (!Array.isArray(data.items) || !data.items.length) {
        throw new Error('Сервер вернул пустой список заданий.');
      }
      const existingIds = new Set(session.items.map((i) => i.id));
      const added = data.items.map((raw) => {
        const rawId =
          typeof raw.id === 'string' && raw.id && !existingIds.has(raw.id)
            ? raw.id
            : `ai-th-${crypto.randomUUID()}`;
        return {
          ...raw,
          id: rawId,
          level: typeof raw.level === 'string' ? raw.level : reqLevel,
          isAi: true,
        } as unknown as ThinkingEn2En | ThinkingSituation | ThinkingFrame;
      });
      saveThinkingAiItems(mode, added);
      mutateSession((cur) => {
        const wasFinished = cur.pos >= cur.items.length;
        const startIdx = cur.items.length;
        const nextLayouts = { ...cur.layouts };
        if (mode === 'en2en') {
          for (const item of added) nextLayouts[item.id] = shuffle([0, 1, 2, 3]);
        }
        return {
          ...cur,
          items: [...cur.items, ...added],
          pos: wasFinished ? startIdx : cur.pos,
          layouts: nextLayouts,
        };
      });
      const quotaNote =
        typeof data.quotaCharged === 'number' && Number.isInteger(data.quotaCharged) && data.quotaCharged > 0
          ? ` Списано из лимита: ${data.quotaCharged}.`
          : '';
      setGenStatus(`Добавлено ${added.length} заданий от ИИ.${quotaNote}`);
      note(`Добавлено ${added.length} заданий от ИИ.`);
    } catch (err) {
      setGenStatus(
        err instanceof SyntaxError || err instanceof TypeError
          ? 'Не удалось связаться с сервером. Попробуй ещё раз.'
          : err instanceof Error
            ? err.message
            : 'Не удалось сгенерировать задания.'
      );
    } finally {
      setGenPending(false);
      void refreshQuota();
    }
  };

  // Global keyboard shortcuts for en2en mode
  useEffect(() => {
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.ctrlKey || e.altKey || e.metaKey || e.repeat) return;
      const target = e.target as HTMLElement | null;
      if (target?.matches('input,textarea,select')) return;
      const card = session.items[session.pos] as ThinkingEn2En | undefined;
      if (!card || session.mode !== 'en2en') return;
      const answered = session.answers[card.id] !== undefined;
      if (!answered && state.thinkingEnFormat === 'choice' && /^[1-4]$/.test(e.key)) {
        e.preventDefault();
        const optIdx = (session.layouts[card.id] ?? [0, 1, 2, 3])[Number(e.key) - 1];
        handleEn2EnAnswer(optIdx);
      } else if (answered && e.key === 'Enter' && !target?.closest('button,a')) {
        e.preventDefault();
        handleNext();
      } else if (answered && e.code === 'KeyR') {
        e.preventDefault();
        speakText(String(card.clue || '').replace('___', card.word), state.speechRate, note);
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [
    handleEn2EnAnswer,
    handleNext,
    note,
    session.answers,
    session.items,
    session.layouts,
    session.mode,
    session.pos,
    state.speechRate,
    state.thinkingEnFormat,
  ]);

  const modePool = useMemo(
    () => thinkingPool(mergedThinkingData, mode).filter((item) => level === 'all-levels' || item.level === level),
    [level, mergedThinkingData, mode]
  );
  const doneInPool = modePool.filter((item) => isThinkingDone(state.thinkingDone, item.id)).length;

  const todayCount = state.days[day()] || 0;
  const dailyGoal = state.dailyGoal || 10;
  const card = session.items[session.pos];

  const handleTextareaKeyDown = (e: KeyboardEvent<HTMLTextAreaElement>) => {
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
      e.preventDefault();
      if (aiReady) void handleEvaluate();
      else handleToggleReveal();
    }
  };

  const renderComposeAndFeedback = (c: ThinkingSituation | ThinkingFrame) => {
    const draft = session.responses[c.id] ?? '';
    const revealed = Boolean(session.revealed[c.id]);
    const ev = session.evaluations[c.id];
    const evErr = session.evalErrors[c.id];
    const isLast = session.pos + 1 >= session.items.length;
    const isSit = mode === 'situation';

    return (
      <>
        <div className={styles.thinkingCompose}>
          <div className={styles.thinkingComposeHead}>
            <label htmlFor="thinking-answer">
              {isSit ? 'Твой ответ на английском' : 'Перефраз на английском'}
            </label>
            <span className={styles.thinkingCharCount} id="thinking-char-count">
              {draft.length} / 500
            </span>
          </div>
          <textarea
            ref={textareaRef}
            id="thinking-answer"
            className={styles.thinkingTextarea}
            lang="en"
            rows={3}
            maxLength={500}
            spellCheck
            placeholder={
              isSit
                ? 'Сформулируй мысль сразу по-английски, без дословного перевода…'
                : `Перефразируй фразу через «${(c as ThinkingFrame).frame}»…`
            }
            value={draft}
            onChange={(e) =>
              mutateSession((cur) => ({
                ...cur,
                responses: { ...cur.responses, [c.id]: e.target.value },
              }))
            }
            onKeyDown={handleTextareaKeyDown}
          />
          <div className={styles.thinkingEvalActions}>
            {aiReady ? (
              <>
                <button
                  type="button"
                  className={buttonStyles.primary}
                  disabled={evalPending}
                  aria-busy={evalPending || undefined}
                  onClick={() => void handleEvaluate()}
                >
                  <Icon name="spark" />
                  {evalPending ? ' Разбираем…' : ' Разобрать с ИИ'}
                </button>
                <button
                  type="button"
                  className={buttonStyles.quietbtn}
                  onClick={handleToggleReveal}
                >
                  {revealed
                    ? isSit
                      ? 'Скрыть варианты'
                      : 'Скрыть эталон'
                    : isSit
                      ? 'Показать варианты носителей'
                      : 'Показать эталон'}
                </button>
              </>
            ) : (
              <button
                type="button"
                className={buttonStyles.primary}
                onClick={handleToggleReveal}
              >
                {revealed
                  ? isSit
                    ? 'Скрыть варианты'
                    : 'Скрыть эталон'
                  : isSit
                    ? 'Показать варианты носителей'
                    : 'Показать эталон'}
              </button>
            )}
          </div>
        </div>

        {evErr && (
          <div className={styles.feedbackBad} role="status">
            <b>Не удалось разобрать ответ</b>
            <span>{evErr}</span>
          </div>
        )}

        {ev && (
          <ThinkingAiFeedback
            ev={ev}
            speechRate={state.speechRate}
            savingChunk={savingChunk}
            onSaveChunk={(chunk, detail) => void handleSaveChunkToDict(chunk, detail)}
          />
        )}

        {revealed && (
          <div className={styles.thinkingModelsBox}>
            <span className={styles.thinkingAiLabel}>
              {isSit ? 'Варианты носителей' : 'Эталонные варианты'}
            </span>
            <ul className={styles.thinkingModelsList}>
              {(c.models || []).map((m) => (
                <li key={m}>
                  <span lang="en">{m}</span>
                  <button
                    type="button"
                    className={buttonStyles.iconbtn}
                    aria-label="Прослушать фразу"
                    title="Прослушать фразу"
                    onClick={() => speakText(m, state.speechRate, note)}
                  >
                    <Icon name="volume" />
                  </button>
                </li>
              ))}
            </ul>
            {(c as ThinkingSituation & { thinkTip?: string }).thinkTip && (
              <p className={styles.thinkingTip}>
                <strong>{isSit ? 'Как думает носитель:' : 'Почему этот фрейм работает:'}</strong>{' '}
                {(c as ThinkingSituation & { thinkTip?: string }).thinkTip}
              </p>
            )}
            {!ev && !isThinkingDone(state.thinkingDone, c.id) && (
              <div className={styles.thinkingEvalActions}>
                <button
                  type="button"
                  className={buttonStyles.quietbtn}
                  onClick={() => markDoneAndActivity(c.id, undefined, true)}
                >
                  <Icon name="check" /> Отметить пройденным
                </button>
              </div>
            )}
          </div>
        )}

        <div className={styles.actions}>
          <span className={`${panelStyles.meta} ${aiReady ? styles.desktopHint : ''}`}>
            {aiReady
              ? 'Ctrl+Enter — разобрать с ИИ'
              : isSit
                ? 'Сравни свой ответ с вариантами носителей'
                : 'Попробуй пересобрать мысль через фрейм'}
          </span>
          {revealed || ev ? (
            <button type="button" className={buttonStyles.primary} onClick={handleNext}>
              {isLast ? 'Итоги' : 'Дальше'}
              <Icon name="arrow" />
            </button>
          ) : (
            <button type="button" className={buttonStyles.textbtn} onClick={handleSkip}>
              Пропустить <Icon name="skip" />
            </button>
          )}
        </div>
      </>
    );
  };

  return (
    <>
      <div className={panelStyles.rowhead}>
        <h2>Мышление</h2>
        <div className={styles.dailyGoal} aria-label={`Ответов сегодня: ${todayCount} из ${dailyGoal}`}>
          <span>Сегодня</span>
          <strong>
            {todayCount} / {dailyGoal}
          </strong>
          <div className={panelStyles.meter}>
            <b style={{ width: `${Math.min(100, (100 * todayCount) / dailyGoal)}%` }} />
          </div>
        </div>
      </div>

      <section className={`${panelStyles.panel} ${styles.thinkingSetup}`} aria-label="Режимы мышления">
        <div className={styles.thinkingSetupTop}>
          <div className={styles.thinkingModeSwitch} role="group" aria-label="Режим мышления">
            {[...thinkingModes].map(([id, { label, sub }]) => (
              <button
                key={id}
                type="button"
                className={styles.thinkingModeTab}
                aria-pressed={id === mode}
                onClick={() => {
                  setGenStatus('');
                  updateState((prev) => ({ ...prev, thinkingMode: id as ThinkingMode }));
                }}
              >
                <span>{label}</span>
                <small>{sub}</small>
              </button>
            ))}
          </div>

          <div className={styles.thinkingSetupControls}>
            <label className={styles.filterSelect}>
              Уровень
              <select
                id="thinking-level"
                value={level}
                onChange={(e) => {
                  setGenStatus('');
                  updateState((prev) => ({
                    ...prev,
                    thinkingLevel: e.target.value as ThinkingLevelFilter,
                  }));
                }}
              >
                {[...thinkingLevelLabels].map(([id, label]) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            {mode !== 'dialogue' && (
              <button
                type="button"
                className={`${buttonStyles.quietbtn} ${styles.thinkingNewBtn}`}
                title="Собрать новую подборку"
                onClick={handleNewSession}
              >
                <Icon name="refresh" /> Новая подборка
              </button>
            )}
          </div>
        </div>

        <div className={styles.thinkingProgressRow}>
          {mode !== 'dialogue' ? (
            <>
              <span className={panelStyles.meta}>
                Пройдено в режиме:{' '}
                <strong>
                  {doneInPool} / {modePool.length}
                </strong>
              </span>
              {session.items.length > 0 && (
                <span className={panelStyles.meta}>
                  Подборка: {Math.min(session.pos + 1, session.items.length)} / {session.items.length}
                </span>
              )}
            </>
          ) : (
            <span className={panelStyles.meta}>
              Ролевой мини-диалог · 3–4 реплики с разбором
            </span>
          )}
          {state.savedCalques.length > 0 && (
            <button
              type="button"
              className={buttonStyles.quietbtn}
              aria-expanded={calquesOpen}
              onClick={() => setCalquesOpen((v) => !v)}
            >
              Мои кальки ({state.savedCalques.filter((c) => !c.resolved).length})
            </button>
          )}
        </div>

        {calquesOpen && state.savedCalques.length > 0 && (
          <div className={styles.calquesBook}>
            {state.savedCalques.map((item) => (
              <div
                key={item.id}
                className={`${styles.calqueItem} ${item.resolved ? styles.calqueResolved : ''}`}
              >
                <div className={styles.calqueItemBody}>
                  <p>{item.calque}</p>
                  {item.native && (
                    <div className={styles.calqueNative}>
                      <span lang="en">{item.native}</span>
                      <button
                        type="button"
                        className={buttonStyles.iconbtn}
                        aria-label="Прослушать естественную фразу"
                        onClick={() => speakText(item.native, state.speechRate, note)}
                      >
                        <Icon name="volume" />
                      </button>
                    </div>
                  )}
                  <small className={panelStyles.meta}>{item.date}</small>
                </div>
                <button
                  type="button"
                  className={buttonStyles.quietbtn}
                  aria-pressed={Boolean(item.resolved)}
                  onClick={() => toggleCalqueResolved(item.id)}
                >
                  <Icon name="check" /> {item.resolved ? 'Разобрано' : 'Разобрался'}
                </button>
              </div>
            ))}
          </div>
        )}

        {mode !== 'dialogue' && aiReady ? (
          <form id="thinking-ai-gen-form" className={styles.thinkingAiBar} onSubmit={handleGenerate}>
            <div className={styles.thinkingAiBarInput}>
              <input
                id="thinking-ai-theme"
                type="text"
                maxLength={200}
                autoComplete="off"
                placeholder="Тема для ИИ: работа, поездки, переговоры…"
                value={aiTheme}
                onChange={(e) => setAiTheme(e.target.value)}
              />
            </div>
            <button
              type="submit"
              className={`${buttonStyles.quietbtn} ${styles.thinkingAiGenBtn}`}
              disabled={genPending}
              aria-busy={genPending || undefined}
            >
              <Icon name="spark" />
              {genPending ? ' Генерируем…' : ' Сгенерировать ещё с ИИ (+3)'}
            </button>
          </form>
        ) : mode !== 'dialogue' && config.thinkingAi && config.localSettings ? (
          <p className={styles.thinkingAiHint}>
            ИИ-разбор ответов и генерация заданий появятся после добавления ключа в{' '}
            <a href="#settings">Настройках</a>.
          </p>
        ) : null}

        {genStatus && (
          <p className={styles.thinkingGenStatus} role="status">
            {genStatus}
          </p>
        )}
      </section>

      <div className={styles.grid}>
        {mode === 'dialogue' ? (
          <ThinkingDialogueCard />
        ) : card ? (
          mode === 'en2en' ? (
            <ThinkingEn2EnCard
              key={card.id}
              session={session}
              card={card as ThinkingEn2En}
              format={state.thinkingEnFormat}
              speechRate={state.speechRate}
              onFormatChange={(fmt) =>
                updateState((prev) => ({ ...prev, thinkingEnFormat: fmt }))
              }
              onAnswer={handleEn2EnAnswer}
              onSkip={handleSkip}
              onNext={handleNext}
              nextButtonRef={enNextRef}
              inputRef={enInputRef}
            />
          ) : mode === 'situation' ? (
            <ThinkingSituationCard
              session={session}
              card={card as ThinkingSituation}
              done={isThinkingDone(state.thinkingDone, card.id)}
              onToggleChunks={() =>
                mutateSession((cur) => ({
                  ...cur,
                  chunksOpen: { ...cur.chunksOpen, [card.id]: !cur.chunksOpen[card.id] },
                }))
              }
              onInsertChunk={handleInsertChunk}
            >
              {renderComposeAndFeedback(card as ThinkingSituation)}
            </ThinkingSituationCard>
          ) : (
            <ThinkingFrameCard
              session={session}
              card={card as ThinkingFrame}
              done={isThinkingDone(state.thinkingDone, card.id)}
              speechRate={state.speechRate}
              onInsertFrame={handleInsertChunk}
              onToggleSourceRu={() =>
                mutateSession((cur) => ({
                  ...cur,
                  sourceRuOpen: { ...cur.sourceRuOpen, [card.id]: !cur.sourceRuOpen[card.id] },
                }))
              }
            >
              {renderComposeAndFeedback(card as ThinkingFrame)}
            </ThinkingFrameCard>
          )
        ) : session.items.length === 0 ? (
          <section className={`${panelStyles.panel} ${panelStyles.finish}`}>
            <h3>Для этого фильтра пока нет карточек</h3>
            <p className={panelStyles.meta}>
              Попробуй выбрать «Все уровни» или сгенерировать задания с ИИ.
            </p>
            <div className={panelStyles.finishActions}>
              <button
                type="button"
                className={buttonStyles.primary}
                onClick={() => {
                  setGenStatus('');
                  updateState((prev) => ({ ...prev, thinkingLevel: 'all-levels' }));
                }}
              >
                Все уровни
              </button>
            </div>
          </section>
        ) : (
          <section className={`${panelStyles.panel} ${panelStyles.finish}`}>
            <span className={panelStyles.tile}>
              <Icon name="check" />
            </span>
            <h3>Подборка пройдена</h3>
            <p>
              {mode === 'en2en' ? 'Верных ответов' : 'Разобрано заданий'} —{' '}
              {
                session.items.filter((item) =>
                  mode === 'en2en'
                    ? session.answers[item.id] === 0
                    : Boolean(session.revealed[item.id] || session.evaluations[item.id])
                ).length
              }{' '}
              из {session.items.length}.
            </p>
            <div className={panelStyles.finishActions}>
              <button type="button" className={buttonStyles.primary} onClick={handleNewSession}>
                Новая подборка
              </button>
              {aiReady && (
                <button
                  type="button"
                  className={buttonStyles.quietbtn}
                  disabled={genPending}
                  onClick={() => void handleGenerate()}
                >
                  <Icon name="spark" /> Сгенерировать ещё с ИИ
                </button>
              )}
            </div>
          </section>
        )}

        {card && mode === 'en2en' && (
          <p className={panelStyles.shortcutsBar}>
            {state.thinkingEnFormat === 'typed'
              ? 'Клавиши: Enter проверить и дальше · R озвучка'
              : 'Клавиши: 1–4 выбор · Enter дальше · R озвучка'}
          </p>
        )}
      </div>
    </>
  );
}
