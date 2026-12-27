import { useEffect, useMemo, useState } from 'react';
import { useAppState, useContent } from '@/entities/session';
import { cardReportData, currentContext } from '@/entities/word';
import type { CardReportTarget } from '@/features/card-report';
import { cleared, normalizeDictation, speakText } from '@/shared/lib';
import { useNotice } from '@/shared/model';
import type { SessionState, WordCard } from '@/shared/types';
import { buttonStyles, Icon, LookupPhrase, panelStyles } from '@/shared/ui';
import cardStyles from '@/features/exercise-translation/TranslationCard.module.css';
import styles from './ScrambleCard.module.css';

function deterministicShuffle<T>(items: T[], seedStr: string): T[] {
  const arr = [...items];
  let seed = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    seed ^= seedStr.charCodeAt(i);
    seed = Math.imul(seed, 16777619);
  }
  const rand = () => {
    seed += 0x6d2b79f5;
    let t = seed;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  if (arr.length > 1 && arr.every((v, i) => v === items[i])) {
    [arr[0], arr[1]] = [arr[1], arr[0]];
  }
  return arr;
}

interface ScrambleCardProps {
  session: SessionState;
  card: WordCard;
  onNext: () => void;
  onReport?: (target: CardReportTarget) => void;
  endsWorkout: boolean;
}

export function ScrambleCard({ session, card, onNext, onReport, endsWorkout }: ScrambleCardProps) {
  const { config, glosses } = useContent();
  const { state, answerCard, saveWord } = useAppState();
  const { note } = useNotice();

  const context = currentContext(card, session);
  const targetSentence = cleared(context.sentence);
  const sentenceGlosses = context.glosses ?? glosses[card.sentence];
  const value = session.answers[card.id];
  const answered = value !== undefined;
  const saved = state.saved.includes(card.id);
  const entered = session.responses?.[card.id];
  const reportPayload = config.cardReport ? cardReportData(session, card, false) : null;

  const tokens = useMemo(() => {
    const words = targetSentence
      .replace(/[.!?]+$/g, '')
      .split(/\s+/)
      .filter(Boolean);
    return deterministicShuffle(
      words.map((text, origIdx) => ({ id: `${origIdx}-${text}`, text })),
      `${card.id}-${session.pos}`
    );
  }, [card.id, session.pos, targetSentence]);

  const [pickedIds, setPickedIds] = useState<string[]>([]);

  useEffect(() => {
    setPickedIds([]);
  }, [card.id, session.pos]);

  const handleCheck = () => {
    if (!pickedIds.length) {
      note('Выбери слова, чтобы собрать фразу.');
      return;
    }
    const built = pickedIds
      .map((id) => tokens.find((t) => t.id === id)?.text ?? '')
      .filter(Boolean)
      .join(' ');
    const correct = normalizeDictation(built) === normalizeDictation(targetSentence);
    answerCard(correct ? 0 : 1, built);
  };

  useEffect(() => {
    if (answered) return;
    const onKey = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      if (target?.matches('input,textarea,select')) return;
      if (e.key === 'Backspace' && pickedIds.length > 0) {
        e.preventDefault();
        setPickedIds((prev) => prev.slice(0, -1));
      } else if (e.key === 'Enter' && !target?.closest('button,a') && pickedIds.length === tokens.length) {
        e.preventDefault();
        handleCheck();
      }
    };
    document.addEventListener('keydown', onKey);
    return () => document.removeEventListener('keydown', onKey);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [answered, pickedIds, tokens.length]);

  const pickedSet = useMemo(() => new Set(pickedIds), [pickedIds]);

  return (
    <section className={`${panelStyles.panel} ${cardStyles.exercise}`}>
      <div className={cardStyles.cardtop}>
        <span className={panelStyles.counter}>
          <strong>{card.level}</strong> Карточка {session.pos + 1} / {session.ids.length}
        </span>
        <div className={panelStyles.tools}>
          {answered && (
            <button
              type="button"
              className={buttonStyles.iconbtn}
              aria-label="Прослушать фразу"
              title="Прослушать фразу"
              onClick={() => speakText(targetSentence, state.speechRate, note, state.speechAccent)}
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

      <div className={`${cardStyles.prompt} ${styles.prompt}`}>
        <span className={panelStyles.meta}>Собери фразу на английском</span>
        <p className={styles.translation}>{context.translation}</p>
      </div>

      {!answered && (
        <>
          <div className={styles.slots} role="region" aria-label="Собранная фраза">
            {pickedIds.length === 0 ? (
              <span className={styles.slotsPlaceholder}>Нажимай на слова ниже по порядку…</span>
            ) : (
              pickedIds.map((id) => {
                const tok = tokens.find((t) => t.id === id);
                if (!tok) return null;
                return (
                  <button
                    key={id}
                    type="button"
                    lang="en"
                    className={`${styles.tile} ${styles.tilePlaced}`}
                    onClick={() => setPickedIds((prev) => prev.filter((x) => x !== id))}
                  >
                    {tok.text}
                  </button>
                );
              })
            )}
          </div>

          <div className={styles.pool} role="group" aria-label="Доступные слова">
            {tokens.map((tok) => {
              const used = pickedSet.has(tok.id);
              return (
                <button
                  key={tok.id}
                  type="button"
                  lang="en"
                  disabled={used}
                  className={`${styles.tile} ${used ? styles.tileUsed : ''}`}
                  onClick={() => setPickedIds((prev) => [...prev, tok.id])}
                >
                  {tok.text}
                </button>
              );
            })}
          </div>

          <div className={styles.controls}>
            <button
              type="button"
              className={buttonStyles.primary}
              disabled={pickedIds.length === 0}
              onClick={handleCheck}
            >
              Проверить
            </button>
            {pickedIds.length > 0 && (
              <button
                type="button"
                className={buttonStyles.quietbtn}
                onClick={() => setPickedIds([])}
              >
                Очистить
              </button>
            )}
          </div>
        </>
      )}

      {answered && (
        <div
          className={`${cardStyles.feedback} ${value === 0 ? cardStyles.feedbackOk : value === 1 ? cardStyles.feedbackBad : ''}`}
          role="status"
        >
          <b>
            {value === 0
              ? 'Точный порядок!'
              : value === -1
                ? 'Карточка пропущена.'
                : 'Порядок слов отличается.'}
          </b>
          <p className={styles.feedbackPhrase} lang="en">
            <LookupPhrase
              sentence={context.sentence}
              glosses={sentenceGlosses}
              targetGloss={card.right}
              answered={true}
            />
          </p>
          {entered && value === 1 && (
            <small>
              Твой вариант — <span lang="en">{entered}</span>
            </small>
          )}
        </div>
      )}

      <div className={cardStyles.actions}>
        <span className={panelStyles.meta}>
          {card.word} · {card.right}
        </span>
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
