import { Fragment, useEffect, useState } from 'react';
import { useAi, useAppState, useContent } from '@/entities/session';
import { GRAMMAR_CONTRASTS } from '@/entities/grammar';
import { useGloss, useNotice } from '@/shared/model';
import { shuffle, speakText } from '@/shared/lib';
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
  const { state, route, navigate, buildSession, newWorkout, updateState } = useAppState();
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

  const [viewMode, setViewMode] = useState<'topics' | 'contrasts'>(
    route[1] === 'contrasts' ? 'contrasts' : 'topics'
  );
  const [contrastId, setContrastId] = useState<string>(GRAMMAR_CONTRASTS[0].id);

  const active = topicsById.get(route[1]) ?? grammarTopics[0];
  const activeContrast =
    GRAMMAR_CONTRASTS.find((c) => c.id === contrastId) ?? GRAMMAR_CONTRASTS[0];

  useEffect(() => {
    window.scrollTo(0, 0);
  }, [active?.id, viewMode, contrastId]);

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

  const handlePracticeContrast = (topicIds: [string, string]) => {
    const leftEx = topicsById.get(topicIds[0])?.exercises.map((e) => e.id) ?? [];
    const rightEx = topicsById.get(topicIds[1])?.exercises.map((e) => e.id) ?? [];
    const mixedIds = shuffle([
      ...shuffle(leftEx).slice(0, 5),
      ...shuffle(rightEx).slice(0, 5),
    ]);
    if (!mixedIds.length) return;
    updateState((prev) => ({
      ...prev,
      mode: 'gap',
      activeAiDeck: false,
      review: buildSession(mixedIds, 'gap', prev),
    }));
    navigate('practice');
  };

  return (
    <>
      <div className={panelStyles.rowhead}>
        <h2>Грамматика</h2>
        <div className={styles.modeSwitch} role="tablist" aria-label="Режим грамматики">
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'topics'}
            onClick={() => setViewMode('topics')}
          >
            Справочник ({grammarTopics.length})
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === 'contrasts'}
            onClick={() => setViewMode('contrasts')}
          >
            <Icon name="compare" /> Сравнение пар ({GRAMMAR_CONTRASTS.length})
          </button>
        </div>
      </div>

      {viewMode === 'contrasts' ? (
        <div className={styles.grammarLayout}>
          <aside className={`${panelStyles.panel} ${styles.grammarIndex}`} aria-label="Контрастные пары">
            <div className={styles.grammarGroup}>
              <h3>Частые пары</h3>
              {GRAMMAR_CONTRASTS.map((pair) => (
                <button
                  key={pair.id}
                  type="button"
                  className={styles.grammarTopic}
                  aria-current={activeContrast.id === pair.id ? 'true' : undefined}
                  onClick={() => setContrastId(pair.id)}
                >
                  {pair.title}
                </button>
              ))}
            </div>
          </aside>

          <div className={styles.grammarArea}>
            <label className={styles.grammarTopicSelect}>
              Пара тем
              <select value={contrastId} onChange={(e) => setContrastId(e.target.value)}>
                {GRAMMAR_CONTRASTS.map((pair) => (
                  <option key={pair.id} value={pair.id}>
                    {pair.title}
                  </option>
                ))}
              </select>
            </label>

            <article className={`${panelStyles.panel} ${styles.grammarContent}`}>
              <div className={styles.grammarVisualHeading}>
                <span className={styles.grammarVisualLevel}>{activeContrast.level}</span>
                <h3>{activeContrast.title}</h3>
              </div>
              <p className={styles.grammarRule}>{activeContrast.summary}</p>

              <div className={styles.trapBox}>
                <strong>Типичная русская ошибка:</strong> {activeContrast.ruTrap}
              </div>

              <div className={styles.timelinesPair}>
                {activeContrast.topicIds.map((tid) => {
                  const t = topicsById.get(tid);
                  const vis = grammarVisuals[tid];
                  if (!t) return null;
                  return (
                    <div key={tid} className={styles.miniTimelineCard}>
                      <h4>{t.title}</h4>
                      {vis?.timeline && (
                        <>
                          <div className={styles.grammarTimeline} aria-hidden="true">
                            <div className={styles.grammarTimelineTrack} />
                            {vis.timeline.bars.map(([start, end], i) => (
                              <span
                                key={i}
                                className={styles.grammarTimelineRange}
                                style={{ left: `${start}%`, width: `${end - start}%` }}
                              />
                            ))}
                            {vis.timeline.dots.map((pt, i) => (
                              <span
                                key={i}
                                className={styles.grammarTimelinePoint}
                                style={{ left: `${pt}%` }}
                              />
                            ))}
                            <span
                              className={styles.grammarTimelineNow}
                              style={{ left: `${vis.timeline.reference}%` }}
                            />
                          </div>
                          <div className={styles.grammarTimelineLabels} aria-hidden="true">
                            <span>Прошлое</span>
                            <span style={{ left: `${vis.timeline.reference}%` }}>Сейчас</span>
                            <span>Будущее</span>
                          </div>
                        </>
                      )}
                      <p className={panelStyles.desc}>{vis?.timeline?.description ?? t.rule}</p>
                    </div>
                  );
                })}
              </div>

              <div className={styles.contrastTableWrap}>
                <table className={styles.contrastTable}>
                  <thead>
                    <tr>
                      <th>Критерий</th>
                      <th>{topicsById.get(activeContrast.topicIds[0])?.title ?? activeContrast.topicIds[0]}</th>
                      <th>{topicsById.get(activeContrast.topicIds[1])?.title ?? activeContrast.topicIds[1]}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {activeContrast.rows.map((row) => (
                      <tr key={row.label}>
                        <td><b>{row.label}</b></td>
                        <td>{row.left}</td>
                        <td>{row.right}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              <section className={styles.grammarVisualExamples}>
                <h4>Сравнение в контексте</h4>
                <div className={styles.pairExamples}>
                  {activeContrast.pairs.map((p, idx) => (
                    <div key={idx} className={styles.pairRow}>
                      <div className={styles.pairSide}>
                        <div>
                          <span lang="en" style={{ fontWeight: 600 }}>{p.leftEn}</span>
                          <p className={styles.grammarExampleTranslation}>{p.leftRu}</p>
                        </div>
                        <button
                          type="button"
                          className={buttonStyles.iconbtn}
                          aria-label="Прослушать пример"
                          onClick={() => speakText(p.leftEn, state.speechRate, note, state.speechAccent)}
                        >
                          <Icon name="volume" />
                        </button>
                      </div>
                      <div className={styles.pairSide}>
                        <div>
                          <span lang="en" style={{ fontWeight: 600 }}>{p.rightEn}</span>
                          <p className={styles.grammarExampleTranslation}>{p.rightRu}</p>
                        </div>
                        <button
                          type="button"
                          className={buttonStyles.iconbtn}
                          aria-label="Прослушать пример"
                          onClick={() => speakText(p.rightEn, state.speechRate, note, state.speechAccent)}
                        >
                          <Icon name="volume" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              <div className={styles.grammarActions}>
                <button
                  type="button"
                  className={buttonStyles.primary}
                  onClick={() => handlePracticeContrast(activeContrast.topicIds)}
                >
                  Тренировать на различие (10)
                </button>
              </div>
            </article>
          </div>
        </div>
      ) : (
        <>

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
                  <span style={{ left: `${timeline.reference}%` }}>Сейчас</span>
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
      )}
    </>
  );
}
