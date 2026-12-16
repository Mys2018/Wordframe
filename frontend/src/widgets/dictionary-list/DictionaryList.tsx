import { useMemo, useState } from 'react';
import { useAppState } from '@/entities/session';
import { weakWordIds, wordStatus } from '@/entities/word';
import { calendarDay, cleared, reviewDue, shuffle, speakText } from '@/shared/lib';
import type { WordCard } from '@/shared/types';
import { buttonStyles, Icon, panelStyles } from '@/shared/ui';
import styles from './DictionaryList.module.css';

type DictFilter = 'all' | 'due' | 'weak';

const FILTER_LABELS: readonly [DictFilter, string][] = [
  ['all', 'Все'],
  ['due', 'К повторению'],
  ['weak', 'С ошибками'],
];

const BADGE_CLASS: Record<string, string> = {
  'badge-new': styles.badgeNew,
  'badge-due': styles.badgeDue,
  'badge-learn': styles.badgeLearn,
  'badge-ok': styles.badgeOk,
};

export function DictionaryList() {
  const { state, bank, buildSession, updateState, navigate, saveWord } = useAppState();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<DictFilter>('all');

  const today = calendarDay();
  const weakIds = useMemo(() => weakWordIds(state.records, bank), [bank, state.records]);

  const savedCards = useMemo(
    () => state.saved.map((id) => bank.get(id)).filter((w): w is WordCard => Boolean(w)),
    [bank, state.saved]
  );

  const filtered = useMemo(() => {
    const q = query.toLowerCase().trim();
    return savedCards.filter((w) => {
      if (q && !`${w.word} ${w.right}`.toLowerCase().includes(q)) return false;
      const r = state.records[w.id];
      if (filter === 'due') return reviewDue(r) <= today;
      if (filter === 'weak') return Boolean(r && r.n > r.ok);
      return true;
    });
  }, [filter, query, savedCards, state.records, today]);

  const startReview = (kind: 'saved' | 'weak') => {
    const list = kind === 'weak' ? weakIds.slice(0, 10) : shuffle(state.saved).slice(0, 10);
    if (!list.length) return;
    updateState((prev) => ({
      ...prev,
      review: buildSession(list, prev.direction, prev),
    }));
    navigate('practice');
  };

  return (
    <>
      <div className={panelStyles.rowhead}>
        <h2>Мой словарь</h2>
        {(weakIds.length > 0 || state.saved.length > 0) && (
          <div className={panelStyles.rowheadActions}>
            {weakIds.length > 0 && (
              <button
                type="button"
                className={buttonStyles.quietbtn}
                onClick={() => startReview('weak')}
              >
                Сложные слова ({weakIds.length})
              </button>
            )}
            {state.saved.length > 0 && (
              <button
                type="button"
                className={buttonStyles.primary}
                onClick={() => startReview('saved')}
              >
                Повторить слова
              </button>
            )}
          </div>
        )}
      </div>

      {state.saved.length === 0 ? (
        <div className={`${panelStyles.panel} ${panelStyles.empty}`}>
          <span className={panelStyles.tile}>
            <Icon name="book" />
          </span>
          <h3>Здесь будут твои слова</h3>
          <p>Нажми на закладку в карточке, чтобы сохранить слово вместе с примером.</p>
          <button
            type="button"
            className={buttonStyles.primary}
            onClick={() => navigate('practice')}
          >
            К тренировке
          </button>
        </div>
      ) : (
        <>
          <div className={styles.dictToolbar}>
            <input
              id="search"
              className={styles.search}
              aria-label="Поиск по словарю"
              placeholder="Найти слово или перевод"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
            />
            <div className={styles.dictFilters} role="group" aria-label="Фильтр словаря">
              {FILTER_LABELS.map(([val, label]) => (
                <button
                  key={val}
                  type="button"
                  className={buttonStyles.quietbtn}
                  aria-pressed={filter === val}
                  onClick={() => setFilter(val)}
                >
                  {label}
                </button>
              ))}
            </div>
          </div>

          <div className={styles.list} id="entries">
            {filtered.length === 0 ? (
              <p className={`${panelStyles.panel} ${panelStyles.empty}`}>
                По этому запросу слов пока нет.
              </p>
            ) : (
              filtered.map((w) => {
                const r = state.records[w.id];
                const st = wordStatus(w.id, state.records, today);
                const contexts = w.contexts?.length
                  ? w.contexts
                  : [{ sentence: w.sentence, translation: w.translation }];
                return (
                  <article key={w.id} className={`${panelStyles.panel} ${styles.entry}`}>
                    <div>
                      <div className={styles.entryHead}>
                        <small>{w.level}</small>
                        <span className={`${styles.wordBadge} ${BADGE_CLASS[st.cls] ?? styles.badgeNew}`}>
                          {st.label}
                        </span>
                        {r?.n ? (
                          <span className={styles.wordAcc} title="Верных ответов">
                            {r.ok}/{r.n}
                          </span>
                        ) : null}
                      </div>
                      <div>
                        <b lang="en">{w.word}</b> · {w.right}
                      </div>
                      {contexts.map((ctx, idx) => (
                        <div key={idx} className={styles.entryContext}>
                          <p lang="en">{cleared(ctx.sentence)}</p>
                          <p>{ctx.translation}</p>
                        </div>
                      ))}
                    </div>
                    <div className={`${panelStyles.tools} ${styles.tools}`}>
                      <button
                        type="button"
                        className={buttonStyles.iconbtn}
                        aria-label="Прослушать фразу"
                        title="Прослушать фразу"
                        onClick={() => speakText(contexts[0]?.sentence ?? w.sentence, state.speechRate)}
                      >
                        <Icon name="volume" />
                      </button>
                      <button
                        type="button"
                        className={`${buttonStyles.iconbtn} ${buttonStyles.saved}`}
                        aria-label="Убрать из словаря"
                        title="Убрать из словаря"
                        aria-pressed="true"
                        onClick={() => saveWord(w.id)}
                      >
                        <Icon name="save" />
                      </button>
                    </div>
                  </article>
                );
              })
            )}
          </div>
        </>
      )}
    </>
  );
}
