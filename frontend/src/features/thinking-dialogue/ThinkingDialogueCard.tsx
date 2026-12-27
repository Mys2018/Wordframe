import { useMemo, useRef, useState, type FormEvent } from 'react';
import { useAi, useAppState } from '@/entities/session';
import { DIALOGUE_SCENARIOS, type DialogueScenario } from '@/entities/thinking';
import { api } from '@/shared/api/client';
import { speakText } from '@/shared/lib';
import { useNotice } from '@/shared/model';
import type {
  ChunkDetail,
  DialogueMessage,
  DialogueSummaryResult,
  DialogueTurnResponse,
  WordCard,
} from '@/shared/types';
import { buttonStyles, Icon, panelStyles } from '@/shared/ui';
import styles from './ThinkingDialogueCard.module.css';

interface SpeechRecognitionLike {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  start: () => void;
  stop: () => void;
  onresult: ((event: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: ((event: { error?: string }) => void) | null;
  onend: (() => void) | null;
}

function getSpeechRecCtor(): (new () => SpeechRecognitionLike) | null {
  if (typeof window === 'undefined') return null;
  const w = window as unknown as Record<string, unknown>;
  return (w.SpeechRecognition || w.webkitSpeechRecognition || null) as (new () => SpeechRecognitionLike) | null;
}

const MAX_TURNS = 4;

export function ThinkingDialogueCard() {
  const { state, addCalques, addCustomCard, awardThinkingXp } = useAppState();
  const { aiEnabled, customAi, refreshQuota } = useAi();
  const { note } = useNotice();

  const [active, setActive] = useState<DialogueScenario | null>(null);
  const [customScenario, setCustomScenario] = useState('');
  const [messages, setMessages] = useState<DialogueMessage[]>([]);
  const [draft, setDraft] = useState('');
  const [nudge, setNudge] = useState('');
  const [turn, setTurn] = useState(1);
  const [done, setDone] = useState(false);
  const [showRuMap, setShowRuMap] = useState<Record<number, boolean>>({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [summary, setSummary] = useState<DialogueSummaryResult | null>(null);
  const [listening, setListening] = useState(false);
  const recRef = useRef<SpeechRecognitionLike | null>(null);
  const RecognitionCtor = useMemo(() => getSpeechRecCtor(), []);

  const filteredScenarios = useMemo(
    () =>
      DIALOGUE_SCENARIOS.filter(
        (sc) => state.thinkingLevel === 'all-levels' || sc.level === state.thinkingLevel
      ),
    [state.thinkingLevel]
  );

  const startScenario = (sc: DialogueScenario) => {
    setActive(sc);
    setMessages([{ role: 'assistant', text: sc.openingEn, textRu: sc.openingRu }]);
    setDraft('');
    setNudge(sc.goal);
    setTurn(1);
    setDone(false);
    setSummary(null);
    setError('');
    setShowRuMap({});
    if (state.autoSpeak) {
      speakText(sc.openingEn, state.speechRate, undefined, state.speechAccent);
    }
  };

  const handleStartCustom = (e: FormEvent) => {
    e.preventDefault();
    const text = customScenario.trim();
    if (!text) return;
    if (/[<>]/.test(text)) {
      setError('Убери символы < и > из описания ситуации.');
      return;
    }
    const lvl = (['A2', 'B1', 'B2', 'C1'].includes(state.thinkingLevel) ? state.thinkingLevel : 'B1') as DialogueScenario['level'];
    startScenario({
      id: `custom-${crypto.randomUUID()}`,
      level: lvl,
      category: 'Свой сюжет',
      title: text.slice(0, 48),
      scenario: text,
      role: 'Helpful native English speaker',
      openingEn: 'Hi! Tell me a bit more about what you need and how I can help.',
      openingRu: 'Привет! Расскажи подробнее, что нужно и чем я могу помочь.',
      goal: 'Проведи живой диалог из 3–4 реплик на английском.',
    });
    setCustomScenario('');
  };

  const handleVoice = () => {
    if (!RecognitionCtor) return;
    if (listening) {
      try {
        recRef.current?.stop();
      } catch {}
      setListening(false);
      return;
    }
    window.speechSynthesis?.cancel();
    const rec = new RecognitionCtor();
    rec.lang = state.speechAccent;
    rec.interimResults = false;
    rec.maxAlternatives = 1;
    recRef.current = rec;
    setListening(true);
    rec.onresult = (ev) => {
      const txt = ev.results?.[0]?.[0]?.transcript?.trim() ?? '';
      if (txt) setDraft((prev) => (prev ? `${prev} ${txt}` : txt).slice(0, 500));
    };
    rec.onerror = () => setListening(false);
    rec.onend = () => setListening(false);
    try {
      rec.start();
    } catch {
      setListening(false);
    }
  };

  const requestSummary = async (sc: DialogueScenario, history: DialogueMessage[]) => {
    setBusy(true);
    setError('');
    try {
      const res = (await api.dialogueThinking(
        {
          action: 'summary',
          level: sc.level,
          scenario: sc.scenario,
          messages: history.map(({ role, text }) => ({ role, text })),
        },
        customAi
      )) as DialogueSummaryResult;
      setSummary(res);
      setDone(true);
      awardThinkingXp(`dialogue:${sc.id}`, res.score, true);
      if (Array.isArray(res.calques) && res.calques.length > 0) {
        addCalques(
          res.calques.map((c) => ({
            prompt: sc.title,
            userAnswer: history.filter((m) => m.role === 'user').map((m) => m.text).join(' | '),
            calque: c,
            native: res.improvements?.[0]?.better ?? '',
          }))
        );
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось разобрать диалог.');
    } finally {
      setBusy(false);
      void refreshQuota();
    }
  };

  const handleSend = async (e?: FormEvent) => {
    e?.preventDefault();
    if (!active || busy || done) return;
    if (!aiEnabled) {
      setError('Добавь ключ ИИ в Настройках, чтобы вести живой мини-диалог.');
      return;
    }
    const text = draft.trim();
    if (!text) {
      setError('Напиши реплику на английском перед отправкой.');
      return;
    }
    if (/[<>]/.test(text)) {
      setError('Убери символы < и > из сообщения.');
      return;
    }
    setBusy(true);
    setError('');
    const nextHistory: DialogueMessage[] = [...messages, { role: 'user', text }];
    setMessages(nextHistory);
    setDraft('');
    try {
      const res = (await api.dialogueThinking(
        {
          action: 'turn',
          level: active.level,
          scenario: active.scenario,
          role: active.role,
          turnNumber: turn,
          maxTurns: MAX_TURNS,
          messages: nextHistory.map(({ role, text: t }) => ({ role, text: t })),
        },
        customAi
      )) as DialogueTurnResponse;

      const updated: DialogueMessage[] = nextHistory.map((m, idx) =>
        idx === nextHistory.length - 1 && res.quickCorrection
          ? { ...m, quickCorrection: res.quickCorrection }
          : m
      );
      updated.push({ role: 'assistant', text: res.reply, textRu: res.replyRu });
      setMessages(updated);
      setNudge(res.nudge || '');
      setTurn((t) => t + 1);
      if (state.autoSpeak) {
        speakText(res.reply, state.speechRate, undefined, state.speechAccent);
      }
      if (res.done || turn >= MAX_TURNS) {
        setDone(true);
      }
    } catch (err) {
      setMessages(messages);
      setDraft(text);
      setError(err instanceof Error ? err.message : 'Не удалось получить ответ собеседника.');
    } finally {
      setBusy(false);
      void refreshQuota();
    }
  };

  const handleSaveChunk = (chunk: ChunkDetail) => {
    const lvl = active?.level ?? 'B1';
    const card: WordCard = {
      id: `custom-word-${crypto.randomUUID()}`,
      level: lvl,
      part: 'verb',
      word: chunk.phrase,
      right: chunk.translationRu,
      sentence: chunk.example.includes('[') ? chunk.example : `[${chunk.phrase}]`,
      translation: chunk.exampleRu,
      options: [chunk.translationRu, 'отложить на потом', 'перепроверить план', 'уточнить детали'],
      tags: ['диалог'],
    };
    addCustomCard(card);
  };

  if (!active) {
    return (
      <section className={`${panelStyles.panel} ${styles.chatBox}`}>
        <div>
          <h3>Выбери ситуацию для мини-диалога</h3>
          <p className={panelStyles.desc}>
            3–4 живые реплики с ИИ-собеседником, озвучкой, микрофоном и итоговым разбором калек.
          </p>
        </div>
        {!aiEnabled && (
          <p className={styles.errorBox}>
            Для живого диалога нужен ключ ИИ (PlusVibe или свой API в{' '}
            <a href="#settings" style={{ textDecoration: 'underline' }}>
              Настройках
            </a>
            ).
          </p>
        )}
        <div className={styles.scenarios}>
          {filteredScenarios.map((sc) => (
            <button
              key={sc.id}
              type="button"
              className={styles.scenarioCard}
              onClick={() => startScenario(sc)}
            >
              <span className={styles.scenarioMeta}>
                <span className={styles.scenarioLevel}>{sc.level}</span>
                <span>{sc.category}</span>
              </span>
              <b>{sc.title}</b>
              <small>{sc.goal}</small>
            </button>
          ))}
        </div>
        <form className={styles.customForm} onSubmit={handleStartCustom}>
          <input
            type="text"
            maxLength={200}
            placeholder="Или опиши свой сюжет (например: спор о возврате билета)"
            value={customScenario}
            onChange={(e) => setCustomScenario(e.target.value)}
          />
          <button type="submit" className={buttonStyles.quietbtn} disabled={!customScenario.trim()}>
            Начать свой сюжет
          </button>
        </form>
      </section>
    );
  }

  const userTurnsCount = messages.filter((m) => m.role === 'user').length;

  return (
    <section className={`${panelStyles.panel} ${styles.chatBox}`}>
      <div className={styles.chatHead}>
        <div>
          <h3>
            {active.title} <span className={styles.scenarioLevel}>{active.level}</span>
          </h3>
          <p className={styles.chatGoal}>
            Цель: {active.goal} · Реплика {Math.min(userTurnsCount, MAX_TURNS)} / {MAX_TURNS}
          </p>
        </div>
        <button
          type="button"
          className={buttonStyles.quietbtn}
          onClick={() => {
            setActive(null);
            setSummary(null);
            setError('');
          }}
        >
          Другой сюжет
        </button>
      </div>

      <div className={styles.transcript} role="log" aria-live="polite">
        {messages.map((msg, idx) => (
          <div
            key={idx}
            className={`${styles.bubble} ${msg.role === 'user' ? styles.bubbleUser : styles.bubbleAssistant}`}
          >
            <div className={styles.bubbleRow}>
              <span lang="en">{msg.text}</span>
              <button
                type="button"
                className={buttonStyles.iconbtn}
                aria-label="Прослушать реплику"
                onClick={() => speakText(msg.text, state.speechRate, note, state.speechAccent)}
              >
                <Icon name="volume" />
              </button>
            </div>
            {msg.role === 'assistant' && msg.textRu && (
              <div>
                <button
                  type="button"
                  className={buttonStyles.textbtn}
                  onClick={() => setShowRuMap((m) => ({ ...m, [idx]: !m[idx] }))}
                >
                  {showRuMap[idx] ? 'Скрыть перевод' : 'Перевод'}
                </button>
                {showRuMap[idx] && <p className={styles.bubbleRu}>{msg.textRu}</p>}
              </div>
            )}
            {msg.quickCorrection && (
              <p className={styles.coachTip}>Совет: {msg.quickCorrection}</p>
            )}
          </div>
        ))}
      </div>

      {nudge && !done && <div className={styles.nudgeBox}>Подсказка: {nudge}</div>}
      {error && (
        <div className={styles.errorBox} role="alert">
          {error}
        </div>
      )}

      {!done && (
        <form className={styles.composer} onSubmit={(e) => void handleSend(e)}>
          <textarea
            lang="en"
            maxLength={500}
            placeholder="Ответь собеседнику на английском… (Ctrl+Enter — отправить)"
            value={draft}
            onChange={(e) => setDraft(e.target.value)}
            onKeyDown={(e) => {
              if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                e.preventDefault();
                void handleSend();
              }
            }}
          />
          <div className={styles.composerActions}>
            <button type="submit" className={buttonStyles.primary} disabled={busy || !draft.trim()}>
              {busy ? 'Отправляем…' : 'Отправить'}
            </button>
            {RecognitionCtor && (
              <button
                type="button"
                className={`${buttonStyles.quietbtn} ${listening ? styles.micActive : ''}`}
                onClick={handleVoice}
              >
                <Icon name="mic" /> {listening ? 'Слушаю…' : 'Надиктовать'}
              </button>
            )}
            {userTurnsCount >= 1 && (
              <button
                type="button"
                className={buttonStyles.quietbtn}
                disabled={busy}
                onClick={() => void requestSummary(active, messages)}
              >
                Завершить и разобрать
              </button>
            )}
          </div>
        </form>
      )}

      {done && !summary && (
        <div className={styles.composerActions}>
          <button
            type="button"
            className={buttonStyles.primary}
            disabled={busy || !aiEnabled}
            onClick={() => void requestSummary(active, messages)}
          >
            <Icon name="spark" /> {busy ? 'Разбираем…' : 'Получить итоговый разбор'}
          </button>
          <button type="button" className={buttonStyles.quietbtn} onClick={() => startScenario(active)}>
            Начать заново
          </button>
        </div>
      )}

      {summary && (
        <div className={styles.summary} role="status">
          <div>
            <strong>Итог диалога: {summary.score} / 5</strong>
            <p>{summary.verdict}</p>
          </div>
          {summary.highlights.length > 0 && (
            <div className={styles.summarySection}>
              <span className={styles.summaryLabel}>Что получилось хорошо</span>
              <ul>
                {summary.highlights.map((h) => (
                  <li key={h}>{h}</li>
                ))}
              </ul>
            </div>
          )}
          {summary.improvements.length > 0 && (
            <div className={styles.summarySection}>
              <span className={styles.summaryLabel}>Как сказать естественнее</span>
              {summary.improvements.map((imp, idx) => (
                <div key={idx} className={styles.impItem}>
                  <span lang="en" style={{ color: 'var(--bad-ink)' }}>
                    {imp.original}
                  </span>
                  <strong lang="en" style={{ color: 'var(--ok-ink)' }}>
                    → {imp.better}
                  </strong>
                  <small>{imp.noteRu}</small>
                </div>
              ))}
            </div>
          )}
          {summary.calques.length > 0 && (
            <div className={styles.summarySection}>
              <span className={styles.summaryLabel}>Кальки (сохранены в «Мои кальки»)</span>
              {summary.calques.map((c) => (
                <p key={c} className={styles.coachTip}>
                  {c}
                </p>
              ))}
            </div>
          )}
          {summary.chunks.length > 0 && (
            <div className={styles.summarySection}>
              <span className={styles.summaryLabel}>Полезные выражения</span>
              {summary.chunks.map((c) => (
                <div key={c.phrase} className={styles.chunkRow}>
                  <div>
                    <strong lang="en">{c.phrase}</strong> — {c.translationRu}
                  </div>
                  <button
                    type="button"
                    className={buttonStyles.quietbtn}
                    onClick={() => handleSaveChunk(c)}
                  >
                    <Icon name="plus" /> В словарь
                  </button>
                </div>
              ))}
            </div>
          )}
          <div className={styles.composerActions}>
            <button type="button" className={buttonStyles.primary} onClick={() => setActive(null)}>
              Выбрать другой сюжет
            </button>
          </div>
        </div>
      )}
    </section>
  );
}
