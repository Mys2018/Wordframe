import type { ReactNode } from 'react';
import type { ThinkingSessionState, ThinkingSituation } from '@/shared/types';
import { buttonStyles, Icon, panelStyles } from '@/shared/ui';
import styles from './ThinkingSituationCard.module.css';

export type ThinkingSituationWithCategory = ThinkingSituation & { category?: string };

interface ThinkingSituationCardProps {
  session: ThinkingSessionState;
  card: ThinkingSituationWithCategory;
  done: boolean;
  onToggleChunks: () => void;
  onInsertChunk: (chunk: string) => void;
  children?: ReactNode;
}

export function ThinkingSituationCard({
  session,
  card,
  done,
  onToggleChunks,
  onInsertChunk,
  children,
}: ThinkingSituationCardProps) {
  const chunksOpen = Boolean(session.chunksOpen[card.id]);

  return (
    <section className={`${panelStyles.panel} ${styles.thinkingCard}`}>
      <div className={styles.cardtop}>
        <span className={panelStyles.counter}>
          <strong>{card.level}</strong>
          {card.category && <span className={styles.thinkingTag}>{card.category}</span>}
          <span>
            Карточка {session.pos + 1} / {session.items.length}
            {card.isAi ? ' · ИИ' : ''}
          </span>
        </span>
        <div className={panelStyles.tools}>
          {done && <span className={styles.doneBadge}>Пройдено</span>}
        </div>
      </div>

      <div className={styles.prompt}>
        <span className={styles.thinkingEyebrow}>Ситуация</span>
        <p className={styles.thinkingSituationText}>{card.prompt}</p>
        {card.goal && (
          <p className={styles.thinkingGoal}>
            <strong>Цель:</strong> {card.goal}
          </p>
        )}
      </div>

      {Array.isArray(card.chunks) && card.chunks.length > 0 && (
        <div className={styles.thinkingChunksWrap}>
          <button
            type="button"
            className={`${buttonStyles.textbtn} ${styles.thinkingToggleBtn}`}
            aria-expanded={chunksOpen}
            onClick={onToggleChunks}
          >
            <Icon name="bulb" />
            {chunksOpen ? 'Скрыть опорные блоки' : `Опорные блоки (${card.chunks.length})`}
          </button>
          {chunksOpen && (
            <div
              className={styles.thinkingChunksList}
              role="group"
              aria-label="Опорные блоки — нажми, чтобы вставить"
            >
              {card.chunks.map((chunk) => (
                <button
                  key={chunk}
                  type="button"
                  className={styles.thinkingChunkChip}
                  lang="en"
                  title="Вставить в ответ"
                  onClick={() => onInsertChunk(chunk)}
                >
                  + {chunk}
                </button>
              ))}
            </div>
          )}
        </div>
      )}

      {children}
    </section>
  );
}
