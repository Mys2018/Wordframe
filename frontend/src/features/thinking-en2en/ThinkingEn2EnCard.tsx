import { Fragment, useState, type FormEvent, type RefObject } from 'react';
import { isMinorTypo, normalizeAnswer, speakText } from '@/shared/lib';
import type { AnswerFormat, Assessment, ThinkingEn2En, ThinkingSessionState } from '@/shared/types';
import { buttonStyles, Icon, panelStyles } from '@/shared/ui';
import styles from './ThinkingEn2EnCard.module.css';

interface ThinkingEn2EnCardProps {
  session: ThinkingSessionState;
  card: ThinkingEn2En;
  format: AnswerFormat;
  speechRate: number;
  onFormatChange: (format: AnswerFormat) => void;
  onAnswer: (val: number, response?: string, assessment?: Assessment) => void;
  onSkip: () => void;
  onNext: () => void;
  nextButtonRef?: RefObject<HTMLButtonElement | null>;
  inputRef?: RefObject<HTMLInputElement | null>;
}

export function ThinkingEn2EnCard({
  session,
  card,
  format,
  speechRate,
  onFormatChange,
  onAnswer,
  onSkip,
  onNext,
  nextButtonRef,
  inputRef,
}: ThinkingEn2EnCardProps) {
  const [typedDraft, setTypedDraft] = useState('');

  const id = card.id;
  const val = session.answers[id];
  const answered = val !== undefined;
  const entered = session.responses[id];
  const typed = answered && val !== -1 ? entered !== undefined : format === 'typed';
  const markClass = val === 0 ? styles.gapOk : val !== undefined && val > 0 ? styles.gapBad : '';
  const clueParts = String(card.clue || '').split('___');
  const completedSentence = String(card.clue || '').replace('___', () => card.word);
  const assessment = session.assessments[id];
  const isLast = session.pos + 1 >= session.items.length;

  const handleTypedSubmit = (e: FormEvent) => {
    e.preventDefault();
    const response = typedDraft.trim();
    const normalized = normalizeAnswer(response);
    if (!normalized) {
      inputRef?.current?.focus();
      return;
    }
    const expected = normalizeAnswer(card.word);
    if (normalized === expected) {
      onAnswer(0, response);
    } else if (isMinorTypo(normalized, expected)) {
      onAnswer(0, response, { kind: 'typo', expected: card.word });
    } else {
      onAnswer(1, response);
    }
    setTypedDraft('');
    window.setTimeout(() => nextButtonRef?.current?.focus({ preventScroll: true }), 0);
  };

  const feedbackClass =
    val === 0 ? styles.feedbackOk : val === -1 ? '' : styles.feedbackBad;

  return (
    <section className={`${panelStyles.panel} ${styles.thinkingCard}`}>
      <div className={styles.cardtop}>
        <span className={panelStyles.counter}>
          <strong>{card.level}</strong>
          {card.part && <span className={styles.thinkingTag} lang="en">{card.part}</span>}
          <span>
            {session.pos + 1} / {session.items.length}
            {card.isAi ? ' · ИИ' : ''}
          </span>
        </span>
        <div className={panelStyles.tools}>
          {!answered ? (
            <div className={styles.thinkingEnFormat} role="group" aria-label="Формат ответа">
              <button
                type="button"
                aria-pressed={format === 'choice'}
                onClick={() => onFormatChange('choice')}
              >
                Варианты
              </button>
              <button
                type="button"
                aria-pressed={format === 'typed'}
                onClick={() => onFormatChange('typed')}
              >
                Свой ответ
              </button>
            </div>
          ) : (
            <button
              type="button"
              className={buttonStyles.iconbtn}
              aria-label="Прослушать фразу"
              title="Прослушать фразу"
              onClick={() => speakText(completedSentence, speechRate)}
            >
              <Icon name="volume" />
            </button>
          )}
        </div>
      </div>

      <div className={styles.prompt}>
        <span className={styles.thinkingEyebrow}>Определение</span>
        <p className={styles.thinkingDefinition} lang="en">{card.definition}</p>
        <span className={styles.thinkingEyebrow}>В контексте</span>
        <p className={styles.thinkingClue} lang="en">
          {clueParts.map((part, idx) => (
            <Fragment key={idx}>
              {part}
              {idx < clueParts.length - 1 &&
                (answered ? (
                  <mark className={markClass || undefined}>{card.word}</mark>
                ) : (
                  <span className={styles.gapBlank} role="img" aria-label="пропуск" />
                ))}
            </Fragment>
          ))}
        </p>
      </div>

      <h3 className={styles.ask}>
        {typed ? 'Впиши пропущенное слово' : 'Выбери подходящее слово'}
      </h3>

      {!typed ? (
        <div className={styles.choices}>
          {(session.layouts[id] ?? [0, 1, 2, 3]).map((optIdx, i) => {
            const result = answered ? (optIdx === 0 ? 'ok' : optIdx === val ? 'bad' : '') : '';
            return (
              <button
                key={optIdx}
                type="button"
                disabled={answered}
                lang="en"
                className={`${styles.choice} ${result === 'ok' ? styles.ok : result === 'bad' ? styles.bad : ''}`}
                onClick={() => onAnswer(optIdx)}
              >
                <span className={styles.key}>{i + 1}</span>
                <span className={styles.choiceText}>{card.options[optIdx]}</span>
                {result === 'ok' && <Icon name="check" />}
                {result === 'bad' && <Icon name="cross" />}
              </button>
            );
          })}
        </div>
      ) : !answered ? (
        <form className={styles.answerForm} id="thinking-en-form" onSubmit={handleTypedSubmit}>
          <input
            ref={inputRef}
            className={styles.answerInput}
            name="answer"
            type="text"
            lang="en"
            aria-label="Пропущенное английское слово"
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            spellCheck={false}
            maxLength={100}
            placeholder="Введи слово на английском"
            required
            value={typedDraft}
            onChange={(e) => setTypedDraft(e.target.value)}
          />
          <button type="submit" className={buttonStyles.primary}>
            Проверить
          </button>
        </form>
      ) : null}

      {answered && (
        <div className={`${styles.feedback} ${feedbackClass}`} role="status">
          <b>
            {assessment?.kind === 'typo' ? (
              <>
                <Icon name="check" /> Засчитано с опечаткой
              </>
            ) : val === 0 ? (
              <>
                <Icon name="check" /> Верно!
              </>
            ) : val === -1 ? (
              'Карточка пропущена.'
            ) : (
              <>
                <Icon name="cross" /> Неверно
              </>
            )}
          </b>
          {typed && val > 0 ? (
            <span>
              Твой ответ — <span className={styles.gapWrong} lang="en">{entered}</span> · Правильно —{' '}
              <span className={styles.gapRight} lang="en">{card.word}</span>
            </span>
          ) : val === -1 || val > 0 ? (
            <span>
              Правильный ответ — <span className={styles.gapRight} lang="en">{card.word}</span>
            </span>
          ) : null}
          {assessment?.kind === 'typo' && (
            <span>
              Точное написание — <span className={styles.gapRight} lang="en">{card.word}</span>
            </span>
          )}
          <div className={styles.thinkingCompletedRow}>
            <span lang="en">{completedSentence}</span>
            <button
              type="button"
              className={buttonStyles.iconbtn}
              aria-label="Прослушать фразу"
              title="Прослушать фразу"
              onClick={() => speakText(completedSentence, speechRate)}
            >
              <Icon name="volume" />
            </button>
          </div>
          {card.noteRu && <small>{card.noteRu}</small>}
        </div>
      )}

      <div className={styles.actions}>
        {answered ? (
          <>
            <span className={panelStyles.meta} lang="en">
              {card.word} · {card.part || ''}
            </span>
            <button
              ref={nextButtonRef}
              type="button"
              className={buttonStyles.primary}
              onClick={onNext}
            >
              {isLast ? 'Итоги' : 'Дальше'}
              <Icon name="arrow" />
            </button>
          </>
        ) : (
          <>
            <span />
            <button type="button" className={buttonStyles.textbtn} onClick={onSkip}>
              Пропустить <Icon name="skip" />
            </button>
          </>
        )}
      </div>
    </section>
  );
}
