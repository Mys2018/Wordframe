import { useAppState } from '@/entities/session';
import { wordsDue } from '@/entities/word';
import { reviewDue } from '@/shared/lib';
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
  const { state, bank, buildSession, updateState, setHintOpen, dailySession, navigate } = useAppState();
  const dueIds = wordsDue(state.records, state.saved, bank);
  const count = dueIds.length;
  const pending = Boolean(state.dailyReview && state.dailyReview.pos < state.dailyReview.ids.length);
  const hasAny = Object.keys(state.records).some((id) => bank.has(id));

  const description = pending
    ? 'Начатую подборку можно продолжить.'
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
      {hasDue && (
        <button
          type="button"
          className={`${buttonStyles.primary} ${styles.actionBtn}`}
          onClick={startDailyReview}
        >
          {pending ? 'Продолжить' : 'Начать повторение'}
        </button>
      )}
    </section>
  );
}
