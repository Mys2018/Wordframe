import { useMemo, useRef } from 'react';
import { useAi, useAppState, useContent } from '@/entities/session';
import { useNotice } from '@/shared/model';
import { mixedTopics } from '@/entities/grammar';
import { allParts, cardsAtLevel, gameCollection, isTranslationMode, partLabels } from '@/entities/word';
import { Icon, buttonStyles, panelStyles } from '@/shared/ui';
import type { PracticeMode } from '@/shared/types';
import styles from './TrainingSetup.module.css';

export const AI_THEME_PRESETS = ['Аэропорт', 'Кафе', 'Работа', 'Путешествия', 'Повседневность'];

export function AiThemePresets({
  value,
  onSelect,
}: {
  value: string;
  onSelect: (preset: string) => void;
}) {
  const active = value.trim().toLowerCase();
  return (
    <div className={styles.aiThemePresets} role="group" aria-label="Быстрые темы">
      {AI_THEME_PRESETS.map((preset) => (
        <button
          key={preset}
          type="button"
          aria-pressed={active === preset.toLowerCase()}
          onClick={() => onSelect(active === preset.toLowerCase() ? '' : preset)}
        >
          {preset}
        </button>
      ))}
    </div>
  );
}

export function TrainingSetup({ gap }: { gap: boolean }) {
  const { config, words, levels, levelLabels, topicsByGroup, topicsById } = useContent();
  const prevPreparedLevelRef = useRef<string | null>(null);
  const { aiEnabled, setAiAuto } = useAi();
  const { note } = useNotice();
  const {
    state,
    updateState,
    newWorkout,
    activeSession,
    aiCount,
    setAiCount,
    filtersOpen,
    setFiltersOpen,
    setHintOpen,
    setGapRuleOpen,
    navigate,
  } = useAppState();

  const translation = isTranslationMode(state.mode);
  const exercise = translation ? state.answerFormat : state.mode;
  const formats: [string, string][] = [
    ['choice', 'Варианты'],
    ['typed', 'Свой ответ'],
    ['listen', 'Аудирование'],
    ['speak', 'Произношение'],
    ['scramble', 'Сборка фразы'],
    ['gap', 'Пропуски'],
    ['flash', 'Карточки'],
  ];

  const directions: [PracticeMode, string, string, string][] = [
    ['en-ru', 'EN', 'RU', 'С английского на русский'],
    ['ru-en', 'RU', 'EN', 'С русского на английский'],
  ];

  const handleExerciseChange = (val: string) => {
    if (val === 'choice' || val === 'typed') {
      updateState((prev) => ({
        ...prev,
        review: isTranslationMode(prev.mode) ? prev.review : null,
        mode: prev.direction,
        answerFormat: val,
      }));
    } else {
      const nextMode = val as PracticeMode;
      updateState((prev) => ({
        ...prev,
        review: null,
        mode: nextMode,
        direction: isTranslationMode(nextMode) ? (nextMode as 'en-ru' | 'ru-en') : prev.direction,
      }));
    }
    setHintOpen(false);
    setGapRuleOpen(false);
  };

  const handleDirectionChange = (dir: PracticeMode) => {
    updateState((prev) => ({
      ...prev,
      review: null,
      mode: dir,
      direction: dir as 'en-ru' | 'ru-en',
    }));
    setHintOpen(false);
    setGapRuleOpen(false);
  };

  const handleSourceChange = (source: 'prepared' | 'generated') => {
    if (source === 'generated' && !aiEnabled) {
      if (config.localSettings) {
        navigate('settings');
        return;
      }
      note('Сначала настрой ключ на сервере.');
      return;
    }
    setAiAuto(false);
    if (source === 'generated' && !state.activeAiDeck && !levels.includes(state.level)) {
      prevPreparedLevelRef.current = state.level;
    }
    const restoredLevel = source === 'prepared' ? prevPreparedLevelRef.current : null;
    if (source === 'prepared') {
      prevPreparedLevelRef.current = null;
    }
    updateState((prev) => ({
      ...prev,
      activeAiDeck: source === 'generated',
      review: null,
      level:
        source === 'generated'
          ? !levels.includes(prev.level)
            ? 'B1'
            : prev.level
          : restoredLevel ?? prev.level,
    }));
  };

  const handleLevelOrPart = (field: 'level' | 'part', val: string) => {
    if (field === 'level') {
      prevPreparedLevelRef.current = null;
    }
    updateState((prev) => {
      const nextSessions = { ...prev.sessions };
      if (prev.activeAiDeck) {
        for (const k of Object.keys(nextSessions)) {
          if (k.startsWith('ai-deck:')) delete nextSessions[k];
        }
      }
      return {
        ...prev,
        review: null,
        [field]: val,
        sessions: nextSessions,
      };
    });
    setHintOpen(false);
    setGapRuleOpen(false);
  };

  const handleGapCountChange = (val: string) => {
    const count = Number(val);
    if (!Number.isInteger(count) || count < 1 || count > 20) {
      note('Укажи количество от 1 до 20.');
      return;
    }
    updateState((prev) => {
      const next = { ...prev, gapCount: count };
      if (!prev.activeAiDeck && !prev.review) {
        if (!Object.keys(activeSession.answers).length) {
          const wKey = `${prev.activeAiDeck ? 'ai-gap:' : 'gap:'}${prev.gapTopic}`;
          return { ...next, sessions: { ...prev.sessions, [wKey]: newWorkout(next) } };
        }
        note('Количество применится к следующей подборке.');
      }
      return next;
    });
  };

  const levelsAvailable = state.activeAiDeck
    ? new Map(levels.map((l): [string, string] => [l, l]))
    : levelLabels;
  const selectedLevel = levelsAvailable.has(state.level) ? state.level : 'B1';
  const partCounts = useMemo(() => {
    if (gap || state.activeAiDeck) return null;
    const levelCards = cardsAtLevel(words, selectedLevel, state.includeCasualties);
    const counts = new Map<string, number>([[allParts, levelCards.length]]);
    let phrasalCount = 0;
    for (const card of levelCards) {
      if (card.phrasal) phrasalCount++;
      counts.set(card.part, (counts.get(card.part) ?? 0) + 1);
    }
    counts.set('phrasal', phrasalCount);
    return counts;
  }, [gap, selectedLevel, state.activeAiDeck, state.includeCasualties, words]);
  const activeTheme = state.aiTheme.trim();

  const baseSummary = gap
    ? topicsById.get(state.gapTopic)?.title ?? 'Все темы'
    : `${levelLabels.get(state.level) ?? state.level} · ${partLabels.get(state.part) ?? state.part}`;
  const casualtiesNote =
    !gap && !state.activeAiDeck && !state.review && state.level !== gameCollection && !state.includeCasualties
      ? ' · без Casualties'
      : '';
  const summary =
    state.activeAiDeck && !state.review && activeTheme
      ? `${baseSummary} · ${activeTheme}`
      : `${baseSummary}${casualtiesNote}`;

  return (
    <section className={`${panelStyles.panel} ${styles.trainingSetup}`} aria-label="Настройки тренировки">
      <div className={styles.setupRow}>
        <label
          className={`${styles.filterSelect} ${styles.setupFormat} ${!translation ? styles.setupRowFull : ''}`}
        >
          Упражнение
          <select
            id="practice-exercise"
            value={exercise}
            onChange={(e) => {
              handleExerciseChange(e.target.value);
              e.currentTarget.blur();
            }}
          >
            {formats.map(([value, label]) => (
              <option key={value} value={value}>
                {label}
              </option>
            ))}
          </select>
        </label>

        {translation && (
          <div className={styles.setupField}>
            <span className={styles.setupLabel} id="direction-label">
              Направление
            </span>
            <div className={styles.directionSwitch} role="group" aria-labelledby="direction-label">
              {directions.map(([value, from, to, label]) => (
                <button
                  key={value}
                  type="button"
                  aria-label={label}
                  title={label}
                  aria-pressed={state.mode === value}
                  onClick={() => handleDirectionChange(value)}
                >
                  {from}
                  <Icon name="arrow" />
                  {to}
                </button>
              ))}
            </div>
          </div>
        )}

        <button
          type="button"
          className={styles.setupToggle}
          aria-expanded={filtersOpen}
          aria-controls="practice-controls"
          onClick={() => setFiltersOpen((o) => !o)}
        >
          <Icon name="settings" />
          <span className={styles.setupToggleLabel}>Настройки подборки</span>
          <span className={styles.setupSummary}>{summary}</span>
        </button>
      </div>

      <div id="practice-controls" className={styles.setupOptions} hidden={!filtersOpen}>
        {config.aiBatch ? (
          <div className={styles.setupField}>
            <span className={styles.setupLabel} id="source-label">
              Источник
            </span>
            <div className={styles.sourceSwitch} role="group" aria-labelledby="source-label">
              <button
                type="button"
                aria-pressed={!state.activeAiDeck}
                onClick={() => handleSourceChange('prepared')}
              >
                Готовые
              </button>
              <button
                type="button"
                aria-pressed={state.activeAiDeck}
                onClick={() => handleSourceChange('generated')}
              >
                ИИ
              </button>
            </div>
          </div>
        ) : (
          config.localSettings && (
            <p className={styles.aiUpgradeNote}>Подборки с ИИ доступны после обновления сервера Wordframe.</p>
          )
        )}

        {gap ? (
          <div className={`${styles.setupFields} ${styles.setupFieldsGap}`}>
            <label className={styles.filterSelect}>
              Тема
              <select
                id="gap-topic"
                value={state.gapTopic}
                onChange={(e) =>
                  updateState((prev) => ({ ...prev, gapTopic: e.target.value, review: null }))
                }
              >
                <option value={mixedTopics}>Все темы</option>
                {[...topicsByGroup].map(([group, topics]) => (
                  <optgroup key={group} label={group}>
                    {topics.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.title}
                      </option>
                    ))}
                  </optgroup>
                ))}
              </select>
            </label>
            <label className={`${styles.filterSelect} ${styles.countSelect}`} title="Размер следующей подборки">
              Карточек
              <input
                id="gap-count"
                type="number"
                min={1}
                max={20}
                step={1}
                value={state.gapCount}
                aria-label="Количество карточек в следующей подборке"
                onChange={(e) => handleGapCountChange(e.target.value)}
              />
            </label>
          </div>
        ) : (
          <div
            className={`${styles.setupFields} ${levels.includes(selectedLevel) ? styles.levelCode : ''}`}
          >
            <label className={styles.filterSelect}>
              Уровень
              <select
                id="practice-level"
                value={selectedLevel}
                onChange={(e) => handleLevelOrPart('level', e.target.value)}
              >
                {[...levelsAvailable].map(([id, label]) => (
                  <option key={id} value={id}>
                    {label}
                  </option>
                ))}
              </select>
            </label>
            <label className={styles.filterSelect}>
              Часть речи
              <select
                id="practice-part"
                value={state.part}
                onChange={(e) => handleLevelOrPart('part', e.target.value)}
              >
                {[...partLabels].map(([id, label]) => (
                  <option key={id} value={id}>
                    {partCounts ? `${label} (${partCounts.get(id) ?? 0})` : label}
                  </option>
                ))}
              </select>
            </label>
            {state.activeAiDeck && !state.review && config.aiCount && (
              <label className={`${styles.filterSelect} ${styles.countSelect}`}>
                Карточек
                <input
                  id="ai-count"
                  type="number"
                  min={1}
                  max={20}
                  step={1}
                  list="ai-count-options"
                  value={Number.isNaN(aiCount) ? '' : aiCount}
                  onChange={(e) => setAiCount(e.target.value === '' ? NaN : Number(e.target.value))}
                />
                <datalist id="ai-count-options">
                  <option value="6" />
                  <option value="10" />
                  <option value="15" />
                  <option value="20" />
                </datalist>
              </label>
            )}
          </div>
        )}

        {state.activeAiDeck && !state.review && (
          <div className={styles.aiThemeRow}>
            <label className={styles.filterSelect}>
              Тема предложений (необязательно)
              <div className={styles.aiThemeInputWrap}>
                <input
                  id="ai-theme"
                  type="text"
                  maxLength={200}
                  autoComplete="off"
                  placeholder="Например: аэропорт, кафе, собеседование"
                  value={state.aiTheme}
                  onChange={(e) =>
                    updateState((prev) => ({ ...prev, aiTheme: e.target.value.slice(0, 200) }))
                  }
                />
                {state.aiTheme && (
                  <button
                    type="button"
                    className={`${buttonStyles.iconbtn} ${styles.aiThemeClear}`}
                    aria-label="Очистить тему"
                    title="Очистить тему"
                    onClick={() => updateState((prev) => ({ ...prev, aiTheme: '' }))}
                  >
                    <Icon name="cross" />
                  </button>
                )}
              </div>
            </label>
            <AiThemePresets
              value={state.aiTheme}
              onSelect={(next) => updateState((prev) => ({ ...prev, aiTheme: next }))}
            />
          </div>
        )}

        <div className={styles.trainingOptions} role="group" aria-label="Настройки тренировки">
          <button
            type="button"
            aria-pressed={Boolean(state.infinite)}
            title={
              state.activeAiDeck
                ? 'После каждой подборки ИИ создаст новую и спишет лимит'
                : 'Автоматически начинать следующую подборку'
            }
            onClick={() => updateState((prev) => ({ ...prev, infinite: !prev.infinite }))}
          >
            <Icon name="infinity" /> Бесконечно
          </button>

          {!gap && !state.activeAiDeck && !state.review && state.level !== gameCollection && (
            <button
              type="button"
              aria-pressed={Boolean(state.includeCasualties)}
              title="Включать игровую лексику Casualties Unknown в общий пул уровней A1–C1"
              onClick={() =>
                updateState((prev) => ({
                  ...prev,
                  includeCasualties: !prev.includeCasualties,
                  review: null,
                }))
              }
            >
              <Icon name="layers" /> Casualties в пуле
            </button>
          )}

          {state.activeAiDeck && !state.review && (
            <button
              type="button"
              aria-pressed={state.sentenceStyle === 'complex'}
              title="Более длинные и сложные предложения для новых подборок ИИ"
              onClick={() =>
                updateState((prev) => ({
                  ...prev,
                  sentenceStyle: prev.sentenceStyle === 'complex' ? 'standard' : 'complex',
                }))
              }
            >
              <Icon name="pencil" /> Сложные предложения
            </button>
          )}

          {state.infinite && state.activeAiDeck && !state.review && (
            <span className={styles.trainingOptionsNote}>Новые подборки ИИ расходуют лимит</span>
          )}
        </div>
      </div>
    </section>
  );
}
