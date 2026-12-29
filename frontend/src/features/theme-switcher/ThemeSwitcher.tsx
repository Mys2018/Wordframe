import { useState, type CSSProperties } from 'react';
import {
  accentPresets,
  applyAccent,
  applyTheme,
  currentAccent,
  currentTheme,
  defaultAccent,
  themePresets,
} from '@/shared/lib';
import type { ThemeId } from '@/shared/types';
import { buttonStyles, Icon, panelStyles } from '@/shared/ui';
import styles from './ThemeSwitcher.module.css';

export function ThemeSwitcher() {
  const [theme, setTheme] = useState<ThemeId>(() => currentTheme());
  const [accent, setAccent] = useState<string>(() => currentAccent());

  const handleTheme = (id: ThemeId, presetAccent: string) => {
    applyTheme(id);
    setTheme(id);
    if (presetAccent) {
      applyAccent(presetAccent);
      setAccent(presetAccent.toLowerCase());
    }
  };

  const handleAccent = (hex: string) => {
    applyAccent(hex);
    setAccent(hex.toLowerCase());
  };

  return (
    <section className={`${panelStyles.panel} ${panelStyles.sidebox} ${styles.themePanel}`}>
      <div className={styles.themeHeading}>
        <span className={styles.themeIcon}>
          <Icon name="moon" />
        </span>
        <div>
          <h3>Оформление</h3>
          <p>Тема и акцент сохраняются на этом устройстве</p>
        </div>
      </div>

      <div className={styles.themeGrid} role="group" aria-label="Тема оформления">
        {themePresets.map(([id, label, bg, card, presetAccent]) => (
          <button
            key={id}
            type="button"
            className={styles.themeCard}
            aria-pressed={theme === id}
            onClick={() => handleTheme(id, presetAccent)}
          >
            <span className={styles.themePreview}>
              <i style={{ background: bg }} />
              <i style={{ background: card }} />
              <i style={{ background: presetAccent }} />
            </span>
            <span>{label}</span>
          </button>
        ))}
      </div>

      <div className={styles.accentSettings}>
        <span className={styles.accentLabel}>Акцентный цвет</span>
        <div className={styles.accentControls}>
          <div className={styles.accentSwatches} role="group" aria-label="Акцентный цвет">
            {accentPresets.map(([hex, label]) => (
              <button
                key={hex}
                type="button"
                className={styles.accentSwatch}
                style={{ '--swatch': hex } as CSSProperties}
                aria-label={label}
                title={label}
                aria-pressed={accent === hex}
                onClick={() => handleAccent(hex)}
              />
            ))}
            <label className={styles.accentCustom} title="Свой цвет" aria-label="Выбрать свой цвет">
              <input
                id="accent-picker"
                type="color"
                value={accent}
                onChange={(e) => handleAccent(e.target.value)}
              />
            </label>
          </div>
          {accent !== defaultAccent && (
            <button
              type="button"
              className={`${buttonStyles.quietbtn} ${styles.accentReset}`}
              onClick={() => handleAccent(defaultAccent)}
            >
              Сбросить
            </button>
          )}
        </div>
      </div>
    </section>
  );
}
