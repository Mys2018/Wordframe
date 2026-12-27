import { useEffect, useRef, useState, type FormEvent } from 'react';
import { useAppState, useContent } from '@/entities/session';
import { useNotice } from '@/shared/model';
import { applyLearningProgress } from '@/entities/gamification';
import {
  cardReportData,
  contextIndex,
  contextLabel,
  currentContext,
  isTranslationMode,
} from '@/entities/word';
import { workoutKey } from '@/entities/user';
import type { CardReportTarget } from '@/features/card-report';
import {
  assessTranslation,
  calendarDay,
  choiceTranslation,
  getWordIpa,
  normalizeAnswer,
  normalizeTranslation,
  scheduleReview,
  speakText,
} from '@/shared/lib';
import { Icon, LookupPhrase, buttonStyles, panelStyles } from '@/shared/ui';
import type { SessionState, WordCard, WordRecord } from '@/shared/types';
import styles from './TranslationCard.module.css';

interface TranslationCardProps {
  session: SessionState;
  card: WordCard;
  onNext: () => void;
  onReport?: (target: CardReportTarget) => void;
  endsWorkout: boolean;
}

export function TranslationCard({
  session,
  card,
  onNext,
  onReport,
  endsWorkout,
}: TranslationCardProps) {
  const { config, words, glosses, authoredDistractors, knownWords, reverseChoices } = useContent();
  const {
    state,
    bank,
    route,
    legacyPhrasalOptions,
    practiceMode,
    practiceFormat,
    answerCard,
    saveWord,
    updateState,
    hintOpen,
    setHintOpen,
  } = useAppState();
  const { note } = useNotice();

  const [typedValue, setTypedValue] = useState(session.draft ?? '');
  const [typedError, setTypedError] = useState('');
  const typedInputRef = useRef<HTMLInputElement | null>(null);
  const wrongSnapshotRef = useRef<{ cardId: string; record: WordRecord | undefined; combo: number } | null>(null);

  const id = card.id;
  const ipa = getWordIpa(card.word, card.ipa);
  const val = session.answers[id];
  const answered = val !== undefined;
  const saved = state.saved.includes(id);
  const context = currentContext(card, session);
  const reverse = practiceMode === 'ru-en';
  const language = reverse ? 'en' : 'ru';
  const entered = session.responses?.[id];
  const typed = answered && val !== -1 ? entered !== undefined : practiceFormat === 'typed';
  const hasHint = !reverse && contextIndex(card, session) !== 'ai' && Boolean(card.hint);
  const assessment = session.assessments?.[id];

  // Resolve options (including legacy phrasal repair)
  const repaired = legacyPhrasalOptions.get(id);
  const useLegacy = Boolean(card.legacyOptions && !session.repairedPhrasal?.[id]);
  let resolvedCard = card;
  if (useLegacy) {
    resolvedCard = { ...card, options: card.legacyOptions!, optionTranslations: undefined };
  } else if (repaired && session.repairedPhrasal?.[id]) {
    resolvedCard = { ...card, ...repaired };
  }
  const options = reverse
    ? resolvedCard.reverseOptions ?? reverseChoices(id, useLegacy) ?? [card.word]
    : resolvedCard.options;
  const layout = session.layouts?.[id] ?? [0, 1, 2, 3];

  const handleSwitchContext = (nextCtx: number | 'ai') => {
    updateState((prev) => {
      const isDaily = route[0] === 'practice' && route[1] === 'review' && Boolean(prev.dailyReview);
      const wKey = workoutKey(prev);
      const cur = isDaily ? prev.dailyReview! : prev.review ?? prev.sessions[wKey] ?? session;
      const updated = { ...cur, contexts: { ...(cur.contexts ?? {}), [id]: nextCtx } };
      if (isDaily) return { ...prev, dailyReview: updated };
      if (prev.review) return { ...prev, review: updated };
      return { ...prev, sessions: { ...prev.sessions, [wKey]: updated } };
    });
  };

  useEffect(() => {
    if (!state.autoSpeak || reverse || answered) return;
    speakText(context.sentence, state.speechRate, undefined, state.speechAccent);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, state.autoSpeak]);

  const handleSubmitTyped = (e: FormEvent) => {
    e.preventDefault();
    const response = typedValue.trim();
    if (!normalizeAnswer(response)) {
      setTypedError('Введи перевод перед проверкой.');
      typedInputRef.current?.focus();
      return;
    }
    setTypedError('');
    const res = assessTranslation(card, response, reverse, state.customAliases, knownWords);
    const correct = ['exact', 'alias', 'typo'].includes(res.kind);
    if (!correct) {
      wrongSnapshotRef.current = {
        cardId: id,
        record: state.records[id] ? { ...state.records[id] } : undefined,
        combo: state.combo || 0,
      };
    } else {
      wrongSnapshotRef.current = null;
    }
    answerCard(
      correct ? 0 : 1,
      response,
      ['alias', 'typo', 'other-sense'].includes(res.kind) ? res : null
    );
    setTypedValue('');
  };

  const handleAcceptOverride = () => {
    if (!isTranslationMode(practiceMode) || val !== 1 || !entered) return;
    const aliasKey = `${reverse ? 'en:' : 'ru:'}${id}`;
    const norm = normalizeTranslation(entered);
    const snap = wrongSnapshotRef.current?.cardId === id ? wrongSnapshotRef.current : null;
    wrongSnapshotRef.current = null;
    updateState((prev) => {
      const isDaily = route[0] === 'practice' && route[1] === 'review' && Boolean(prev.dailyReview);
      const wKey = workoutKey(prev);
      const cur = isDaily ? prev.dailyReview! : prev.review ?? prev.sessions[wKey] ?? session;
      const updatedSession: SessionState = {
        ...cur,
        answers: { ...cur.answers, [id]: 0 },
        assessments: { ...(cur.assessments ?? {}), [id]: { kind: 'alias' } },
      };
      const nextRecords = { ...prev.records };
      if (nextRecords[id]) {
        const baseRec = snap?.record ? { ...snap.record } : { ...nextRecords[id] };
        const rec: WordRecord = {
          ...baseRec,
          n: nextRecords[id].n,
          ok: Math.min(nextRecords[id].n, (snap?.record?.ok ?? nextRecords[id].ok ?? 0) + 1),
          updatedAt: Date.now(),
        };
        scheduleReview(rec, true, calendarDay());
        nextRecords[id] = rec;
      }
      const list = Array.isArray(prev.customAliases[aliasKey]) ? prev.customAliases[aliasKey] : [];
      const nextAliases =
        norm && !list.some((v) => normalizeTranslation(v) === norm)
          ? { ...prev.customAliases, [aliasKey]: [...list.slice(-4), entered.trim()] }
          : prev.customAliases;

      const restoredCombo = snap ? snap.combo : prev.combo;
      const gam = applyLearningProgress(
        { ...prev, combo: restoredCombo, records: nextRecords },
        { correct: true, todayCountAfter: 0, bank }
      );
      const gamFields = {
        xp: gam.xp,
        combo: gam.combo,
        bestCombo: gam.bestCombo,
        dailyMeta: gam.dailyMeta,
        unlockedAchievements: gam.unlockedAchievements,
      };

      if (isDaily) {
        return { ...prev, ...gamFields, dailyReview: updatedSession, records: nextRecords, customAliases: nextAliases };
      }
      if (prev.review) {
        return { ...prev, ...gamFields, review: updatedSession, records: nextRecords, customAliases: nextAliases };
      }
      return {
        ...prev,
        ...gamFields,
        sessions: { ...prev.sessions, [wKey]: updatedSession },
        records: nextRecords,
        customAliases: nextAliases,
      };
    });
    note('Ответ засчитан и добавлен в твои варианты.');
  };

  const reportPayload = config.cardReport ? cardReportData(session, card, false) : null;
  const contextButtons: [number | 'ai', string][] =
    !card.reverseOptions && (card.contexts || session.aiContexts?.[id])
      ? [
          ...(card.contexts
            ? card.contexts.map((_, idx): [number, string] => [idx, contextLabel(idx)])
            : [[0, 'Исходный пример'] as [number, string]]),
          ...(session.aiContexts?.[id] ? [['ai' as const, 'Пример от ИИ'] as ['ai', string]] : []),
        ]
      : [];

  const sentenceGlosses = context.glosses ?? glosses[card.sentence];

  return (
    <section className={`${panelStyles.panel} ${styles.exercise}`}>
      <div className={styles.cardtop}>
        <span className={panelStyles.counter}>
          <strong>{card.level}</strong> Карточка {session.pos + 1} / {session.ids.length}
          {card.reverseOptions ? ' · ИИ' : ''}
        </span>
        <div className={panelStyles.tools}>
          {(!reverse || answered) && (
            <button
              type="button"
              className={buttonStyles.iconbtn}
              aria-label="Прослушать фразу"
              title="Прослушать фразу"
              onClick={() => speakText(context.sentence, state.speechRate, note)}
            >
              <Icon name="volume" />
            </button>
          )}
          <button
            type="button"
            className={`${buttonStyles.iconbtn} ${saved ? buttonStyles.saved : ''}`}
            aria-label={saved ? 'Убрать из словаря' : 'Сохранить в словарь'}
            title={saved ? 'Убрать из словаря' : 'Сохранить в словарь'}
            aria-pressed={saved}
            onClick={() => saveWord(id)}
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

      {contextButtons.length > 0 && (
        <div className={styles.contexts} role="group" aria-label="Контекст фразы">
          {contextButtons.map(([idx, label]) => (
            <button
              key={String(idx)}
              type="button"
              className={buttonStyles.quietbtn}
              aria-pressed={contextIndex(card, session) === idx}
              onClick={() => handleSwitchContext(idx)}
            >
              {label}
            </button>
          ))}
        </div>
      )}

      <div className={styles.prompt}>
        {reverse ? (
          <>
            <b className={styles.reverseMeaning}>{card.right}</b>
            <p>{context.translation}</p>
          </>
        ) : (
          <>
            <span className={styles.quote} aria-hidden="true">
              “
            </span>
            <p className={styles.phrase} lang="en">
              <LookupPhrase
                sentence={context.sentence}
                glosses={sentenceGlosses}
                targetGloss={card.right}
                answered={answered}
              />
            </p>
          </>
        )}
      </div>

      <h3 className={styles.ask} id="translation-question">
        {typed
          ? reverse
            ? 'Напиши перевод на английском'
            : 'Напиши перевод на русском'
          : reverse
            ? 'Выбери перевод на английский.'
            : `Как переводится выделенное слово${card.word.includes(' ') ? 'сочетание' : ''}?`}
      </h3>

      {!typed ? (
        <div className={styles.choices}>
          {layout.map((optIdx, i) => {
            const optionText = options[optIdx] ?? '';
            const result = answered ? (optIdx === 0 ? 'ok' : optIdx === val ? 'bad' : '') : '';
            const translation = answered
              ? choiceTranslation(resolvedCard, optionText, optIdx, reverse, words, authoredDistractors)
              : null;
            return (
              <button
                key={optIdx}
                type="button"
                disabled={answered}
                lang={reverse ? 'en' : undefined}
                className={`${styles.choice} ${result === 'ok' ? styles.ok : result === 'bad' ? styles.bad : ''}`}
                onClick={() => answerCard(optIdx)}
              >
                <span className={styles.key}>{i + 1}</span>
                <span className={styles.choiceText}>
                  {optionText}
                  {answered && (
                    <small lang={reverse ? 'ru' : 'en'}>
                      {translation ?? 'Перевод пока не добавлен'}
                    </small>
                  )}
                </span>
                {result === 'ok' && <Icon name="check" />}
                {result === 'bad' && <Icon name="cross" />}
              </button>
            );
          })}
        </div>
      ) : !answered ? (
        <form className={styles.answerForm} id="translation-answer-form" noValidate onSubmit={handleSubmitTyped}>
          <input
            ref={typedInputRef}
            className={styles.answerInput}
            name="answer"
            type="text"
            lang={language}
            aria-labelledby="translation-question"
            aria-invalid={Boolean(typedError) || undefined}
            autoComplete="off"
            autoCorrect="off"
            autoCapitalize="off"
            enterKeyHint="done"
            spellCheck={false}
            maxLength={160}
            placeholder="Твой перевод"
            value={typedValue}
            onChange={(e) => {
              setTypedValue(e.target.value);
              if (typedError) setTypedError('');
            }}
          />
          <button type="submit" className={buttonStyles.primary}>
            Проверить
          </button>
          {typedError && (
            <small role="alert" style={{ color: 'var(--bad-ink)', gridColumn: '1 / -1' }}>
              {typedError}
            </small>
          )}
        </form>
      ) : null}

      {answered && (
        <div
          className={`${styles.feedback} ${val === 0 ? styles.feedbackOk : val === -1 ? '' : styles.feedbackBad}`}
          role="status"
        >
          <b>
            {assessment?.kind === 'typo' ? (
              'Засчитано с опечаткой'
            ) : assessment?.kind === 'alias' ? (
              'Этот вариант подходит'
            ) : val === 0 ? (
              'Верно!'
            ) : val === -1 ? (
              'Карточка пропущена.'
            ) : (
              <>
                Верный перевод — <span lang={language}>{reverse ? card.word : card.right}</span>.
              </>
            )}
          </b>
          {typed && val === -1 && (
            <span>
              Верный перевод — <span lang={language}>{reverse ? card.word : card.right}</span>
            </span>
          )}
          {typed && entered !== undefined && (
            <span>
              Твой ответ — <span lang={language}>{entered}</span>
            </span>
          )}
          {assessment?.kind === 'typo' && assessment.expected && (
            <span>
              Правильное написание — <span lang={language}>{assessment.expected}</span>
            </span>
          )}
          {assessment?.kind === 'alias' && (
            <span>
              В карточке — <span lang={language}>{reverse ? card.word : card.right}</span>
            </span>
          )}
          {assessment?.kind === 'other-sense' && entered && (
            <small>
              «{entered}» подходит к другому значению «{card.word}». В этом предложении используется
              перевод выше.
            </small>
          )}
          {typed && val === 1 && entered !== undefined && (
            <div className={styles.feedbackOverride}>
              <button type="button" className={buttonStyles.textbtn} onClick={handleAcceptOverride}>
                <Icon name="check" /> Засчитать мой вариант как верный
              </button>
            </div>
          )}
          {reverse ? (
            <p lang="en">
              <LookupPhrase
                sentence={context.sentence}
                glosses={sentenceGlosses}
                targetGloss={card.right}
                answered={true}
              />
            </p>
          ) : (
            <span>{context.translation}</span>
          )}
          {hasHint && card.hint && <small>{card.hint}</small>}
        </div>
      )}

      {hasHint && hintOpen && !answered && card.hint && <p className={styles.hint}>{card.hint}</p>}

      <div className={styles.actions}>
        {answered ? (
          <>
            <span className={panelStyles.meta}>
              {card.word}
              {ipa ? <span style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', opacity: 0.85 }}> {ipa}</span> : null}
              {' · '}
              {card.right}
            </span>
            <button type="button" className={buttonStyles.primary} onClick={onNext}>
              {endsWorkout ? 'Итоги' : 'Дальше'}
              <Icon name="arrow" />
            </button>
          </>
        ) : (
          <>
            {hasHint ? (
              <button
                type="button"
                className={buttonStyles.textbtn}
                onClick={() => setHintOpen((h) => !h)}
              >
                <Icon name="bulb" />
                {hintOpen ? 'Скрыть подсказку' : 'Подсказка'}
              </button>
            ) : (
              <span />
            )}
            <button type="button" className={buttonStyles.textbtn} onClick={() => answerCard(-1)}>
              Пропустить <Icon name="skip" />
            </button>
          </>
        )}
      </div>
    </section>
  );
}
