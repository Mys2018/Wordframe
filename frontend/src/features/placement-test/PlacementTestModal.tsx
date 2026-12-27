import { useEffect, useMemo, useRef, useState } from 'react';
import { useAppState, useContent } from '@/entities/session';
import { gameCollection } from '@/entities/word';
import { cleared, shuffle } from '@/shared/lib';
import { useNotice } from '@/shared/model';
import { buttonStyles, Icon, panelStyles } from '@/shared/ui';
import styles from './PlacementTestModal.module.css';

const TEST_LEVELS = ['A1', 'A2', 'B1', 'B2', 'C1'] as const;

interface Question {
  level: (typeof TEST_LEVELS)[number];
  prompt: string;
  options: string[];
  correctIdx: number;
  kindLabel: string;
}

export function PlacementTestModal({ open, onClose }: { open: boolean; onClose: () => void }) {
  const { words, grammarTopics } = useContent();
  const { updateState, newWorkout } = useAppState();
  const { note } = useNotice();
  const dialogRef = useRef<HTMLDialogElement | null>(null);

  const questions = useMemo<Question[]>(() => {
    if (!open) return [];
    const list: Question[] = [];
    for (const level of TEST_LEVELS) {
      const vocabPool = words.filter(
        (w) => w.level === level && w.collection !== gameCollection && w.options?.length === 4 && w.sentence
      );
      const pickedVocab = shuffle(vocabPool).slice(0, 2);
      for (const card of pickedVocab) {
        const order = shuffle([0, 1, 2, 3]);
        list.push({
          level,
          kindLabel: 'Лексика',
          prompt: `Как переводится выделенное слово?\n«${cleared(card.sentence)}» — ${card.word}`,
          options: order.map((idx) => card.options[idx]),
          correctIdx: order.indexOf(0),
        });
      }
      if (pickedVocab.length < 2) {
        const topic = grammarTopics.find((t) => t.level === level && t.exercises.length > 0);
        if (topic) {
          const ex = topic.exercises[0];
          list.push({
            level,
            kindLabel: 'Грамматика',
            prompt: ex.sentence,
            options: [ex.answers[0], ex.cue, `${ex.cue}ing`, `${ex.cue}ed`].slice(0, 4),
            correctIdx: 0,
          });
        }
      }
    }
    return list;
  }, [grammarTopics, open, words]);

  const [step, setStep] = useState(0);
  const [scores, setScores] = useState<Record<string, number>>({});

  useEffect(() => {
    const dialog = dialogRef.current;
    if (!dialog) return;
    if (open) {
      setStep(0);
      setScores({});
      if (!dialog.open) dialog.showModal();
    } else if (dialog.open) {
      dialog.close();
    }
  }, [open]);

  const recommended = useMemo(() => {
    let rec: string = 'A1';
    for (const lvl of TEST_LEVELS) {
      if ((scores[lvl] || 0) >= 1) rec = lvl;
      if ((scores[lvl] || 0) === 0 && lvl !== 'A1') break;
    }
    return rec;
  }, [scores]);

  if (!open) return null;

  const finished = step >= questions.length && questions.length > 0;
  const current = questions[step];

  const handlePick = (idx: number) => {
    if (!current) return;
    if (idx === current.correctIdx) {
      setScores((prev) => ({ ...prev, [current.level]: (prev[current.level] || 0) + 1 }));
    }
    setStep((s) => s + 1);
  };

  const handleApply = () => {
    updateState((prev) => {
      const next = { ...prev, level: recommended, placementDone: true, activeAiDeck: false, review: null };
      const wKey = next.part === 'all' ? `${recommended}:no-cu` : `${recommended}:${next.part}:no-cu`;
      return { ...next, sessions: { ...prev.sessions, [wKey]: newWorkout(next) } };
    });
    note(`Уровень обновлён на ${recommended}. Удачной тренировки!`);
    onClose();
  };

  return (
    <dialog ref={dialogRef} className={`${panelStyles.panel} ${styles.dialog}`} onClose={onClose}>
      <div className={styles.wrap}>
        <div className={styles.head}>
          <h3>Экспресс-тест уровня</h3>
          <button
            type="button"
            className={buttonStyles.iconbtn}
            aria-label="Закрыть тест"
            onClick={onClose}
          >
            <Icon name="cross" />
          </button>
        </div>

        {!finished && current ? (
          <>
            <span className={styles.progress}>
              Вопрос {step + 1} / {questions.length} · {current.kindLabel} ({current.level})
            </span>
            <p className={styles.sentence} style={{ whiteSpace: 'pre-line' }}>
              {current.prompt}
            </p>
            <div className={styles.choices}>
              {current.options.map((opt, idx) => (
                <button
                  key={`${step}-${idx}`}
                  type="button"
                  className={styles.choice}
                  onClick={() => handlePick(idx)}
                >
                  {opt}
                </button>
              ))}
            </div>
          </>
        ) : (
          <>
            <p className={panelStyles.desc}>Рекомендуемый стартовый уровень:</p>
            <h2 style={{ fontSize: '36px', color: 'var(--accent-text)' }}>{recommended}</h2>
            <div className={styles.breakdown}>
              {TEST_LEVELS.map((lvl) => (
                <div
                  key={lvl}
                  className={`${styles.levelBox} ${lvl === recommended ? styles.levelBoxActive : ''}`}
                >
                  <span>{lvl}</span>
                  <small>{scores[lvl] || 0} / 2</small>
                </div>
              ))}
            </div>
            <div className={styles.actions}>
              <button
                type="button"
                className={buttonStyles.quietbtn}
                onClick={() => {
                  updateState((prev) => ({ ...prev, placementDone: true }));
                  onClose();
                }}
              >
                Оставить текущий
              </button>
              <button type="button" className={buttonStyles.primary} onClick={handleApply}>
                Применить {recommended}
              </button>
            </div>
          </>
        )}
      </div>
    </dialog>
  );
}
