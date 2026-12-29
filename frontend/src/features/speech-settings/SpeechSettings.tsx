import { useAppState } from '@/entities/session';
import { speakText } from '@/shared/lib';
import { useNotice } from '@/shared/model';
import type { SpeechAccent } from '@/shared/types';
import { buttonStyles, Icon, panelStyles } from '@/shared/ui';
import styles from './SpeechSettings.module.css';

const ACCENTS: readonly [SpeechAccent, string][] = [
  ['en-US', 'Американский (US)'],
  ['en-GB', 'Британский (UK)'],
];

const SPEEDS: readonly [number, string][] = [
  [0.68, '0.75× Медленно'],
  [0.9, '1× Обычно'],
  [1.1, '1.1× Быстрее'],
];

export function SpeechSettings() {
  const { state, updateState } = useAppState();
  const { note } = useNotice();

  return (
    <section className={`${panelStyles.panel} ${panelStyles.sidebox} ${styles.speechPanel}`}>
      <div className={styles.speechHeading}>
        <span className={styles.speechIcon}>
          <Icon name="volume" />
        </span>
        <div>
          <h3>Озвучка</h3>
          <p>Акцент и скорость речи для тренажёра, словаря и примеров грамматики</p>
        </div>
      </div>

      <div className={styles.speechGroups}>
        <div className={styles.speechGroup}>
          <span className={styles.speechLabel}>Акцент</span>
          <div className={styles.speechOptions} role="group" aria-label="Акцент озвучки">
            {ACCENTS.map(([value, label]) => (
              <button
                key={value}
                type="button"
                className={buttonStyles.quietbtn}
                aria-pressed={state.speechAccent === value}
                onClick={() => updateState((prev) => ({ ...prev, speechAccent: value }))}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className={styles.speechGroup}>
          <span className={styles.speechLabel}>Скорость речи</span>
          <div className={styles.speechOptions} role="group" aria-label="Скорость речи">
            {SPEEDS.map(([rate, label]) => (
              <button
                key={rate}
                type="button"
                className={buttonStyles.quietbtn}
                aria-pressed={state.speechRate === rate}
                onClick={() => updateState((prev) => ({ ...prev, speechRate: rate }))}
              >
                {label}
              </button>
            ))}
          </div>
        </div>

        <div className={styles.speechGroup}>
          <span className={styles.speechLabel}>Авто-озвучка</span>
          <div className={styles.speechOptions} role="group" aria-label="Авто-озвучка новой карточки">
            <button
              type="button"
              className={buttonStyles.quietbtn}
              aria-pressed={Boolean(state.autoSpeak)}
              onClick={() => updateState((prev) => ({ ...prev, autoSpeak: !prev.autoSpeak }))}
            >
              {state.autoSpeak ? 'Включена для новых карточек' : 'Выключена'}
            </button>
          </div>
        </div>
      </div>

      <div className={styles.speechTest}>
        <button
          type="button"
          className={buttonStyles.quietbtn}
          onClick={() =>
            speakText(
              'Good morning! Let us practice English in context.',
              state.speechRate,
              note,
              state.speechAccent
            )
          }
        >
          <Icon name="volume" /> Проверить голос
        </button>
      </div>
    </section>
  );
}
