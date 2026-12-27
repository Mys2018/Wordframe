import { useEffect, useMemo, useState, type FormEvent } from 'react';
import { useAppState, useContent } from '@/entities/session';
import { useNotice } from '@/shared/model';
import { cardReportData, currentContext } from '@/entities/word';
import type { CardReportTarget } from '@/features/card-report';
import { cleared, normalizeDictation, speakText } from '@/shared/lib';
import { Icon, LookupPhrase, buttonStyles, panelStyles } from '@/shared/ui';
import type { ListeningSubMode, SessionState, WordCard } from '@/shared/types';
import cardStyles from '@/features/exercise-translation/TranslationCard.module.css';
import styles from './ListeningCard.module.css';

interface DiffToken {
  kind: 'same' | 'miss' | 'extra';
  text: string;
}

export function computeListeningDiff(expectedText: string, enteredText: string): DiffToken[] {
  const norm = (value: string) => normalizeDictation(value).split(/\s+/).filter(Boolean);
  const a = norm(expectedText);
  const b = norm(enteredText);
  if (!a.length && !b.length) return [];
  const m = a.length;
  const n = b.length;
  const dp = Array.from({ length: m + 1 }, () => new Uint16Array(n + 1));
  for (let i = m - 1; i >= 0; i--) {
    for (let j = n - 1; j >= 0; j--) {
      dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
    }
  }
  const out: DiffToken[] = [];
  let i = 0;
  let j = 0;
  while (i < m && j < n) {
    if (a[i] === b[j]) {
      out.push({ kind: 'same', text: a[i] });
      i++;
      j++;
    } else if (dp[i][j + 1] >= dp[i + 1][j]) {
      out.push({ kind: 'extra', text: b[j] });
      j++;
    } else {
      out.push({ kind: 'miss', text: a[i] });
      i++;
    }
  }
  while (i < m) out.push({ kind: 'miss', text: a[i++] });
  while (j < n) out.push({ kind: 'extra', text: b[j++] });
  return out;
}

interface ClozeData {
  segments: Array<{ kind: 'text'; value: string } | { kind: 'blank'; index: number; answer: string }>;
  answers: string[];
}

export function buildClozeListening(sentence: string, targetWord: string): ClozeData {
  const match = sentence.match(/\[([^\]]+)\]/);
  const rawTokens = cleared(sentence).split(/(\s+)/);
  const wordIndices: number[] = [];
  rawTokens.forEach((tok, idx) => {
    if (/[a-zA-Z]{2,}/.test(tok)) wordIndices.push(idx);
  });

  const targetNorm = normalizeDictation(match?.[1] ?? targetWord);
  const blankPositions = new Set<number>();

  // First blank: target word token(s)
  if (match && match[1]) {
    const cleanTarget = targetNorm.split(/\s+/).filter(Boolean);
    const firstWord = cleanTarget[0];
    const targetIdx = wordIndices.find((idx) => normalizeDictation(rawTokens[idx]) === firstWord);
    if (targetIdx !== undefined) {
      blankPositions.add(targetIdx);
    }
  }

  // Fallback if target word wasn't matched directly
  if (blankPositions.size === 0 && wordIndices.length > 0) {
    blankPositions.add(wordIndices[Math.floor(wordIndices.length / 2)]);
  }

  // Second blank for longer sentences (>= 9 words)
  if (wordIndices.length >= 9) {
    const stopWords = new Set(['that', 'this', 'with', 'from', 'have', 'been', 'were', 'they', 'their', 'what', 'when', 'will', 'would', 'could', 'about', 'into', 'your', 'some']);
    const candidate = wordIndices.find(
      (idx) =>
        !blankPositions.has(idx) &&
        normalizeDictation(rawTokens[idx]).length >= 4 &&
        !stopWords.has(normalizeDictation(rawTokens[idx]))
    );
    if (candidate !== undefined) blankPositions.add(candidate);
  }

  const orderedBlanks = [...blankPositions].sort((a, b) => a - b);
  const segments: ClozeData['segments'] = [];
  const answers: string[] = [];

  rawTokens.forEach((tok, idx) => {
    const bIdx = orderedBlanks.indexOf(idx);
    if (bIdx >= 0) {
      const m = tok.match(/^([^a-zA-Z0-9']*)([a-zA-Z0-9']+)([^a-zA-Z0-9']*)$/);
      if (m) {
        if (m[1]) segments.push({ kind: 'text', value: m[1] });
        segments.push({ kind: 'blank', index: bIdx, answer: m[2] });
        answers.push(m[2]);
        if (m[3]) segments.push({ kind: 'text', value: m[3] });
      } else {
        segments.push({ kind: 'blank', index: bIdx, answer: tok });
        answers.push(tok);
      }
    } else {
      segments.push({ kind: 'text', value: tok });
    }
  });

  return { segments, answers };
}

const SPEED_CYCLE: readonly [number, string][] = [
  [0.68, '0.7× Медленно'],
  [0.9, '0.9× Обычно'],
  [1.1, '1.1× Быстро'],
];

function nextSpeed(current: number): number {
  const idx = SPEED_CYCLE.findIndex(([r]) => Math.abs(r - current) < 0.05);
  return SPEED_CYCLE[(idx + 1) % SPEED_CYCLE.length][0];
}

function speedLabel(current: number): string {
  const found = SPEED_CYCLE.find(([r]) => Math.abs(r - current) < 0.05);
  return found ? found[1] : `${current.toFixed(1)}×`;
}

interface ListeningCardProps {
  session: SessionState;
  card: WordCard;
  onNext: () => void;
  onReport?: (target: CardReportTarget) => void;
  endsWorkout: boolean;
}

export function ListeningCard({
  session,
  card,
  onNext,
  onReport,
  endsWorkout,
}: ListeningCardProps) {
  const { config, glosses } = useContent();
  const { state, answerCard, saveWord, updateState } = useAppState();
  const { note } = useNotice();
  const [typedValue, setTypedValue] = useState(session.draft ?? '');
  const [clozeValues, setClozeValues] = useState<string[]>([]);

  const context = currentContext(card, session);
  const value = session.answers[card.id];
  const answered = value !== undefined;
  const saved = state.saved.includes(card.id);
  const entered = session.responses?.[card.id];
  const reportPayload = config.cardReport ? cardReportData(session, card, false) : null;
  const sentenceGlosses = context.glosses ?? glosses[card.sentence];
  const subMode: ListeningSubMode = state.listeningMode === 'cloze' ? 'cloze' : 'full';

  const cloze = useMemo(
    () => buildClozeListening(context.sentence, card.word),
    [card.word, context.sentence]
  );

  useEffect(() => {
    setClozeValues(new Array(cloze.answers.length).fill(''));
  }, [card.id, cloze.answers.length]);

  useEffect(() => {
    if (!state.autoSpeak || answered) return;
    speakText(context.sentence, state.speechRate, undefined, state.speechAccent);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [card.id, state.autoSpeak]);

  const handleSubmitFull = (e: FormEvent) => {
    e.preventDefault();
    const response = typedValue.trim();
    const normalized = normalizeDictation(response);
    if (!normalized) {
      note('Напиши, что услышал.');
      return;
    }
    const correct = normalizeDictation(cleared(context.sentence)) === normalized;
    answerCard(correct ? 0 : 1, response);
    setTypedValue('');
  };

  const handleSubmitCloze = (e: FormEvent) => {
    e.preventDefault();
    const vals = cloze.answers.map((_, i) => (clozeValues[i] ?? '').trim());
    if (vals.some((v) => !normalizeDictation(v))) {
      note('Заполни все пропуски.');
      return;
    }
    const correct = cloze.answers.every(
      (ans, i) => normalizeDictation(ans) === normalizeDictation(vals[i])
    );
    answerCard(correct ? 0 : 1, vals.join(' / '));
  };

  const diffTokens =
    value === 1 && entered !== undefined && subMode === 'full'
      ? computeListeningDiff(cleared(context.sentence), entered)
      : [];

  return (
    <section className={`${panelStyles.panel} ${cardStyles.exercise}`}>
      <div className={cardStyles.cardtop}>
        <span className={panelStyles.counter}>
          <strong>{card.level}</strong> Карточка {session.pos + 1} / {session.ids.length}
        </span>
        <div className={panelStyles.tools}>
          <div className={styles.subModeSwitch} role="group" aria-label="Формат аудирования">
            <button
              type="button"
              aria-pressed={subMode === 'full'}
              onClick={() => updateState((prev) => ({ ...prev, listeningMode: 'full' }))}
            >
              Диктант
            </button>
            <button
              type="button"
              aria-pressed={subMode === 'cloze'}
              onClick={() => updateState((prev) => ({ ...prev, listeningMode: 'cloze' }))}
            >
              Пропуски
            </button>
          </div>
          <button
            type="button"
            className={`${buttonStyles.iconbtn} ${saved ? buttonStyles.saved : ''}`}
            aria-label={saved ? 'Убрать из словаря' : 'Сохранить в словарь'}
            title={saved ? 'Убрать из словаря' : 'Сохранить в словарь'}
            aria-pressed={saved}
            onClick={() => saveWord(card.id)}
          >
            <Icon name="save" />
          </button>
          {reportPayload && onReport && (
            <button
              type="button"
              className={buttonStyles.iconbtn}
              aria-label="Сообщить об ошибке"
              title="Сообщить об ошибке"
              onClick={() => onReport(reportPayload)}
            >
              <Icon name="flag" />
            </button>
          )}
        </div>
      </div>

      <div className={`${cardStyles.prompt} ${styles.listenPrompt}`}>
        <div className={styles.listenControls}>
          <button
            type="button"
            className={`${buttonStyles.quietbtn} ${styles.listenPlay}`}
            onClick={() => speakText(context.sentence, state.speechRate, note, state.speechAccent)}
          >
            <Icon name="volume" /> Прослушать фразу
          </button>
          <button
            type="button"
            className={`${buttonStyles.quietbtn} ${styles.listenSpeed}`}
            title="Переключить скорость озвучки"
            onClick={() =>
              updateState((prev) => ({ ...prev, speechRate: nextSpeed(prev.speechRate) }))
            }
          >
            {speedLabel(state.speechRate)}
          </button>
        </div>
        <p className={panelStyles.meta}>Фразу можно прослушать несколько раз.</p>
      </div>

      {answered ? (
        <div
          className={`${cardStyles.feedback} ${value === 0 ? cardStyles.feedbackOk : value === 1 ? cardStyles.feedbackBad : ''}`}
          role="status"
        >
          <b>
            {value === 0
              ? 'Верно!'
              : value === -1
                ? 'Карточка пропущена.'
                : 'Есть расхождения с записью.'}
          </b>
          {value === 1 && entered !== undefined && subMode === 'full' && (
            <div className={styles.listenDiff} lang="en" aria-label="Сравнение с оригиналом">
              {diffTokens.map((tok, idx) => (
                <span key={idx}>
                  {idx > 0 ? ' ' : ''}
                  {tok.kind === 'same' ? (
                    tok.text
                  ) : tok.kind === 'miss' ? (
                    <ins className={styles.diffMiss} title="Пропущено">
                      {tok.text}
                    </ins>
                  ) : (
                    <del className={styles.diffExtra} title="Твой вариант">
                      {tok.text}
                    </del>
                  )}
                </span>
              ))}
            </div>
          )}
          {value === 1 && subMode === 'cloze' && (
            <small>
              Правильные пропуски: <strong lang="en">{cloze.answers.join(' / ')}</strong>
            </small>
          )}
          <p className={styles.feedbackPhrase} lang="en">
            <LookupPhrase
              sentence={context.sentence}
              glosses={sentenceGlosses}
              targetGloss={card.right}
              answered={true}
            />
          </p>
          <p>{context.translation}</p>
          {entered !== undefined && (
            <small>
              Твой ответ — <span lang="en">{entered}</span>
            </small>
          )}
        </div>
      ) : subMode === 'cloze' ? (
        <>
          <h3 className={cardStyles.ask} id="listen-cloze-question">
            Впиши пропущенные слова на слух
          </h3>
          <form className={styles.clozeForm} onSubmit={handleSubmitCloze}>
            <p className={styles.clozeSentence} lang="en">
              {cloze.segments.map((seg, i) =>
                seg.kind === 'text' ? (
                  <span key={i}>{seg.value}</span>
                ) : (
                  <input
                    key={`b-${seg.index}`}
                    type="text"
                    className={styles.clozeInput}
                    lang="en"
                    aria-label={`Пропуск ${seg.index + 1}`}
                    autoComplete="off"
                    autoCorrect="off"
                    autoCapitalize="off"
                    spellCheck={false}
                    maxLength={40}
                    style={{ width: `${Math.max(7, seg.answer.length + 2)}ch` }}
                    value={clozeValues[seg.index] ?? ''}
                    onChange={(e) => {
                      const next = [...clozeValues];
                      next[seg.index] = e.target.value;
                      setClozeValues(next);
                    }}
                  />
                )
              )}
            </p>
            <button type="submit" className={buttonStyles.primary}>
              Проверить
            </button>
          </form>
        </>
      ) : (
        <>
          <h3 className={cardStyles.ask} id="listen-question">
            Напиши, что услышал
          </h3>
          <form className={cardStyles.answerForm} id="listen-answer-form" onSubmit={handleSubmitFull}>
            <input
              className={cardStyles.answerInput}
              name="answer"
              type="text"
              lang="en"
              aria-labelledby="listen-question"
              autoComplete="off"
              autoCorrect="off"
              autoCapitalize="off"
              spellCheck={false}
              maxLength={500}
              placeholder="Фраза на английском"
              required
              value={typedValue}
              onChange={(e) => setTypedValue(e.target.value)}
            />
            <button type="submit" className={buttonStyles.primary}>
              Проверить
            </button>
          </form>
        </>
      )}

      <div className={cardStyles.actions}>
        <span />
        {answered ? (
          <button type="button" className={buttonStyles.primary} onClick={onNext}>
            {endsWorkout ? 'Итоги' : 'Дальше'}
            <Icon name="arrow" />
          </button>
        ) : (
          <button type="button" className={buttonStyles.textbtn} onClick={() => answerCard(-1)}>
            Пропустить <Icon name="skip" />
          </button>
        )}
      </div>
    </section>
  );
}
