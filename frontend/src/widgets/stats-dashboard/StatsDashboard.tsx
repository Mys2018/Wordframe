import { useMemo, useState } from 'react';
import { useAppState, useContent } from '@/entities/session';
import {
  evaluateAchievements,
  evaluateDailyQuests,
  getRankProgress,
  MAX_STREAK_FREEZES,
  STREAK_FREEZE_COST,
} from '@/entities/gamification';
import { isThinkingDone, thinkingPool } from '@/entities/thinking';
import { cardsAtLevel, gameCollection, weakWordIds, wordsDue } from '@/entities/word';
import { PlacementTestModal } from '@/features/placement-test';
import { ProgressBackup } from '@/features/progress-backup';
import { calendarDay, computeReviewForecast, computeStreaks, day, dayNumberToKey, heatmapDateFormat, shuffle } from '@/shared/lib';
import { buttonStyles, Icon, panelStyles } from '@/shared/ui';
import styles from './StatsDashboard.module.css';

const DAILY_GOALS = [10, 20, 30, 50] as const;

export function StatsDashboard() {
  const { words, levels, grammarTopics, gapBank, thinkingData } = useContent();
  const { state, bank, buildSession, newWorkout, updateState, navigate, buyStreakFreeze } = useAppState();
  const [placementOpen, setPlacementOpen] = useState(false);

  const today = calendarDay();
  const todayKey = day();

  const { count, correct, streaks, weakIds, weekAnswers, prevWeekAnswers, masteredCount, dueCount, weakestTopics } = useMemo(() => {
    const records = Object.entries(state.records);
    const totalCount = records.reduce((total, [, r]) => total + r.n, 0);
    const totalCorrect = records.reduce((total, [, r]) => total + r.ok, 0);
    const mastered = records.filter(([id, r]) => bank.has(id) && (r.reviewStage || 0) >= 4).length;
    let last7 = 0;
    let prev7 = 0;
    for (let offset = 0; offset < 7; offset++) {
      last7 += state.days[dayNumberToKey(today - offset)] || 0;
      prev7 += state.days[dayNumberToKey(today - 7 - offset)] || 0;
    }
    const topicPerf = grammarTopics
      .map((topic) => {
        let n = 0;
        let ok = 0;
        for (const ex of topic.exercises) {
          const r = state.records[ex.id];
          if (r) {
            n += r.n;
            ok += r.ok;
          }
        }
        return { topic, n, ok, acc: n ? ok / n : 1 };
      })
      .filter((t) => t.n > 0 && t.ok < t.n)
      .sort((a, b) => a.acc - b.acc)
      .slice(0, 2);

    return {
      count: totalCount,
      correct: totalCorrect,
      streaks: computeStreaks(state.days, today, state.frozenDays),
      weakIds: weakWordIds(state.records, bank),
      weekAnswers: last7,
      prevWeekAnswers: prev7,
      masteredCount: mastered,
      dueCount: wordsDue(state.records, state.saved, bank, today).length,
      weakestTopics: topicPerf,
    };
  }, [bank, grammarTopics, state.days, state.frozenDays, state.records, state.saved, today]);

  const rank = useMemo(() => getRankProgress(state.xp), [state.xp]);
  const quests = useMemo(() => evaluateDailyQuests(state, todayKey), [state, todayKey]);
  const achievements = useMemo(() => evaluateAchievements(state, bank, today), [bank, state, today]);
  const unlockedCount = achievements.unlockedIds.length;
  const forecast = useMemo(
    () => computeReviewForecast(state.records, state.saved, bank, today, 7),
    [bank, state.records, state.saved, today]
  );
  const forecastMax = useMemo(
    () => Math.max(1, ...forecast.map((d) => d.count)),
    [forecast]
  );

  const summary: [string, string | number, string][] = [
    ['Ответов', count, ''],
    ['Точность', count ? `${Math.round((100 * correct) / count)}%` : '—', ''],
    ['Серия дней', streaks.current, `Лучшая: ${streaks.best}`],
    ['Дней практики', Object.keys(state.days).length, ''],
  ];

  const goal = state.dailyGoal || 10;
  const heatmapCells = useMemo(() => {
    const endDow = (new Date(today * 86400000).getUTCDay() + 6) % 7;
    const total = 23 * 7 + endDow + 1; // 24 weeks on desktop
    const mobileCut = total - (11 * 7 + endDow + 1); // last 12 weeks shown on mobile
    const start = today - total + 1;
    const cells: { key: string; lvl: number; label: string; desktopOnly: boolean }[] = [];
    for (let i = 0; i < total; i++) {
      const d = start + i;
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
      cells.push({ key: dayKey, lvl, label, desktopOnly: i < mobileCut });
    }
    return cells;
  }, [goal, state.days, today]);

  const levelSections = useMemo(
    () =>
      levels.map(
        (level) => [level, cardsAtLevel(words, level, state.includeCasualties).map((c) => c.id)] as const
      ),
    [levels, state.includeCasualties, words]
  );

  const extraSections = useMemo(() => {
    const sections: [string, string[]][] = [
      [`Сюжетная подборка: ${gameCollection}`, cardsAtLevel(words, gameCollection).map((c) => c.id)],
    ];
    if (state.customCards.length) {
      sections.push(['Свои карточки', state.customCards.map((c) => c.id)]);
    }
    if (state.aiCards.length) {
      sections.push(['Слова от ИИ', state.aiCards.map((c) => c.id)]);
    }
    sections.push(['Пропуски', [...gapBank.keys()]]);
    return sections;
  }, [gapBank, state.aiCards, state.customCards, words]);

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
          <div className={panelStyles.rowheadActions}>
            <a className={buttonStyles.quietbtn} href="#dictionary/weak">
              Список сложных ({weakIds.length})
            </a>
            <button type="button" className={buttonStyles.primary} onClick={handleReviewWeak}>
              Повторить сложные
            </button>
          </div>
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

      <section className={`${panelStyles.panel} ${panelStyles.sidebox} ${styles.gamificationPanel}`}>
        <div className={styles.rankCol}>
          <div className={styles.rankHead}>
            <span className={panelStyles.tile}>
              <Icon name="trophy" />
            </span>
            <div>
              <span className={panelStyles.meta}>Уровень {rank.level}</span>
              <h3>{rank.title}</h3>
            </div>
            <strong className={styles.xpTotal}>{rank.currentXp} XP</strong>
          </div>
          <div className={panelStyles.meter}>
            <b style={{ width: `${rank.progressPct}%` }} />
          </div>
          <div className={styles.rankMeta}>
            <span>До уровня {rank.level + 1}: {rank.xpToNext} XP</span>
            <span>
              <Icon name="flame" className={styles.inlineIcon} /> Лучшая серия: ×{state.bestCombo}
            </span>
          </div>
        </div>

        <div className={styles.questsCol}>
          <h4>Задания дня</h4>
          <ul className={styles.questList}>
            {quests.map((q) => (
              <li key={q.id} className={q.done ? styles.questDone : undefined}>
                <span className={styles.questCheck} aria-hidden="true">
                  {q.done ? <Icon name="check" /> : null}
                </span>
                <span className={styles.questTitle}>
                  {q.title}
                  {q.rewardLabel && <small>{q.rewardLabel}</small>}
                </span>
                <span className={styles.questCount}>
                  {q.current} / {q.target}
                </span>
              </li>
            ))}
          </ul>
          <div className={styles.freezeRow}>
            <span>
              <Icon name="shield" className={styles.inlineIcon} /> Заморозки серии:{' '}
              <strong>
                {state.streakFreezes} / {MAX_STREAK_FREEZES}
              </strong>
            </span>
            <button
              type="button"
              className={buttonStyles.quietbtn}
              disabled={state.streakFreezes >= MAX_STREAK_FREEZES || state.xp < STREAK_FREEZE_COST}
              onClick={buyStreakFreeze}
            >
              Купить ({STREAK_FREEZE_COST} XP)
            </button>
          </div>
        </div>
      </section>

      <section className={`${panelStyles.panel} ${panelStyles.sidebox} ${styles.goalPanel}`}>
        <div className={styles.goalRow}>
          <div>
            <h3>Недельный итог</h3>
            <p className={panelStyles.desc}>
              За 7 дней: <strong>{weekAnswers}</strong> отв.
              {prevWeekAnswers > 0
                ? ` (${weekAnswers >= prevWeekAnswers ? '+' : ''}${weekAnswers - prevWeekAnswers} к прошлой неделе)`
                : ''}
              {' · '}Закреплено: <strong>{masteredCount}</strong>
              {' · '}Кальки в книге:{' '}
              <a href="#thinking" style={{ textDecoration: 'underline' }}>
                {state.savedCalques.filter((c) => !c.resolved).length}
              </a>
            </p>
          </div>
          <button
            type="button"
            className={buttonStyles.quietbtn}
            onClick={() => setPlacementOpen(true)}
          >
            <Icon name="compass" /> Пройти тест уровня
          </button>
        </div>
        {weakestTopics.length > 0 && (
          <div className={styles.weakTopicsRow}>
            <span className={panelStyles.meta}>Слабые темы грамматики:</span>
            {weakestTopics.map(({ topic, ok, n }) => (
              <button
                key={topic.id}
                type="button"
                className={buttonStyles.quietbtn}
                onClick={() => {
                  updateState((prev) => {
                    const next = { ...prev, mode: 'gap' as const, gapTopic: topic.id, activeAiDeck: false, review: null };
                    return { ...next, sessions: { ...prev.sessions, [`gap:${topic.id}`]: newWorkout(next) } };
                  });
                  navigate('practice');
                }}
              >
                {topic.title} ({Math.round((100 * ok) / n)}%) — отработать
              </button>
            ))}
          </div>
        )}
      </section>

      <div className={`${panelStyles.panel} ${panelStyles.sidebox} ${styles.heatmapPanel}`}>
        <div className={styles.heatmapHead}>
          <div>
            <h3>Активность</h3>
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
        <div className={styles.heatmapBody}>
          <div className={styles.heatmapGrid} role="img" aria-label="Календарь активности">
            {heatmapCells.map((cell) => (
              <span
                key={cell.key}
                className={`${styles.hmCell} ${cell.desktopOnly ? styles.hmDesktopOnly : ''}`}
                data-level={cell.lvl}
                title={cell.label}
                aria-label={cell.label}
              />
            ))}
          </div>
          <div className={styles.heatmapSummary}>
            <div className={styles.hmStat}>
              <span>За 7 дней</span>
              <strong>{weekAnswers}</strong>
            </div>
            <div className={styles.hmStat}>
              <span>Закреплено слов</span>
              <strong>{masteredCount}</strong>
            </div>
            <div className={styles.hmStat}>
              <span>К повторению</span>
              <strong>{dueCount}</strong>
            </div>
          </div>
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

      <section className={`${panelStyles.panel} ${panelStyles.sidebox} ${styles.forecastPanel}`}>
        <h3>Прогноз повторений на 7 дней</h3>
        <p className={panelStyles.desc}>Сколько слов из словаря и пройденных карточек понадобится повторить.</p>
        <div className={styles.forecastBars} role="img" aria-label="Прогноз повторений на неделю">
          {forecast.map((d) => (
            <div key={d.dayOffset} className={styles.forecastCol}>
              <span className={styles.forecastCount}>{d.count}</span>
              <div className={styles.forecastTrack}>
                <div
                  className={styles.forecastFill}
                  style={{ height: `${d.count ? Math.max(10, Math.round((d.count / forecastMax) * 100)) : 4}%` }}
                  data-empty={d.count === 0 ? '1' : undefined}
                />
              </div>
              <span className={styles.forecastLabel} title={d.label}>
                <span className={styles.forecastLabelFull}>{d.label}</span>
                <span className={styles.forecastLabelShort}>
                  {d.dayOffset === 0 ? 'Сег.' : d.dayOffset === 1 ? 'Зав.' : d.label}
                </span>
              </span>
            </div>
          ))}
        </div>
      </section>

      <section className={`${panelStyles.panel} ${panelStyles.sidebox} ${styles.achievementsPanel}`}>
        <div className={styles.achievementsHead}>
          <div>
            <h3>Достижения</h3>
            <p className={panelStyles.desc}>
              Открыто {unlockedCount} из {achievements.list.length}.
            </p>
          </div>
        </div>
        <div className={styles.achievementsGrid}>
          {achievements.list.map((ach) => (
            <div
              key={ach.id}
              className={`${styles.achCard} ${ach.unlocked ? styles.achUnlocked : styles.achLocked}`}
            >
              <span className={styles.achIcon}>
                <Icon name={ach.icon} />
              </span>
              <div className={styles.achCopy}>
                <b>{ach.title}</b>
                <span>{ach.desc}</span>
              </div>
              {ach.unlocked && (
                <span className={styles.achBadge} aria-label="Получено">
                  <Icon name="check" />
                </span>
              )}
            </div>
          ))}
        </div>
      </section>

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
      <PlacementTestModal open={placementOpen} onClose={() => setPlacementOpen(false)} />
    </>
  );
}
