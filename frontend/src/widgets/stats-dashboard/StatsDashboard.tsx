import { useMemo } from 'react';
import { useAppState, useContent } from '@/entities/session';
import { isThinkingDone, thinkingPool } from '@/entities/thinking';
import { cardsAtLevel, gameCollection, weakWordIds } from '@/entities/word';
import { ProgressBackup } from '@/features/progress-backup';
import { calendarDay, computeStreaks, dayNumberToKey, heatmapDateFormat, shuffle } from '@/shared/lib';
import { buttonStyles, panelStyles } from '@/shared/ui';
import styles from './StatsDashboard.module.css';

const DAILY_GOALS = [10, 20, 30, 50] as const;

export function StatsDashboard() {
  const { words, levels, gapBank, thinkingData } = useContent();
  const { state, bank, buildSession, updateState, navigate } = useAppState();

  const today = calendarDay();

  const { count, correct, streaks, weakIds } = useMemo(() => {
    const records = Object.values(state.records);
    const totalCount = records.reduce((total, r) => total + r.n, 0);
    const totalCorrect = records.reduce((total, r) => total + r.ok, 0);
    return {
      count: totalCount,
      correct: totalCorrect,
      streaks: computeStreaks(state.days, today),
      weakIds: weakWordIds(state.records, bank),
    };
  }, [bank, state.days, state.records, today]);

  const summary: [string, string | number, string][] = [
    ['Ответов', count, ''],
    ['Точность', count ? `${Math.round((100 * correct) / count)}%` : '—', ''],
    ['Серия дней', streaks.current, `Лучшая: ${streaks.best}`],
    ['Дней практики', Object.keys(state.days).length, ''],
  ];

  const goal = state.dailyGoal || 10;
  const heatmapCells = useMemo(() => {
    const endDow = (new Date(today * 86400000).getUTCDay() + 6) % 7;
    const total = 11 * 7 + endDow + 1;
    const start = today - total + 1;
    const cells: { key: string; lvl: number; label: string }[] = [];
    for (let d = start; d <= today; d++) {
      const dayKey = dayNumberToKey(d);
      const dayCount = state.days[dayKey] || 0;
      const lvl = !dayCount
        ? 0
        : dayCount >= goal
          ? 4
          : dayCount >= Math.ceil(goal * 0.6)
            ? 3
            : dayCount >= Math.ceil(goal * 0.3)
              ? 2
              : 1;
      const label = `${heatmapDateFormat.format(new Date(d * 86400000))}: ${dayCount}`;
      cells.push({ key: dayKey, lvl, label });
    }
    return cells;
  }, [goal, state.days, today]);

  const levelSections = useMemo(
    () => levels.map((level) => [level, cardsAtLevel(words, level).map((c) => c.id)] as const),
    [levels, words]
  );

  const extraSections = useMemo(() => {
    const sections: [string, string[]][] = [
      [`Сюжетная подборка: ${gameCollection}`, cardsAtLevel(words, gameCollection).map((c) => c.id)],
    ];
    if (state.aiCards.length) {
      sections.push(['Слова от ИИ', state.aiCards.map((c) => c.id)]);
    }
    sections.push(['Пропуски', [...gapBank.keys()]]);
    return sections;
  }, [gapBank, state.aiCards, words]);

  const thinkingStats = useMemo(() => {
    const enIds = thinkingPool(thinkingData, 'en2en').map((i) => i.id);
    const sitIds = thinkingPool(thinkingData, 'situation').map((i) => i.id);
    const frIds = thinkingPool(thinkingData, 'frame').map((i) => i.id);
    const knownSet = new Set([...enIds, ...sitIds, ...frIds]);
    const doneIds = Object.keys(state.thinkingDone || {});
    const extraAi = doneIds.filter((id) => !knownSet.has(id)).length;
    const rows: [string, string[]][] = [
      ['Без перевода (EN → EN)', enIds],
      ['Ситуация → Фраза', sitIds],
      ['Фреймы и перефраз', frIds],
    ];
    const totalDone =
      enIds.filter((id) => isThinkingDone(state.thinkingDone, id)).length +
      sitIds.filter((id) => isThinkingDone(state.thinkingDone, id)).length +
      frIds.filter((id) => isThinkingDone(state.thinkingDone, id)).length;
    const totalAll = enIds.length + sitIds.length + frIds.length;
    return { rows, totalDone, totalAll, extraAi };
  }, [state.thinkingDone, thinkingData]);

  const handleReviewWeak = () => {
    if (!weakIds.length) return;
    const list = shuffle(weakIds).slice(0, 10);
    updateState((prev) => ({
      ...prev,
      review: buildSession(list, prev.direction, prev),
    }));
    navigate('practice');
  };

  return (
    <>
      <div className={panelStyles.rowhead}>
        <h2>Твой прогресс</h2>
        {weakIds.length > 0 && (
          <button type="button" className={buttonStyles.quietbtn} onClick={handleReviewWeak}>
            Повторить сложные ({weakIds.length})
          </button>
        )}
      </div>

      <div className={styles.statsgrid}>
        {summary.map(([label, value, sub]) => (
          <div key={label} className={`${panelStyles.panel} ${panelStyles.sidebox}`}>
            <span className={panelStyles.meta}>{label}</span>
            <strong>{value}</strong>
            {sub && <small className={styles.streakSub}>{sub}</small>}
          </div>
        ))}
      </div>

      <div className={`${panelStyles.panel} ${panelStyles.sidebox} ${styles.heatmapPanel}`}>
        <div className={styles.heatmapHead}>
          <div>
            <h3>Активность за 12 недель</h3>
            <p className={panelStyles.desc}>Ответов в день относительно цели ({goal}).</p>
          </div>
          <div className={styles.heatmapLegend} aria-hidden="true">
            <span>Меньше</span>
            {[0, 1, 2, 3, 4].map((lvl) => (
              <i key={lvl} className={styles.hmCell} data-level={lvl} />
            ))}
            <span>Больше</span>
          </div>
        </div>
        <div className={styles.heatmapGrid} role="img" aria-label="Календарь активности за 12 недель">
          {heatmapCells.map((cell) => (
            <span
              key={cell.key}
              className={styles.hmCell}
              data-level={cell.lvl}
              title={cell.label}
              aria-label={cell.label}
            />
          ))}
        </div>
      </div>

      <div className={`${panelStyles.panel} ${panelStyles.sidebox} ${styles.goalPanel}`}>
        <div className={styles.goalRow}>
          <div>
            <h3>Цель на день</h3>
            <p className={panelStyles.desc}>Сколько ответов ты хочешь делать ежедневно.</p>
          </div>
          <div className={styles.goalPicker} role="group" aria-label="Цель на день">
            {DAILY_GOALS.map((n) => (
              <button
                key={n}
                type="button"
                className={buttonStyles.quietbtn}
                aria-pressed={goal === n}
                onClick={() => updateState((prev) => ({ ...prev, dailyGoal: n }))}
              >
                {n} в день
              </button>
            ))}
          </div>
        </div>
      </div>

      <div className={`${panelStyles.panel} ${panelStyles.sidebox} ${styles.statslevels}`}>
        <h3>Практика по разделам</h3>
        <p className={panelStyles.desc}>Сколько разных карточек ты уже разобрал.</p>
        {levelSections.map(([label, ids]) => {
          const seen = ids.filter((id) => state.records[id]).length;
          const pct = ids.length ? (100 * seen) / ids.length : 0;
          return (
            <div key={label} className={styles.levelstat}>
              <b>{label}</b>
              <div className={panelStyles.meter}>
                <b style={{ width: `${Math.min(100, pct)}%` }} />
              </div>
              <span>
                {seen} / {ids.length}
              </span>
            </div>
          );
        })}
        <h4 className={styles.statsSubhead}>Подборки и режимы</h4>
        {extraSections.map(([label, ids]) => {
          const seen = ids.filter((id) => state.records[id]).length;
          const pct = ids.length ? (100 * seen) / ids.length : 0;
          return (
            <div key={label} className={`${styles.levelstat} ${styles.gameStat}`}>
              <b>{label}</b>
              <div className={panelStyles.meter}>
                <b style={{ width: `${Math.min(100, pct)}%` }} />
              </div>
              <span>
                {seen} / {ids.length}
              </span>
            </div>
          );
        })}
      </div>

      <div className={`${panelStyles.panel} ${panelStyles.sidebox} ${styles.statslevels}`}>
        <div className={styles.thinkingStatsHead}>
          <div>
            <h3>Мышление</h3>
            <p className={panelStyles.desc}>
              Пройдено карточек: {thinkingStats.totalDone} из {thinkingStats.totalAll}
              {thinkingStats.extraAi > 0 ? ` (и ещё ${thinkingStats.extraAi} от ИИ)` : ''}.
            </p>
          </div>
          <a className={buttonStyles.quietbtn} href="#thinking">
            Перейти к разделу
          </a>
        </div>
        {thinkingStats.rows.map(([label, ids]) => {
          const done = ids.filter((id) => isThinkingDone(state.thinkingDone, id)).length;
          const pct = ids.length ? (100 * done) / ids.length : 0;
          return (
            <div key={label} className={`${styles.levelstat} ${styles.gameStat}`}>
              <b>{label}</b>
              <div className={panelStyles.meter}>
                <b style={{ width: `${Math.min(100, pct)}%` }} />
              </div>
              <span>
                {done} / {ids.length}
              </span>
            </div>
          );
        })}
      </div>

      <ProgressBackup />
    </>
  );
}
