import { useState, type FormEvent } from 'react';
import { useAi, useContent } from '@/entities/session';
import { useNotice } from '@/shared/model';
import { buttonStyles, Icon, panelStyles } from '@/shared/ui';
import styles from './AiSettings.module.css';

export function CustomAiForm() {
  const { config } = useContent();
  const { customAi, saveCustomAi, disableCustomAi } = useAi();
  const { note } = useNotice();

  const [format, setFormat] = useState<'openai' | 'anthropic'>(customAi?.format ?? 'openai');
  const [endpoint, setEndpoint] = useState(customAi?.endpoint ?? '');
  const [model, setModel] = useState(customAi?.model ?? '');
  const [key, setKey] = useState('');
  const [persist, setPersist] = useState(Boolean(customAi?.persist));

  if (!config.customAi) return null;

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    const ep = endpoint.trim();
    const mod = model.trim();
    let url: URL | null = null;
    try {
      url = new URL(ep);
    } catch {
      url = null;
    }
    if (
      !url ||
      url.protocol !== 'https:' ||
      url.port ||
      url.username ||
      url.password ||
      url.search ||
      url.hash ||
      !mod
    ) {
      note('Укажи публичный HTTPS-адрес и ID модели.');
      return;
    }
    const nextKey = key.trim() || (ep === customAi?.endpoint ? customAi.key : '');
    saveCustomAi({
      enabled: true,
      format,
      endpoint: ep,
      model: mod,
      key: nextKey,
      persist,
    });
    setKey('');
  };

  return (
    <details
      className={`${panelStyles.panel} ${panelStyles.sidebox} ${styles.aiSettings} ${styles.customAi}`}
      open={Boolean(customAi?.enabled)}
    >
      <summary>
        <Icon name="settings" /> Свой API
      </summary>
      <form id="custom-ai-form" onSubmit={handleSubmit}>
        <div className={styles.customAiGrid}>
          <label>
            Формат
            <select
              className={`${styles.answerInput} ${styles.selectInput}`}
              name="format"
              value={format}
              onChange={(e) => setFormat(e.target.value as 'openai' | 'anthropic')}
            >
              <option value="openai">OpenAI</option>
              <option value="anthropic">Anthropic</option>
            </select>
          </label>
          <label>
            Адрес API
            <input
              className={styles.answerInput}
              name="endpoint"
              type="url"
              maxLength={400}
              placeholder="https://api.example.com/v1"
              required
              value={endpoint}
              onChange={(e) => setEndpoint(e.target.value)}
            />
          </label>
          <label>
            Модель
            <input
              className={styles.answerInput}
              name="model"
              maxLength={160}
              required
              placeholder="ID модели"
              value={model}
              onChange={(e) => setModel(e.target.value)}
            />
          </label>
          <label>
            Ключ API
            <input
              className={styles.answerInput}
              name="key"
              type="password"
              maxLength={512}
              autoComplete="off"
              placeholder={
                customAi?.key
                  ? customAi.persist
                    ? 'Ключ сохранён в этом браузере'
                    : 'Ключ сохранён в этой вкладке'
                  : 'Если требуется'
              }
              value={key}
              onChange={(e) => setKey(e.target.value)}
            />
          </label>
        </div>
        <label className={styles.rememberCheck}>
          <input
            type="checkbox"
            checked={persist}
            onChange={(e) => setPersist(e.target.checked)}
          />
          <span>Запомнить подключение в этом браузере</span>
        </label>
        <div className={styles.settingsActions}>
          <button type="submit" className={buttonStyles.primary}>
            Подключить
          </button>
          {customAi?.enabled && (
            <button type="button" className={buttonStyles.quietbtn} onClick={disableCustomAi}>
              Вернуться к PlusVibe
            </button>
          )}
        </div>
        <p className={panelStyles.desc}>
          {persist
            ? 'Публичный HTTPS. Ключ сохранится в localStorage на этом устройстве — не включай на чужом ПК.'
            : 'Публичный HTTPS. Подключение сохраняется только до закрытия вкладки.'}
        </p>
      </form>
    </details>
  );
}
