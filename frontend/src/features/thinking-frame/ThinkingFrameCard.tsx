import type { ReactNode } from 'react';
import { speakText } from '@/shared/lib';
import type { ThinkingFrame, ThinkingSessionState } from '@/shared/types';
import { buttonStyles, Icon, panelStyles } from '@/shared/ui';
import styles from './ThinkingFrameCard.module.css';

interface ThinkingFrameCardProps {
  session: ThinkingSessionState;
  card: ThinkingFrame;
  done: boolean;
  speechRate: number;
  onInsertFrame: (frame: string) => void;
  onToggleSourceRu: () => void;
  children?: ReactNode;
}

export function ThinkingFrameCard({
  session,
  card,
  done,
  speechRate,
  onInsertFrame,
  onToggleSourceRu,
  children,
}: ThinkingFrameCardProps) {
  const ruOpen = Boolean(session.sourceRuOpen[card.id]);

  return (
    <section className={`${panelStyles.panel} ${styles.thinkingCard}`}>
      <div className={styles.cardtop}>
        <span className={panelStyles.counter}>
          <strong>{card.level}</strong> Карточка {session.pos + 1} / {session.items.length}
          {card.isAi ? ' · ИИ' : ''}
        </span>
        <div className={panelStyles.tools}>
          {done && <span className={styles.doneBadge}>Пройдено</span>}
        </div>
      </div>

      <div className={styles.thinkingFrameBanner}>
        <div className={styles.thinkingFrameMain}>
          <span className={styles.thinkingEyebrow}>Фрейм</span>
          <strong className={styles.thinkingFrameCode} lang="en">
            {card.frame}
          </strong>
          <span className={styles.thinkingFrameMeaning}>{card.frameMeaning}</span>
        </div>
        <div className={panelStyles.tools}>
          <button
            type="button"
            className={buttonStyles.iconbtn}
            aria-label="Прослушать фрейм"
            title="Прослушать фрейм"
            onClick={() => speakText(card.frame, speechRate)}
          >
            <Icon name="volume" />
          </button>
          <button
            type="button"
            className={`${buttonStyles.quietbtn} ${styles.thinkingInsertFrame}`}
            onClick={() => onInsertFrame(card.frame)}
          >
            Вставить
          </button>
        </div>
      </div>

      <div className={styles.prompt}>
        <span className={styles.thinkingEyebrow}>Исходная фраза</span>
        <p className={styles.thinkingSourcePhrase} lang="en">
          {card.source}
        </p>
        {card.sourceRu && (
          <div className={styles.thinkingSourceRuWrap}>
            <button
              type="button"
              className={buttonStyles.textbtn}
              aria-expanded={ruOpen}
              onClick={onToggleSourceRu}
            >
              {ruOpen ? 'Скрыть смысл по-русски' : 'Показать смысл по-русски'}
            </button>
            {ruOpen && <p className={styles.thinkingSourceRu}>{card.sourceRu}</p>}
          </div>
        )}
        {card.task && (
          <p className={styles.thinkingGoal}>
            <strong>Задание:</strong> {card.task}
          </p>
        )}
      </div>

      {children}
    </section>
  );
}
