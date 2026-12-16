import { Fragment, useEffect } from 'react';
import { useAi, useAppState, useContent } from '@/entities/session';
import { useGloss, useNotice } from '@/shared/model';
import { speakText } from '@/shared/lib';
import { Icon, buttonStyles, panelStyles } from '@/shared/ui';
import styles from './GrammarViewer.module.css';

function AiGlossSentence({
  text,
  glosses,
}: {
  text: string;
  glosses: string[];
}) {
  const { toggleGloss } = useGloss();
  const parts = text.split(/([A-Za-z]+(?:'[A-Za-z]+)?)/);
  let glossIndex = 0;

  return (
    <>
      {parts.map((part, idx) => {
        if (!part) return null;
        if (/^[A-Za-z]/.test(part)) {
          const gIdx = glossIndex++;
          const gloss = glosses[gIdx] ?? '';
          if (gloss) {
            return (
              <button
                key={idx}
                type="button"
                className="lookup"
                aria-pressed="false"
                onClick={(e) => {
                  e.stopPropagation();
                  toggleGloss(e.currentTarget, gloss);
                }}
              >
                {part}
              </button>
            );
          }
        }
        return <Fragment key={idx}>{part}</Fragment>;
      })}
    </>
  );
}

function HighlightedSentence({ text, target }: { text: string; target?: string }) {
  if (!target) return <>{text}</>;
  const start = text.toLowerCase().indexOf(target.toLowerCase());
  if (start < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, start)}
      <mark>{text.slice(start, start + target.length)}</mark>
      {text.slice(start + target.length)}
    </>
  );
}

export function GrammarViewer() {
  const { grammarTopics, grammarVisuals, topicsById, topicsByGroup } = useContent();
  const { state, route, navigate, newWorkout, updateState } = useAppState();
  const {
    aiEnabled,
    aiExamples,
    grammarPendingTopics,
    grammarErrors,
    cancelGrammarExamples,
    dismissGrammarError,
    generate,
  } = useAi();
  const { note } = useNotice();

  const active = topicsById.get(route[1]) ?? grammarTopics[0];

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [active?.id]);

  if (!active) return null;

  const isTopicPending = grammarPendingTopics.has(active.id);
  const topicError = grammarErrors.get(active.id);
  const visual = grammarVisuals[active.id];
  const timeline = visual?.timeline;
  const extraExamples = aiExamples.get(active.id) ?? [];
  const allExamples: [string, string, string[]?][] = [...active.examples, ...extraExamples];

  const handlePracticeTopic = () => {
    updateState((prev) => {
      const next = {
        ...prev,
        mode: 'gap' as const,
        gapTopic: active.id,
        activeAiDeck: false,
        review: null,
      };
      return {
        ...next,
        sessions: {
          ...prev.sessions,
          [`gap:${active.id}`]: newWorkout(next),
        },
      };
    });
    navigate('practice');
  };

  return (
    <>
      <div className={panelStyles.rowhead}>
        <h2>Грамматика</h2>
      </div>

      {topicError && (
        <div
          className={`${panelStyles.panel} ${styles.statusMessage}`}
          role="status"
        >
          <strong>Не удалось создать примеры</strong>
          <p className={panelStyles.desc}>{topicError}</p>
          <button
            type="button"
            className={buttonStyles.textbtn}
            onClick={() => dismissGrammarError(active.id)}
          >
            Скрыть
          </button>
        </div>
      )}

      <div className={styles.grammarLayout}>
        <aside className={`${panelStyles.panel} ${styles.grammarIndex}`} aria-label="Темы грамматики">
          {[...topicsByGroup].map(([group, topics]) => (
            <div key={group} className={styles.grammarGroup}>
              <h3>{group}</h3>
              {topics.map((topic) => (
                <a
                  key={topic.id}
                  className={styles.grammarTopic}
                  href={`#grammar/${topic.id}`}
                  aria-current={active === topic ? 'true' : undefined}
                >
                  {topic.title}
                </a>
              ))}
            </div>
          ))}
        </aside>

        <div className={styles.grammarArea}>
          <label className={styles.grammarTopicSelect}>
            Тема
            <select
              id="grammar-page-topic"
              value={active.id}
              onChange={(e) => navigate(`grammar/${e.target.value}`)}
            >
              {[...topicsByGroup].map(([group, topics]) => (
                <optgroup key={group} label={group}>
                  {topics.map((topic) => (
                    <option key={topic.id} value={topic.id}>
                      {topic.title}
                    </option>
                  ))}
                </optgroup>
              ))}
            </select>
          </label>

          <article className={`${panelStyles.panel} ${styles.grammarContent}`}>
            <div className={styles.grammarVisualHeading}>
              <span className={styles.grammarVisualLevel}>{active.level}</span>
              <h3>{active.title}</h3>
            </div>

            <p className={styles.grammarRule}>{active.rule}</p>

            {timeline && (
              <section className={styles.grammarVisualTimeline}>
                <h4>На линии времени</h4>
                <p>{timeline.description}</p>
                <div className={styles.grammarTimeline} aria-hidden="true">
                  <div className={styles.grammarTimelineTrack} />
                  {timeline.bars.map(([start, end], i) => (
                    <span
                      key={i}
                      className={styles.grammarTimelineRange}
                      style={{ left: `${start}%`, width: `${end - start}%` }}
                    />
                  ))}
                  {timeline.dots.map((point, i) => (
                    <span
                      key={i}
                      className={styles.grammarTimelinePoint}
                      style={{ left: `${point}%` }}
                    />
                  ))}
                  <span
                    className={styles.grammarTimelineNow}
                    style={{ left: `${timeline.reference}%` }}
                  />
                </div>
                <div className={styles.grammarTimelineLabels} aria-hidden="true">
                  <span>Прошлое</span>
                  <span>Сейчас</span>
                  <span>Будущее</span>
                </div>
              </section>
            )}

            {visual?.relationship && (
              <section className={styles.grammarVisualRelation}>
                <h4>Как связаны части</h4>
                {visual.description && <p>{visual.description}</p>}
                <div className={styles.grammarRelation}>
                  {visual.relationship.map((part, i) => (
                    <Fragment key={i}>
                      {i > 0 && (
                        <span aria-hidden="true" className={styles.grammarRelationArrow}>
                          →
                        </span>
                      )}
                      <span>{part}</span>
                    </Fragment>
                  ))}
                </div>
              </section>
            )}

            {visual?.formula && (
              <section className={styles.grammarVisualFormula} aria-label="Схема построения">
                <h4>Как построить</h4>
                <div className={styles.grammarFormula}>
                  {visual.formula.map((part, i) => (
                    <span key={i}>{part}</span>
                  ))}
                </div>
              </section>
            )}

            <section className={styles.grammarVisualExamples}>
              <h4>Примеры</h4>
              <ul className={styles.grammarExamples}>
                {allExamples.map(([english, russian, exampleGlosses], idx) => (
                  <li key={idx}>
                    <div className={styles.grammarExampleCopy}>
                      <span lang="en">
                        {Array.isArray(exampleGlosses) ? (
                          <AiGlossSentence text={english} glosses={exampleGlosses} />
                        ) : (
                          <HighlightedSentence text={english} target={visual?.example?.[idx]} />
                        )}
                      </span>
                      <span className={styles.grammarExampleTranslation}>{russian}</span>
                    </div>
                    <button
                      type="button"
                      className={`${buttonStyles.iconbtn} ${styles.grammarExampleAudio}`}
                      aria-label="Прослушать пример"
                      title="Прослушать пример"
                      onClick={() => speakText(english, state.speechRate, note, state.speechAccent)}
                    >
                      <Icon name="volume" />
                    </button>
                  </li>
                ))}
              </ul>
            </section>

            <div className={styles.grammarActions}>
              <button
                type="button"
                className={buttonStyles.primary}
                onClick={handlePracticeTopic}
              >
                Упражнения по теме
              </button>
              {aiEnabled && (
                <>
                  <button
                    type="button"
                    className={buttonStyles.quietbtn}
                    title="Сгенерировать 2 дополнительных примера с помощью ИИ"
                    disabled={isTopicPending}
                    aria-busy={isTopicPending || undefined}
                    onClick={() => void generate('examples', false, active.id)}
                  >
                    <Icon name="spark" />
                    <span>{isTopicPending ? 'Генерация…' : 'Ещё примеры'}</span>
                  </button>
                  {isTopicPending && (
                    <button
                      type="button"
                      className={buttonStyles.textbtn}
                      onClick={() => cancelGrammarExamples(active.id)}
                    >
                      Отменить
                    </button>
                  )}
                </>
              )}
            </div>
          </article>
        </div>
      </div>
    </>
  );
}
