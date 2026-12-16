import { useAi } from '@/entities/session';
import { buttonStyles, panelStyles } from '@/shared/ui';
import styles from './GenerationStatus.module.css';

export function GenerationStatus() {
  const { pendingWorkout, generationResult, dismissGenerationResult, acceptGenerationResult } = useAi();

  const showPending = Boolean(pendingWorkout?.matches());
  const showResult = !showPending && Boolean(generationResult?.matches());

  return (
    <div id="generation-status" className={styles.status} role="status">
      {showPending && pendingWorkout && (
        <div className={`${panelStyles.panel} ${styles.generationPanel}`}>
          <div className={styles.copy}>
            <strong>{pendingWorkout.kind === 'gap' ? 'Готовим упражнения' : 'Собираем карточки'}</strong>
            <p>Модель составляет задания. Это может занять до двух минут.</p>
            <div className={styles.track} aria-hidden="true">
              <span />
            </div>
          </div>
        </div>
      )}

      {showResult && generationResult && (
        <div
          className={`${panelStyles.panel} ${styles.result} ${generationResult.error ? styles.resultError : ''}`}
        >
          <div>
            <strong>{generationResult.title}</strong>
            {generationResult.message && <p>{generationResult.message}</p>}
            {generationResult.quota && <p className={panelStyles.meta}>{generationResult.quota}</p>}
          </div>
          <div className={styles.actions}>
            {generationResult.accept && (
              <button type="button" className={buttonStyles.primary} onClick={acceptGenerationResult}>
                Начать с {generationResult.count}
              </button>
            )}
            <button type="button" className={buttonStyles.quietbtn} onClick={dismissGenerationResult}>
              Закрыть
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
