import { useState, type FormEvent } from 'react';
import { useAi, useAppState, useContent } from '@/entities/session';
import { useGloss, useNotice } from '@/shared/model';
import type { ResolvedGapExercise } from '@/entities/grammar';
import { cardReportData } from '@/entities/word';
import type { CardReportTarget } from '@/features/card-report';
import { normalizeAnswer, speakText } from '@/shared/lib';
import { Icon, LookupPhrase, buttonStyles, panelStyles } from '@/shared/ui';
import type { SessionState } from '@/shared/types';
import cardStyles from '@/features/exercise-translation/TranslationCard.module.css';
import styles from './GapCard.module.css';

interface GapCardProps {
  session: SessionState;
  exercise: ResolvedGapExercise;
  onNext: () => void;
  onReport?: (target: CardReportTarget) => void;
  endsWorkout: boolean;
}

export function GapCard({ session, exercise, onNext, onReport, endsWorkout }: GapCardProps) {
  const { config } = useContent();
  const { state, answerCard, gapRuleOpen, setGapRuleOpen } = useAppState();
  const { aiEnabled, aiPending, generate } = useAi();
  const { toggleGloss } = useGloss();
  const { note } = useNotice();

  const [typedValue, setTypedValue] = useState(session.draft ?? '');

  const { id, topic, sentence, cue, answers, explanation, translation, glosses, answerGloss } = exercise;
  const val = session.answers[id];
  const answered = val !== undefined;
  const entered = session.responses?.[id];

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const response = typedValue.trim();
    const normalized = normalizeAnswer(response);
    if (!normalized) return;
    const correct = answers.some((expected) => normalizeAnswer(expected) === normalized);
    answerCard(correct ? 0 : 1, response);
    setTypedValue('');
  };

  const parts = sentence.split('___');
  const beforeGlosses = Array.isArray(glosses) ? glosses : undefined;
  const beforeTokenCount = parts[0].match(/[\p{L}]+(?:'[\p{L}]+)*/gu)?.length ?? 0;
  const afterGlosses = Array.isArray(glosses) ? glosses.slice(beforeTokenCount) : undefined;

  const acceptedAlternative =
    val === 0 && entered
      ? answers.slice(1).find((form) => normalizeAnswer(form) === normalizeAnswer(entered))
      : undefined;

  const reportPayload = config.cardReport ? cardReportData(session, exercise, true) : null;

  return (
    <section className={`${panelStyles.panel} ${cardStyles.exercise}`}>
      <div className={cardStyles.cardtop}>
        <span className={panelStyles.counter}>
          <strong>{topic?.level ?? ''}</strong> Карточка {session.pos + 1} / {session.ids.length}
        </span>
        <div className={panelStyles.tools}>
          <span className={panelStyles.meta}>
            {topic?.title ?? ''}
            {exercise.topicId ? ' · ИИ' : ''}
          </span>
          {answered && (
            <button
              type="button"
              className={buttonStyles.iconbtn}
              aria-label="Прослушать фразу"
              title="Прослушать фразу"
              onClick={() => speakText(sentence.replace('___', answers[0]), state.speechRate, note)}
            >
              <Icon name="volume" />
            </button>
          )}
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

      <div className={cardStyles.prompt}>
        <p className={cardStyles.phrase} lang="en">
          {beforeGlosses ? (
            <LookupPhrase sentence={parts[0]} glosses={beforeGlosses} highlightMode="none" />
          ) : (
            parts[0]
          )}
          {answered ? (
            <mark className={val === 0 ? styles.gapOk : val === 1 ? styles.gapBad : undefined}>
              {answerGloss ? (
                <button
                  type="button"
                  className="lookup"
                  aria-pressed="false"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggleGloss(e.currentTarget, answerGloss);
                  }}
                >
                  {answers[0]}
                </button>
              ) : (
                answers[0]
              )}
            </mark>
          ) : (
            <span className={styles.gapBlank} role="img" aria-label="пропуск" />
          )}
          {parts[1] !== undefined &&
            (afterGlosses ? (
              <LookupPhrase sentence={parts[1]} glosses={afterGlosses} highlightMode="none" />
            ) : (
              parts[1]
            ))}
        </p>
      </div>

      <h3 className={cardStyles.ask}>
        Заполни пропуск{' '}
        <span className={styles.gapCue} lang="en">
          {cue}
        </span>
      </h3>

      {!answered ? (
        <form className={cardStyles.answerForm} id="gap-answer-form" onSubmit={handleSubmit}>
          <input
            className={cardStyles.answerInput}
            name="answer"
            type="text"
            lang="en"
            aria-label="Ответ на английском"
            autoCapitalize="off"
            autoComplete="off"
            spellCheck={false}
            maxLength={120}
            required
            value={typedValue}
            onChange={(e) => setTypedValue(e.target.value)}
          />
          <button type="submit" className={buttonStyles.primary}>
            Проверить
          </button>
        </form>
      ) : (
        <div
          className={`${cardStyles.feedback} ${val === 0 ? cardStyles.feedbackOk : val === 1 ? cardStyles.feedbackBad : ''}`}
          role="status"
        >
          <b>
            {val === 0 ? (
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
          {val === 1 && (
            <span>
              Твой ответ —{' '}
              <span className={styles.gapWrong} lang="en">
                {entered}
              </span>{' '}
              · Правильно —{' '}
              <span className={styles.gapRight} lang="en">
                {answers[0]}
              </span>
            </span>
          )}
          {val === -1 && (
            <span>
              Верная форма —{' '}
              <span className={styles.gapRight} lang="en">
                {answers[0]}
              </span>
            </span>
          )}
          {acceptedAlternative && (
            <span>
              Твой вариант тоже подходит: <span lang="en">{acceptedAlternative}</span>
            </span>
          )}
          {translation && <span>{translation}</span>}
          <small>{explanation}</small>
        </div>
      )}

      {gapRuleOpen && topic && (
        <div className={styles.gapRuleBox} role="region" aria-label="Правило темы">
          <div className={styles.gapRuleHead}>
            <b>{topic.title}</b>
            <a className={buttonStyles.textbtn} href={`#grammar/${topic.id}`}>
              Открыть в грамматике
            </a>
          </div>
          <p>{topic.rule}</p>
        </div>
      )}

      <div className={cardStyles.actions}>
        <div className={styles.gapActionsLeft}>
          {topic && (
            <button
              type="button"
              className={buttonStyles.textbtn}
              aria-expanded={gapRuleOpen}
              onClick={() => setGapRuleOpen((o) => !o)}
            >
              <Icon name="book" />
              {gapRuleOpen ? 'Скрыть правило' : 'Правило'}
            </button>
          )}
          {state.activeAiDeck && aiEnabled && (
            <button
              type="button"
              className={buttonStyles.iconbtn}
              aria-label="Новая подборка · ИИ"
              title="Новая подборка · ИИ"
              disabled={aiPending}
              aria-busy={aiPending}
              onClick={() => void generate('gap')}
            >
              <Icon name="refresh" />
            </button>
          )}
        </div>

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
