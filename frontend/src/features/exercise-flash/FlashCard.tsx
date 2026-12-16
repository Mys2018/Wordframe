import { useAppState, useContent } from '@/entities/session';
import { useNotice } from '@/shared/model';
import { cardReportData, currentContext } from '@/entities/word';
import type { CardReportTarget } from '@/features/card-report';
import { cleared, speakText } from '@/shared/lib';
import { Icon, buttonStyles, panelStyles } from '@/shared/ui';
import type { SessionState, WordCard } from '@/shared/types';
import cardStyles from '@/features/exercise-translation/TranslationCard.module.css';
import styles from './FlashCard.module.css';

interface FlashCardProps {
  session: SessionState;
  card: WordCard;
  onFlip: () => void;
  onRate: (rating: 0 | 1) => void;
  onReport?: (target: CardReportTarget) => void;
}

export function FlashCard({ session, card, onFlip, onRate, onReport }: FlashCardProps) {
  const { config } = useContent();
  const { state, saveWord } = useAppState();
  const { note } = useNotice();

  const saved = state.saved.includes(card.id);
  const flipped = Boolean(session.flashFlipped);
  const context = currentContext(card, session);
  const reportPayload = config.cardReport ? cardReportData(session, card, false) : null;

  return (
    <section className={`${panelStyles.panel} ${cardStyles.exercise} ${styles.flashExercise}`}>
      <div className={cardStyles.cardtop}>
        <span className={panelStyles.counter}>
          <strong>{card.level}</strong> Карточка {session.pos + 1} / {session.ids.length}
        </span>
        <div className={panelStyles.tools}>
          <button
            type="button"
            className={buttonStyles.iconbtn}
            aria-label="Прослушать слово"
            title="Прослушать слово"
            onClick={() => speakText(card.word, state.speechRate, note)}
          >
            <Icon name="volume" />
          </button>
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

      <button
        type="button"
        className={`${styles.flashCard} ${flipped ? styles.isFlipped : ''}`}
        aria-pressed={flipped}
        aria-label={flipped ? 'Показать слово' : 'Показать перевод'}
        onClick={onFlip}
      >
        <span className={styles.flashInner}>
          <span className={styles.flashFace} aria-hidden={flipped}>
            <small>Английский</small>
            <strong lang="en">{card.word}</strong>
          </span>
          <span className={`${styles.flashFace} ${styles.flashBack}`} aria-hidden={!flipped}>
            <small>Перевод</small>
            <strong lang="ru">{card.right}</strong>
            <p className={styles.flashContext} lang="en">
              {cleared(context.sentence)}
            </p>
            <p className={styles.flashContextRu}>{context.translation}</p>
          </span>
        </span>
      </button>

      <div className={styles.actions}>
        {flipped ? (
          <>
            <span className={panelStyles.meta}>Оцени, насколько помнишь слово</span>
            <div className={styles.rateActions}>
              <button
                type="button"
                className={`${buttonStyles.quietbtn} ${styles.flashBad}`}
                onClick={() => onRate(1)}
              >
                <Icon name="cross" /> Не помню
              </button>
              <button
                type="button"
                className={buttonStyles.primary}
                onClick={() => onRate(0)}
              >
                <Icon name="check" /> Помню
              </button>
            </div>
          </>
        ) : (
          <>
            <span className={panelStyles.meta}>Нажми на карточку или Space</span>
            <button type="button" className={buttonStyles.primary} onClick={onFlip}>
              Показать перевод
            </button>
          </>
        )}
      </div>
    </section>
  );
}
