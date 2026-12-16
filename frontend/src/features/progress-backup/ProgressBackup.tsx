import type { ChangeEvent } from 'react';
import { useAppState } from '@/entities/session';
import { useNotice } from '@/shared/model';
import { day } from '@/shared/lib';
import type { AppState } from '@/shared/types';
import { buttonStyles, panelStyles } from '@/shared/ui';
import styles from './ProgressBackup.module.css';

export function ProgressBackup({ onRestored }: { onRestored?: () => void }) {
  const { state, replaceState } = useAppState();
  const { note } = useNotice();

  const handleExport = () => {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `wordframe-backup-${day()}.json`;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    note('Резервная копия скачана.');
  };

  const handleImport = (e: ChangeEvent<HTMLInputElement>) => {
    const input = e.target;
    const file = input.files?.[0];
    if (!file) return;
    void file
      .text()
      .then((text) => {
        const parsed = JSON.parse(text) as unknown;
        if (
          !parsed ||
          typeof parsed !== 'object' ||
          Array.isArray(parsed) ||
          !['records', 'saved', 'days', 'sessions'].some((k) => k in parsed)
        ) {
          throw new Error('invalid');
        }
        if (!window.confirm('Заменить текущий прогресс данными из файла?')) return;
        replaceState(parsed as AppState);
        onRestored?.();
        note('Прогресс восстановлен.');
      })
      .catch(() => {
        note('Не удалось прочитать файл резервной копии.');
      })
      .finally(() => {
        input.value = '';
      });
  };

  return (
    <div className={`${panelStyles.panel} ${panelStyles.sidebox} ${styles.backupPanel}`}>
      <div className={styles.goalRow}>
        <div>
          <h3>Резервная копия</h3>
          <p className={panelStyles.desc}>Экспорт и перенос прогресса, словаря и ИИ-карточек в JSON.</p>
        </div>
        <div className={styles.backupActions}>
          <button type="button" className={buttonStyles.quietbtn} onClick={handleExport}>
            Скачать JSON
          </button>
          <label className={`${buttonStyles.quietbtn} ${styles.backupImport}`}>
            Восстановить из JSON
            <input
              id="import-progress-file"
              type="file"
              accept=".json,application/json"
              hidden
              onChange={handleImport}
            />
          </label>
        </div>
      </div>
    </div>
  );
}
