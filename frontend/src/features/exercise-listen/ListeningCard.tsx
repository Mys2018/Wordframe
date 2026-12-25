import { useEffect, useState, type FormEvent } from 'react';
import { useAppState, useContent } from '@/entities/session';
import { useNotice } from '@/shared/model';
import { cardReportData, currentContext } from '@/entities/word';
import type { CardReportTarget } from '@/features/card-report';
import { cleared, normalizeDictation, speakText } from '@/shared/lib';
import { Icon, LookupPhrase, buttonStyles, panelStyles } from '@/shared/ui';
import type { SessionState, WordCard } from '@/shared/types';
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

  const context = currentContext(card, session);
  const value = session.answers[card.id];
  const answered = value !== undefined;
  const saved = state.saved.includes(card.id);
  const slow = state.speechRate < 0.8;
  const entered = session.responses?.[card.id];
  const reportPayload = config.cardReport ? cardReportData(session, card, false) : null;
  const sentenceGlosses = context.glosses ?? glosses[card.sentence];

  useEffect(() => {
    if (!state.autoSpeak || answered) return;
    speakText(context.sentence, state.speechRate, undefined, state.speechAccent);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [card.id, state.autoSpeak]);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const response = typedValue.trim();
    const normalized = normalizeDictation(response);
    if (!normalized) return;
    const correct = normalizeDictation(cleared(context.sentence)) === normalized;
    answerCard(correct ? 0 : 1, response);
    setTypedValue('');
  };

  const diffTokens =
    value === 1 && entered !== undefined ? computeListeningDiff(cleared(context.sentence), entered) : [];

  return (
    <section className={`${panelStyles.panel} ${cardStyles.exercise}`}>
      <div className={cardStyles.cardtop}>
        <span className={panelStyles.counter}>
          <strong>{card.level}</strong> Карточка {session.pos + 1} / {session.ids.length}
        </span>
        <div className={panelStyles.tools}>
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
            onClick={() => speakText(context.sentence, state.speechRate, note)}
          >
            <Icon name="volume" /> Прослушать фразу
          </button>
          <button
            type="button"
            className={`${buttonStyles.quietbtn} ${styles.listenSpeed}`}
            aria-pressed={slow}
            title="Переключить скорость озвучки"
            onClick={() =>
              updateState((prev) => ({ ...prev, speechRate: prev.speechRate < 0.8 ? 0.9 : 0.68 }))
            }
          >
            {slow ? '0.75× Медленно' : '1× Обычно'}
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
          {value === 1 && entered !== undefined && (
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
      ) : (
        <>
          <h3 className={cardStyles.ask} id="listen-question">
            Напиши, что услышал
          </h3>
          <form className={cardStyles.answerForm} id="listen-answer-form" onSubmit={handleSubmit}>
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
