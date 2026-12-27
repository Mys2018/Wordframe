import { useCallback, useEffect, useState, type FormEvent } from 'react';
import { useAi, useAppState, useContent } from '@/entities/session';
import { useNotice } from '@/shared/model';
import { getRankProgress } from '@/entities/gamification';
import { currentGap } from '@/entities/grammar';
import { allLevels, allParts, contextIndex, currentContext, isTranslationMode } from '@/entities/word';
import { workoutKey } from '@/entities/user';
import { CardReportModal, type CardReportTarget } from '@/features/card-report';
import { FlashCard } from '@/features/exercise-flash';
import { GapCard } from '@/features/exercise-gap';
import { ListeningCard } from '@/features/exercise-listen';
import { ScrambleCard } from '@/features/exercise-scramble';
import { SpeakingCard } from '@/features/exercise-speak';
import { TranslationCard } from '@/features/exercise-translation';
import { PlacementTestModal } from '@/features/placement-test';
import { DailyReviewBanner } from '@/widgets/daily-review-banner';
import { GenerationStatus } from '@/widgets/generation-status';
import { AiThemePresets, TrainingSetup } from '@/widgets/training-setup';
import { day, shuffle, speakText, type ReviewGrade } from '@/shared/lib';
import { Icon, buttonStyles, panelStyles } from '@/shared/ui';
import styles from './PracticePage.module.css';

export function PracticePage() {
  const { topicsById, gapBank } = useContent();
  const { aiEnabled, aiPending, pendingWorkout, generate } = useAi();
  const { note } = useNotice();
  const {
    state,
    bank,
    dailySession,
    practiceMode,
    practiceFormat,
    activeSession,
    updateState,
    buildSession,
    newWorkout,
    answerCard,
    rateFlashCard,
    saveWord,
    setHintOpen,
    setGapRuleOpen,
    setFiltersOpen,
  } = useAppState();

  const [reportTarget, setReportTarget] = useState<CardReportTarget | null>(null);
  const [placementOpen, setPlacementOpen] = useState(false);

  const s = activeSession;
  const gap = practiceMode === 'gap';
  const generated = state.activeAiDeck && !state.review && !dailySession;
  const endsWorkout = s.pos + 1 === s.ids.length && (!state.infinite || Boolean(state.review) || Boolean(dailySession));

  const currentItem = gap ? currentGap(s, topicsById, gapBank) : bank.get(s.ids[s.pos]);

  const handleNext = useCallback(() => {
    if (practiceMode !== 'flash' && s.answers[s.ids[s.pos]] === undefined) return;
    if (practiceMode === 'listen' && typeof window !== 'undefined') {
      window.speechSynthesis?.cancel();
    }
    const nextPos = s.pos + 1;
    setHintOpen(false);
    setGapRuleOpen(false);
    setFiltersOpen(false);

    if (nextPos >= s.ids.length && state.infinite && !state.review && !dailySession) {
      if (state.activeAiDeck) {
        updateState((prev) => {
          const wKey = workoutKey(prev);
          const cur = prev.sessions[wKey] ?? s;
          return { ...prev, sessions: { ...prev.sessions, [wKey]: { ...cur, pos: nextPos, flashFlipped: false } } };
        });
        void generate(state.mode === 'gap' ? 'gap' : 'deck');
        return;
      }
      updateState((prev) => ({
        ...prev,
        sessions: { ...prev.sessions, [workoutKey(prev)]: newWorkout(prev) },
      }));
      return;
    }

    updateState((prev) => {
      if (dailySession && prev.dailyReview) {
        return { ...prev, dailyReview: { ...prev.dailyReview, pos: nextPos, flashFlipped: false } };
      }
      if (prev.review) {
        return { ...prev, review: { ...prev.review, pos: nextPos, flashFlipped: false } };
      }
      const wKey = workoutKey(prev);
      const cur = prev.sessions[wKey] ?? s;
      return { ...prev, sessions: { ...prev.sessions, [wKey]: { ...cur, pos: nextPos, flashFlipped: false } } };
    });
  }, [
    dailySession,
    generate,
    newWorkout,
    practiceMode,
    s,
    setFiltersOpen,
    setGapRuleOpen,
    setHintOpen,
    state.activeAiDeck,
    state.infinite,
    state.mode,
    state.review,
    updateState,
  ]);

  const handleFlip = useCallback(() => {
    updateState((prev) => {
      if (dailySession && prev.dailyReview) {
        return {
          ...prev,
          dailyReview: { ...prev.dailyReview, flashFlipped: !prev.dailyReview.flashFlipped },
        };
      }
      const wKey = workoutKey(prev);
      const cur = prev.review ?? prev.sessions[wKey] ?? s;
      const updated = { ...cur, flashFlipped: !cur.flashFlipped };
      return prev.review
        ? { ...prev, review: updated }
        : { ...prev, sessions: { ...prev.sessions, [wKey]: updated } };
    });
  }, [dailySession, s, updateState]);

  const handleFlashRate = useCallback(
    (grade: ReviewGrade) => {
      const id = s.ids[s.pos];
      if (!id) return;
      const nextPos = s.pos + 1;
      rateFlashCard(grade);
      if (nextPos >= s.ids.length && state.infinite && !state.review && !dailySession && state.activeAiDeck) {
        void generate('deck');
      }
    },
    [dailySession, generate, rateFlashCard, s.ids, s.pos, state.activeAiDeck, state.infinite, state.review]
  );

  // Global keyboard shortcuts for practice
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.ctrlKey || e.metaKey || e.repeat) return;
      const target = e.target as HTMLElement | null;
      if (reportTarget || placementOpen) return;

      const id = s.ids[s.pos];
      if (!id) return;

      // Alt+H works even when focus is inside an input field
      if (e.altKey && e.code === 'KeyH') {
        if (practiceMode === 'gap') {
          e.preventDefault();
          setGapRuleOpen((o) => !o);
        } else if (
          isTranslationMode(practiceMode) &&
          practiceMode !== 'ru-en' &&
          s.answers[id] === undefined
        ) {
          const w = bank.get(id);
          if (w && contextIndex(w, s) !== 'ai' && w.hint) {
            e.preventDefault();
            setHintOpen((h) => !h);
          }
        }
        return;
      }

      if (e.altKey) return;
      if (target?.matches('input,textarea,select')) return;

      if (isTranslationMode(practiceMode) && practiceFormat === 'choice' && /^[1-4]$/.test(e.key)) {
        const layout = s.layouts?.[id];
        if (layout && s.answers[id] === undefined) {
          e.preventDefault();
          answerCard(layout[Number(e.key) - 1]);
        }
      } else if (practiceMode === 'flash' && s.flashFlipped && /^[1-4]$/.test(e.key)) {
        e.preventDefault();
        handleFlashRate(Number(e.key) as ReviewGrade);
      } else if (e.code === 'Space' && !target?.closest('button,a')) {
        if (practiceMode === 'flash') {
          e.preventDefault();
          handleFlip();
        } else if (
          practiceMode === 'listen' ||
          (isTranslationMode(practiceMode) && (practiceMode === 'en-ru' || s.answers[id] !== undefined))
        ) {
          e.preventDefault();
          const w = bank.get(id);
          if (w) speakText(currentContext(w, s).sentence, state.speechRate, note);
        }
      } else if (e.code === 'KeyH') {
        if (practiceMode === 'gap') {
          e.preventDefault();
          setGapRuleOpen((o) => !o);
        } else if (
          isTranslationMode(practiceMode) &&
          practiceMode !== 'ru-en' &&
          s.answers[id] === undefined
        ) {
          const w = bank.get(id);
          if (w && contextIndex(w, s) !== 'ai' && w.hint) {
            e.preventDefault();
            setHintOpen((h) => !h);
          }
        }
      } else if (e.code === 'KeyS' && practiceMode !== 'gap') {
        e.preventDefault();
        saveWord(id);
      } else if (e.code === 'KeyR' && (practiceMode !== 'gap' || s.answers[id] !== undefined)) {
        e.preventDefault();
        if (practiceMode === 'gap') {
          const ex = currentGap(s, topicsById, gapBank);
          if (ex) speakText(ex.sentence.replace('___', ex.answers[0]), state.speechRate, note);
        } else {
          const w = bank.get(id);
          if (w) {
            const text = practiceMode === 'flash' ? w.word : currentContext(w, s).sentence;
            speakText(text, state.speechRate, note);
          }
        }
      } else if (e.key === 'Enter' && !target?.closest('button,a')) {
        if (practiceMode === 'flash' && !s.flashFlipped) {
          e.preventDefault();
          handleFlip();
        } else if (s.answers[id] !== undefined) {
          e.preventDefault();
          handleNext();
        }
      }
    };
    document.addEventListener('keydown', onKeyDown);
    return () => document.removeEventListener('keydown', onKeyDown);
  }, [
    answerCard,
    bank,
    gapBank,
    handleFlashRate,
    handleFlip,
    handleNext,
    note,
    placementOpen,
    practiceFormat,
    practiceMode,
    reportTarget,
    s,
    saveWord,
    setGapRuleOpen,
    setHintOpen,
    state.speechRate,
    topicsById,
  ]);

  const shortcutsHint = () => {
    if (practiceMode === 'gap') return 'Клавиши: Enter проверить и дальше · H / Alt+H правило · R озвучка после ответа';
    if (practiceMode === 'flash') return 'Клавиши: Space переворот · 1–4 оценка (Снова/Трудно/Хорошо/Легко) · R озвучка · S в словарь';
    if (practiceMode === 'listen') return 'Клавиши: Space / R озвучка · Enter проверить и дальше · S в словарь';
    if (practiceMode === 'speak') return 'Клавиши: R озвучка образца · S в словарь · Enter дальше';
    if (practiceMode === 'scramble') return 'Клавиши: Backspace убрать слово · Enter проверить и дальше · S в словарь';
    if (practiceFormat === 'typed') return 'Клавиши: Enter проверить и дальше · Alt+H подсказка · R озвучка · S в словарь';
    return 'Клавиши: 1–4 выбор · Enter дальше · Space / R озвучка · H подсказка · S в словарь';
  };

  const todayCount = state.days[day()] || 0;
  const goal = state.dailyGoal || 10;
  const rank = getRankProgress(state.xp);

  // Daily Review / Guided Daily Mix View (#practice/review)
  if (dailySession) {
    const dailyId = s.ids[s.pos];
    const dailyGapItem = practiceMode === 'gap' ? currentGap(s, topicsById, gapBank) : undefined;
    const w = practiceMode !== 'gap' && dailyId ? bank.get(dailyId) : undefined;
    const good = s.ids.filter((id) => s.answers[id] === 0).length;
    return (
      <>
        <div className={panelStyles.rowhead}>
          <h2 id="daily-workout-title" tabIndex={-1}>
            {dailySession.isMix ? 'Микс дня' : 'Повторение на сегодня'}
          </h2>
          <a className={`${buttonStyles.quietbtn} ${styles.reviewBack}`} href="#practice">
            К тренировке
          </a>
        </div>
        <div className={styles.grid}>
          {dailyGapItem ? (
            <GapCard
              key={`${dailyGapItem.id}-${s.pos}`}
              session={s}
              exercise={dailyGapItem}
              onNext={handleNext}
              onReport={setReportTarget}
              endsWorkout={endsWorkout}
            />
          ) : w && practiceMode === 'listen' ? (
            <ListeningCard
              key={`${w.id}-${s.pos}`}
              session={s}
              card={w}
              onNext={handleNext}
              onReport={setReportTarget}
              endsWorkout={endsWorkout}
            />
          ) : w ? (
            <TranslationCard
              key={`${w.id}-${s.pos}`}
              session={s}
              card={w}
              onNext={handleNext}
              onReport={setReportTarget}
              endsWorkout={endsWorkout}
            />
          ) : (
            <section className={`${panelStyles.panel} ${panelStyles.finish}`}>
              <span className={panelStyles.tile}>
                <Icon name="check" />
              </span>
              <h3>Подборка пройдена</h3>
              <p>
                Верных ответов — {good} из {s.ids.length}.
              </p>
              <div className={panelStyles.finishActions}>
                {good < s.ids.length && (
                  <button
                    type="button"
                    className={buttonStyles.quietbtn}
                    onClick={() => {
                      const wrongIds = s.ids.filter((id) => s.answers[id] !== 0);
                      const rev = buildSession(shuffle(wrongIds));
                      if (s.aiGaps) rev.aiGaps = s.aiGaps;
                      if (s.aiContexts) rev.aiContexts = s.aiContexts;
                      updateState((prev) => ({ ...prev, dailyReview: null, review: rev }));
                      window.location.hash = 'practice';
                    }}
                  >
                    <Icon name="repeat" /> Повторить ошибки
                  </button>
                )}
                <a className={buttonStyles.primary} href="#practice">
                  К тренировке
                </a>
              </div>
            </section>
          )}
        </div>
        <CardReportModal target={reportTarget} onClose={() => setReportTarget(null)} />
      </>
    );
  }

  const isGeneratingWorkout = Boolean(pendingWorkout?.matches());

  let cardNode: React.ReactNode;
  if (isGeneratingWorkout) {
    cardNode = null;
  } else if (currentItem) {
    if (gap) {
      cardNode = (
        <GapCard
          key={`${currentItem.id}-${s.pos}`}
          session={s}
          exercise={currentItem as NonNullable<ReturnType<typeof currentGap>>}
          onNext={handleNext}
          onReport={setReportTarget}
          endsWorkout={endsWorkout}
        />
      );
    } else if (practiceMode === 'flash') {
      cardNode = (
        <FlashCard
          key={`${currentItem.id}-${s.pos}`}
          session={s}
          card={currentItem as NonNullable<ReturnType<typeof bank.get>>}
          onFlip={handleFlip}
          onRate={handleFlashRate}
          onReport={setReportTarget}
        />
      );
    } else if (practiceMode === 'speak') {
      cardNode = (
        <SpeakingCard
          key={`${currentItem.id}-${s.pos}`}
          session={s}
          card={currentItem as NonNullable<ReturnType<typeof bank.get>>}
          onNext={handleNext}
          onReport={setReportTarget}
          endsWorkout={endsWorkout}
        />
      );
    } else if (practiceMode === 'scramble') {
      cardNode = (
        <ScrambleCard
          key={`${currentItem.id}-${s.pos}`}
          session={s}
          card={currentItem as NonNullable<ReturnType<typeof bank.get>>}
          onNext={handleNext}
          onReport={setReportTarget}
          endsWorkout={endsWorkout}
        />
      );
    } else if (practiceMode === 'listen') {
      cardNode = (
        <ListeningCard
          key={`${currentItem.id}-${s.pos}`}
          session={s}
          card={currentItem as NonNullable<ReturnType<typeof bank.get>>}
          onNext={handleNext}
          onReport={setReportTarget}
          endsWorkout={endsWorkout}
        />
      );
    } else {
      cardNode = (
        <TranslationCard
          key={`${currentItem.id}-${s.pos}`}
          session={s}
          card={currentItem as NonNullable<ReturnType<typeof bank.get>>}
          onNext={handleNext}
          onReport={setReportTarget}
          endsWorkout={endsWorkout}
        />
      );
    }
  } else if (!s.ids.length) {
    if (generated) {
      const handleEmptySubmit = (e: FormEvent) => {
        e.preventDefault();
        void generate(gap ? 'gap' : 'deck');
      };
      cardNode = (
        <section className={`${panelStyles.panel} ${panelStyles.finish}`}>
          <h3>Создай новую подборку</h3>
          <p>
            {gap
              ? 'Выбери тему грамматики и количество, затем создай подборку. При желании задай тему предложений.'
              : 'Выбери уровень и часть речи, затем создай новые карточки. При желании задай тему предложений.'}
          </p>
          <form className={styles.aiThemeEmptyForm} onSubmit={handleEmptySubmit}>
            <div className={styles.aiThemeInputWrap}>
              <input
                id="ai-theme-empty"
                type="text"
                maxLength={200}
                autoComplete="off"
                placeholder="Тема предложений, например: аэропорт или кафе"
                aria-label="Тема предложений"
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
            <AiThemePresets
              value={state.aiTheme}
              onSelect={(next) => updateState((prev) => ({ ...prev, aiTheme: next }))}
            />
          </form>
          <div className={panelStyles.finishActions}>
            {aiEnabled && (
              <button
                type="button"
                className={buttonStyles.primary}
                disabled={aiPending}
                aria-busy={aiPending}
                onClick={() => void generate(gap ? 'gap' : 'deck')}
              >
                {aiPending ? 'Генерация…' : gap ? 'Создать пропуски' : 'Создать подборку'}
              </button>
            )}
          </div>
        </section>
      );
    } else {
      cardNode = (
        <section className={`${panelStyles.panel} ${panelStyles.finish}`}>
          <h3>В этой подборке пока нет карточек</h3>
          <div className={panelStyles.finishActions}>
            <button
              type="button"
              className={buttonStyles.primary}
              onClick={() => updateState((prev) => ({ ...prev, level: allLevels, review: null }))}
            >
              Все уровни
            </button>
            <button
              type="button"
              className={buttonStyles.quietbtn}
              onClick={() => updateState((prev) => ({ ...prev, part: allParts, review: null }))}
            >
              Все части речи
            </button>
          </div>
        </section>
      );
    }
  } else {
    const good = s.ids.filter((id) => s.answers[id] === 0).length;
    const wrongIds = s.ids.filter((id) => s.answers[id] !== 0);
    cardNode = (
      <section className={`${panelStyles.panel} ${panelStyles.finish}`}>
        <span className={panelStyles.tile}>
          <Icon name="check" />
        </span>
        <h3>Подборка пройдена</h3>
        <p>
          {practiceMode === 'flash' ? 'Запомнил' : 'Верных ответов'} — {good} из {s.ids.length}.
        </p>
        <p className={panelStyles.meta}>
          Уровень {rank.level} · {rank.title} ({rank.currentXp} XP)
          {state.combo >= 2 ? ` · Текущая серия ×${state.combo}` : ''}
        </p>
        <div className={panelStyles.finishActions}>
          {good < s.ids.length && (
            <button
              type="button"
              className={buttonStyles.quietbtn}
              onClick={() => {
                const rev = buildSession(shuffle(wrongIds));
                if (s.aiGaps) rev.aiGaps = s.aiGaps;
                if (s.aiContexts) rev.aiContexts = s.aiContexts;
                setHintOpen(false);
                updateState((prev) => ({ ...prev, review: rev }));
              }}
            >
              <Icon name="repeat" /> Повторить ошибки
            </button>
          )}
          {generated ? (
            aiEnabled && (
              <button
                type="button"
                className={buttonStyles.primary}
                disabled={aiPending}
                aria-busy={aiPending}
                onClick={() => void generate(gap ? 'gap' : 'deck')}
              >
                {aiPending ? 'Генерация…' : gap ? 'Новые пропуски' : 'Новая подборка'}
              </button>
            )
          ) : (
            <button
              type="button"
              className={buttonStyles.primary}
              onClick={() => {
                setHintOpen(false);
                setGapRuleOpen(false);
                updateState((prev) => ({
                  ...prev,
                  review: null,
                  sessions: { ...prev.sessions, [workoutKey(prev)]: newWorkout(prev) },
                }));
              }}
            >
              Новая подборка
            </button>
          )}
        </div>
      </section>
    );
  }

  const title = state.review ? 'Повторение' : generated ? 'Подборка от ИИ' : 'Тренировка';

  return (
    <>
      <div className={panelStyles.rowhead}>
        <h2>{title}</h2>
        <div className={panelStyles.rowheadActions}>
          {state.review && (
            <button
              type="button"
              className={`${buttonStyles.quietbtn} ${styles.reviewBack}`}
              onClick={() => {
                setHintOpen(false);
                setGapRuleOpen(false);
                updateState((prev) => ({ ...prev, review: null }));
              }}
            >
              К тренировке
            </button>
          )}
          {state.combo >= 2 && (
            <span className={styles.comboPill} title="Серия верных ответов подряд">
              <Icon name="flame" /> ×{state.combo}
            </span>
          )}
          <a
            href="#stats"
            className={styles.rankPill}
            title={`${rank.title} · до следующего уровня ${rank.xpToNext} XP`}
          >
            <Icon name="trophy" />
            <span>Ур. {rank.level}</span>
            <b>{rank.currentXp} XP</b>
          </a>
          <div className={styles.dailyGoal} aria-label={`Ответов сегодня: ${todayCount} из ${goal}`}>
            <span>Сегодня</span>
            <strong>
              {todayCount} / {goal}
            </strong>
            <div className={`${panelStyles.meter} ${styles.dailyGoalMeter}`}>
              <b style={{ width: `${Math.min(100, (100 * todayCount) / goal)}%` }} />
            </div>
          </div>
        </div>
      </div>

      <DailyReviewBanner />
      {!state.placementDone && Object.keys(state.records).length < 5 && (
        <section
          className={`${panelStyles.panel} ${panelStyles.tint}`}
          style={{
            display: 'flex',
            flexWrap: 'wrap',
            alignItems: 'center',
            justifyContent: 'space-between',
            gap: '10px 14px',
            padding: '12px 16px',
            marginBottom: '14px',
          }}
        >
          <div>
            <strong style={{ fontSize: '15px' }}>Не знаешь, с какого уровня начать?</strong>
            <p className={panelStyles.desc}>Короткий тест на 10 вопросов подберёт твой уровень A1–C1.</p>
          </div>
          <div style={{ display: 'flex', gap: '8px', flexWrap: 'wrap' }}>
            <button
              type="button"
              className={buttonStyles.primary}
              onClick={() => setPlacementOpen(true)}
            >
              <Icon name="compass" /> Пройти тест уровня
            </button>
            <button
              type="button"
              className={buttonStyles.textbtn}
              onClick={() => updateState((prev) => ({ ...prev, placementDone: true }))}
            >
              Позже
            </button>
          </div>
        </section>
      )}
      <TrainingSetup gap={gap} />

      <div className={styles.grid}>
        <GenerationStatus />
        {cardNode}
        {!isGeneratingWorkout && currentItem && <p className={panelStyles.shortcutsBar}>{shortcutsHint()}</p>}
      </div>

      <CardReportModal target={reportTarget} onClose={() => setReportTarget(null)} />
      <PlacementTestModal open={placementOpen} onClose={() => setPlacementOpen(false)} />
    </>
  );
}
