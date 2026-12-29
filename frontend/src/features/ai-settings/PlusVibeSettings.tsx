import { useEffect, useState, type FormEvent } from 'react';
import { useAi, useContent } from '@/entities/session';
import { buttonStyles, panelStyles } from '@/shared/ui';
import styles from './AiSettings.module.css';

function ModelSpeedBadge({ speed }: { speed: string }) {
  if (speed === 'fast') {
    return <span className={`${styles.modelSpeedBadge} ${styles.speedFast}`}>Быстрая</span>;
  }
  if (speed === 'balanced') {
    return <span className={`${styles.modelSpeedBadge} ${styles.speedBalanced}`}>Баланс</span>;
  }
  return null;
}

export function PlusVibeSettings() {
  const { config } = useContent();
  const {
    aiSettings,
    settingsBusy,
    settingsMessage,
    modelTests,
    loadSettings,
    saveAiSettings,
  } = useAi();

  const [selectedModel, setSelectedModel] = useState(aiSettings?.model ?? '');
  const [keySource, setKeySource] = useState<'shared' | 'personal'>(aiSettings?.keySource ?? 'shared');
  const [apiKey, setApiKey] = useState('');

  useEffect(() => {
    if (!aiSettings) {
      void loadSettings();
    } else {
      setSelectedModel(aiSettings.model);
      if (aiSettings.keySource) setKeySource(aiSettings.keySource);
    }
  }, [aiSettings, loadSettings]);

  if (!aiSettings) {
    return (
      <div className={`${panelStyles.panel} ${panelStyles.sidebox} ${styles.aiSettings}`}>
        <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '10px' }}>
          <span>{settingsMessage || 'Загрузка…'}</span>
          {settingsMessage && (
            <button type="button" className={buttonStyles.quietbtn} onClick={() => void loadSettings()}>
              Повторить
            </button>
          )}
        </div>
      </div>
    );
  }

  const statusText = config.quota
    ? aiSettings.keySource === 'personal'
      ? 'Используется твой ключ.'
      : 'Используется общий ключ.'
    : aiSettings.configured
      ? 'Ключ сохранён для текущего запуска.'
      : 'Ключ пока не добавлен.';

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    const submitter = (e.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
    const testBoth = submitter?.value === 'both';
    const trimmedKey = apiKey.trim();
    void saveAiSettings(
      {
        model: selectedModel || aiSettings.model,
        ...(config.quota ? { keySource } : {}),
        ...(trimmedKey ? { apiKey: trimmedKey } : {}),
      },
      testBoth
    ).then(() => {
      setApiKey('');
    });
  };

  const results = [...modelTests.values()];

  return (
    <section className={`${panelStyles.panel} ${panelStyles.sidebox} ${styles.aiSettings}`}>
      <h3 className={styles.settingsTitle}>Генерация через PlusVibe</h3>
      <p>
        {statusText}{' '}
        {config.quota
          ? 'Свой ключ хранится в зашифрованном виде на сервере.'
          : 'Ключ хранится в памяти сервера до перезапуска.'}
      </p>

      <form id="ai-settings-form" onSubmit={handleSubmit}>
        <fieldset disabled={settingsBusy}>
          {config.quota && (
            <div className={styles.keyOptions} role="group" aria-label="Ключ для ИИ">
              <label>
                <input
                  type="radio"
                  name="keySource"
                  value="shared"
                  checked={keySource !== 'personal'}
                  onChange={() => setKeySource('shared')}
                />
                Общий ключ · до 500 карточек за 5 часов
              </label>
              <label>
                <input
                  type="radio"
                  name="keySource"
                  value="personal"
                  checked={keySource === 'personal'}
                  onChange={() => setKeySource('personal')}
                />
                Свой ключ · без общего лимита
              </label>
            </div>
          )}

          <label>
            Свой ключ PlusVibe
            <input
              name="apiKey"
              className={styles.answerInput}
              type="password"
              maxLength={246}
              placeholder="sk-pv-…"
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              value={apiKey}
              onChange={(e) => setApiKey(e.target.value)}
            />
          </label>

          <div className={styles.modelField}>
            <span className={styles.modelFieldLabel}>Модель</span>
            <div className={styles.modelPicker} role="radiogroup" aria-label="Модель PlusVibe">
              {aiSettings.models.map((model) => (
                <label key={model.id} className={styles.modelOption}>
                  <input
                    type="radio"
                    name="model"
                    value={model.id}
                    checked={(selectedModel || aiSettings.model) === model.id}
                    onChange={() => setSelectedModel(model.id)}
                  />
                  <span className={styles.modelOptionLabel}>{model.label}</span>
                  <ModelSpeedBadge speed={model.speed} />
                </label>
              ))}
            </div>
          </div>

          <div className={styles.settingsActions}>
            <button className={buttonStyles.primary} type="submit">
              Сохранить
            </button>
            <button className={buttonStyles.quietbtn} type="submit" name="test" value="both">
              Сохранить и проверить
            </button>
            {config.quota && aiSettings.hasPersonalKey && (
              <button
                className={buttonStyles.quietbtn}
                type="button"
                onClick={() => {
                  if (!window.confirm('Удалить сохранённый личный ключ PlusVibe с сервера и перейти на общий ключ?')) return;
                  void saveAiSettings(
                    { model: selectedModel || aiSettings.model, keySource: 'shared', clearPersonalKey: true },
                    false
                  );
                }}
              >
                Удалить сохранённый ключ
              </button>
            )}
          </div>

          <p className={panelStyles.desc}>
            Проверка отправляет по одному запросу к каждой модели. При использовании общего ключа попытка расходует лимит.
          </p>
        </fieldset>
      </form>

      <p className={styles.statusText} role="status">
        {settingsMessage}
      </p>

      {results.length > 0 && (
        <ul className={styles.settingsResults} aria-live="polite">
          {results.map((result) => (
            <li key={result.label}>
              <div className={styles.settingsResultHead}>
                <b>{result.label}</b>
                <ModelSpeedBadge speed={result.speed} />
              </div>
              <span>{result.status}</span>
              {result.sample && <span lang="en">{result.sample}</span>}
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
