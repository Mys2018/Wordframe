import { useAppState, useContent } from '@/entities/session';
import { wordsDue } from '@/entities/word';
import { reviewDue, shuffle } from '@/shared/lib';
import type { PracticeMode } from '@/shared/types';
import { Icon, buttonStyles, panelStyles } from '@/shared/ui';
import styles from './DailyReviewBanner.module.css';

const reviewCountFormat = new Intl.NumberFormat('ru');
const reviewPlural = new Intl.PluralRules('ru');

export function reviewWordCount(count: number): string {
  const ending =
    ({ one: 'слово', few: 'слова', many: 'слов', other: 'слова' } as Record<string, string>)[
      reviewPlural.select(count)
    ] ?? 'слова';
  return `${reviewCountFormat.format(count)} ${ending}`;
}

export function DailyReviewBanner() {
  const { words, gapBank } = useContent();
  const { state, bank, buildSession, updateState, setHintOpen, dailySession, navigate } = useAppState();
  const dueIds = wordsDue(state.records, state.saved, bank);
  const count = dueIds.length;
  const pending = Boolean(state.dailyReview && state.dailyReview.pos < state.dailyReview.ids.length);
  const hasAny = Object.keys(state.records).some((id) => bank.has(id));

  const description = pending
    ? `Начатую подборку (${state.dailyReview?.isMix ? 'Микс дня' : 'Повторение'}) можно продолжить (${state.dailyReview!.pos}/${state.dailyReview!.ids.length}).`
    : count
      ? `${reviewWordCount(count)} к повторению.`
      : hasAny
        ? 'На сегодня всё.'
        : 'Здесь появятся слова из словаря и пройденных упражнений.';

  const startDailyReview = () => {
    const previous = state.dailyReview;
    if (!previous || previous.pos >= previous.ids.length) {
      const needsPractice = (id: string) => {
        const record = state.records[id];
        return record?.reviewStage === 0 || (reviewDue(record) === 0 && Boolean(record && record.n > record.ok));
      };
      const ids = [...dueIds]
        .sort(
          (a, b) =>
            Number(needsPractice(b)) - Number(needsPractice(a)) ||
            reviewDue(state.records[a]) - reviewDue(state.records[b])
        )
        .slice(0, 10);
      if (!ids.length) return;
      const nextDaily = {
        ...buildSession(ids, state.direction),
        direction: state.direction,
        format: state.answerFormat,
      };
      updateState((prev) => ({ ...prev, dailyReview: nextDaily }));
    }
    setHintOpen(false);
    if (!dailySession) navigate('practice/review');
  };

  const startDailyMix = () => {
    const dueSorted = [...dueIds].sort((a, b) => reviewDue(state.records[a]) - reviewDue(state.records[b]));
    const fallbackWordIds = shuffle(words.filter((w) => w.collection !== 'Casualties Unknown')).map((w) => w.id);
    const wordPool = [...new Set([...dueSorted, ...fallbackWordIds])].filter((id) => bank.has(id));
    const transIds = wordPool.slice(0, 5);
    const listenIds = wordPool.slice(5, 7);

    const gapAll = [...gapBank.values()];
    const weakGaps = gapAll
      .filter((ex) => {
        const r = state.records[ex.id];
        return r && r.n > r.ok;
      })
      .map((ex) => ex.id);
    const gapIds = [...new Set([...shuffle(weakGaps), ...shuffle(gapAll.map((ex) => ex.id))])].slice(0, 3);

    const ids = [...transIds, ...gapIds, ...listenIds];
    if (!ids.length) return;
    const itemModes: Record<string, PracticeMode> = {};
    for (const id of transIds) itemModes[id] = 'en-ru';
    for (const id of gapIds) itemModes[id] = 'gap';
    for (const id of listenIds) itemModes[id] = 'listen';

    const base = buildSession([...transIds, ...listenIds], 'en-ru');
    const nextMix = {
      ...base,
      ids,
      isMix: true,
      itemModes,
      direction: state.direction,
      format: 'choice' as const,
    };
    updateState((prev) => ({ ...prev, dailyReview: nextMix }));
    setHintOpen(false);
    if (!dailySession) navigate('practice/review');
  };

  const hasDue = pending || count > 0;

  return (
    <section
      className={`${styles.dailyReview} ${hasDue ? styles.hasDue : ''}`}
      aria-labelledby="daily-review-title"
    >
      <span className={`${panelStyles.tile} ${styles.tile}`}>
        <Icon name="repeat" />
      </span>
      <div className={styles.copy}>
        <h3 id="daily-review-title" tabIndex={-1}>
          Повторить сегодня
        </h3>
        <p>{description}</p>
      </div>
      <div className={styles.bannerActions}>
        {pending && (
          <button
            type="button"
            className={buttonStyles.textbtn}
            onClick={() => updateState((prev) => ({ ...prev, dailyReview: null }))}
          >
            Сбросить
          </button>
        )}
        <button
          type="button"
          className={buttonStyles.quietbtn}
          title="5 слов + 3 пропуска + 2 аудирования"
          onClick={startDailyMix}
        >
          <Icon name="spark" /> Микс дня (10)
        </button>
        {hasDue && (
          <button
            type="button"
            className={`${buttonStyles.primary} ${styles.actionBtn}`}
            onClick={startDailyReview}
          >
            {pending ? 'Продолжить' : 'Начать повторение'}
          </button>
        )}
      </div>
    </section>
  );
}
