import { Fragment, useMemo, useState, type FormEvent } from 'react';
import { useAi, useAppState, useContent } from '@/entities/session';
import { gameCollection, weakWordIds, wordsDue } from '@/entities/word';
import { api } from '@/shared/api/client';
import { getWordIpa, shuffle, speakText } from '@/shared/lib';
import { useNotice } from '@/shared/model';
import type { ReadingStoryResult, WordCard } from '@/shared/types';
import { buttonStyles, Icon, panelStyles } from '@/shared/ui';
import styles from './ReadingStudio.module.css';

const SAMPLE_PASSAGES: readonly { label: string; level: string; text: string }[] = [
  {
    label: 'Образец B1: Кофейня',
    level: 'B1',
    text: 'Every morning Maya arrives at the small coffee shop before the rush begins. She prefers a quiet window seat where she can check her messages and plan her schedule. Yesterday she decided to try something different and asked the barista for a recommendation. It turned out to be the best drink she had tasted all month.',
  },
  {
    label: 'Образец B2: Удалённая работа',
    level: 'B2',
    text: 'Flexible schedules offer an obvious benefit, yet teams often struggle to maintain clear communication across time zones. Without deliberate habits, minor misunderstandings gradually erode trust and delay crucial decisions. Pragmatic managers focus on explicit goals rather than constant meetings, giving colleagues room to do deep work.',
  },
];

function extractSentenceForWord(text: string, index: number): string {
  const before = text.slice(0, index);
  const after = text.slice(index);
  const start = Math.max(0, before.lastIndexOf('.') + 1, before.lastIndexOf('!') + 1, before.lastIndexOf('?') + 1);
  const endCandidates = [after.indexOf('.'), after.indexOf('!'), after.indexOf('?')].filter((n) => n >= 0);
  const end = endCandidates.length ? index + Math.min(...endCandidates) + 1 : text.length;
  return text.slice(start, end).trim();
}

export function ReadingStudio() {
  const { words, levels } = useContent();
  const { state, bank, addCustomCard, awardReadingXp } = useAppState();
  const { aiEnabled, customAi, refreshQuota } = useAi();
  const { note } = useNotice();

  const [tab, setTab] = useState<'story' | 'paste'>(aiEnabled ? 'story' : 'paste');
  const [storyLevel, setStoryLevel] = useState(levels.includes(state.level) ? state.level : 'B1');
  const [storyStyle, setStoryStyle] = useState<'story' | 'dialogue' | 'article'>('story');
  const [storyTheme, setStoryTheme] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [story, setStory] = useState<ReadingStoryResult | null>(null);
  const [showRu, setShowRu] = useState<Record<number, boolean>>({});
  const [quizLayouts, setQuizLayouts] = useState<number[][]>([]);
  const [quizAnswers, setQuizAnswers] = useState<Record<number, number>>({});
  const [quizRewarded, setQuizRewarded] = useState(false);

  // Offline own-text reader state
  const [customText, setCustomText] = useState(SAMPLE_PASSAGES[0].text);
  const [selectedWord, setSelectedWord] = useState<{ word: string; sentence: string; meaning: string } | null>(null);
  const [saveMeaning, setSaveMeaning] = useState('');

  const wordLookup = useMemo(() => {
    const map = new Map<string, string>();
    for (const c of [...state.customCards, ...words]) {
      const k = c.word.trim().toLowerCase();
      if (!map.has(k)) map.set(k, c.right);
    }
    return map;
  }, [state.customCards, words]);

  const targetWords = useMemo(() => {
    const weak = weakWordIds(state.records, bank);
    const due = wordsDue(state.records, state.saved, bank);
    const chosen = [...new Set([...weak, ...due, ...state.saved])]
      .map((id) => bank.get(id)?.word)
      .filter((w): w is string => Boolean(w && /^[a-z]+(?:[' -][a-z]+)*$/i.test(w)));
    if (chosen.length >= 6) return chosen.slice(0, 8);
    const fallback = words
      .filter((w) => w.level === storyLevel && w.collection !== gameCollection && !w.phrasal)
      .slice(0, 20)
      .map((w) => w.word);
    return [...new Set([...chosen, ...fallback])].slice(0, 8);
  }, [bank, state.records, state.saved, storyLevel, words]);

  const handleGenerateStory = async (e: FormEvent) => {
    e.preventDefault();
    if (!aiEnabled) {
      setError('Для генерации истории нужен ключ ИИ в Настройках.');
      return;
    }
    if (/[<>]/.test(storyTheme)) {
      setError('Убери символы < и > из темы.');
      return;
    }
    setBusy(true);
    setError('');
    setQuizAnswers({});
    setQuizRewarded(false);
    setShowRu({});
    try {
      const res = await api.generateReadingStory(
        {
          level: storyLevel,
          words: targetWords,
          style: storyStyle,
          ...(storyTheme.trim() ? { theme: storyTheme.trim() } : {}),
        },
        customAi
      );
      setStory(res);
      setQuizLayouts(res.questions.map(() => shuffle([0, 1, 2, 3])));
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Не удалось создать историю.');
    } finally {
      setBusy(false);
      void refreshQuota();
    }
  };

  const handleQuizAnswer = (qIdx: number, optIdx: number) => {
    if (quizAnswers[qIdx] !== undefined || !story) return;
    const next = { ...quizAnswers, [qIdx]: optIdx };
    setQuizAnswers(next);
    if (!quizRewarded && Object.keys(next).length === story.questions.length) {
      setQuizRewarded(true);
      const correctCount = story.questions.filter((_, i) => next[i] === 0).length;
      awardReadingXp(10 + correctCount * 5);
    }
  };

  const handleInspectWord = (word: string, text: string, idx: number, extraGlosses?: Record<string, string>) => {
    const clean = word.trim();
    const key = clean.toLowerCase();
    const meaning = extraGlosses?.[key] ?? wordLookup.get(key) ?? '';
    const sentence = extractSentenceForWord(text.replace(/[\[\]]/g, ''), idx);
    setSelectedWord({ word: clean, sentence, meaning });
    setSaveMeaning(meaning);
  };

  const handleSaveInspected = (e: FormEvent) => {
    e.preventDefault();
    if (!selectedWord || !saveMeaning.trim()) {
      note('Укажи перевод слова.');
      return;
    }
    const re = new RegExp(`\\b(${selectedWord.word.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})\\b`, 'i');
    const bracketed = re.test(selectedWord.sentence)
      ? selectedWord.sentence.replace(re, '[$1]')
      : `${selectedWord.sentence} [${selectedWord.word}]`;
    const card: WordCard = {
      id: `custom-word-${crypto.randomUUID()}`,
      level: storyLevel,
      part: 'noun',
      word: selectedWord.word.toLowerCase(),
      right: saveMeaning.trim(),
      sentence: bracketed,
      translation: saveMeaning.trim(),
      options: [saveMeaning.trim(), 'временный вариант', 'другой контекст', 'похожее понятие'],
      tags: ['чтение'],
    };
    addCustomCard(card);
    setSelectedWord(null);
  };

  const renderInteractiveText = (text: string, extraGlosses?: Record<string, string>) => {
    const nodes: React.ReactNode[] = [];
    let last = 0;
    for (const match of text.matchAll(/\[([^\]]+)\]|([A-Za-z]+(?:'[A-Za-z]+)?)/g)) {
      const idx = match.index ?? 0;
      if (idx > last) nodes.push(<Fragment key={`t-${last}`}>{text.slice(last, idx)}</Fragment>);
      if (match[1] !== undefined) {
        const inner = match[1];
        nodes.push(
          <mark key={`m-${idx}`}>
            <button
              type="button"
              className={styles.readerToken}
              onClick={() => handleInspectWord(inner, text, idx, extraGlosses)}
            >
              {inner}
            </button>
          </mark>
        );
      } else if (match[2]) {
        const w = match[2];
        const isActive = selectedWord?.word.toLowerCase() === w.toLowerCase();
        nodes.push(
          <button
            key={`w-${idx}`}
            type="button"
            className={`${styles.readerToken} ${isActive ? styles.readerTokenActive : ''}`}
            onClick={() => handleInspectWord(w, text, idx, extraGlosses)}
          >
            {w}
          </button>
        );
      }
      last = idx + match[0].length;
    }
    if (last < text.length) nodes.push(<Fragment key="end">{text.slice(last)}</Fragment>);
    return nodes;
  };

  return (
    <>
      <div className={panelStyles.rowhead}>
        <h2>Чтение в контексте</h2>
        <div className={styles.tabs} role="tablist" aria-label="Режимы чтения">
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'story'}
            onClick={() => setTab('story')}
          >
            История из моих слов (ИИ)
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={tab === 'paste'}
            onClick={() => setTab('paste')}
          >
            Свой текст
          </button>
        </div>
      </div>

      {tab === 'story' ? (
        <section className={`${panelStyles.panel} ${styles.card}`}>
          <div>
            <h3>Микро-текст из твоих слов</h3>
            <p className={panelStyles.desc}>
              ИИ свяжет твои сложные и сохранённые слова в один короткий текст с переводом, глоссами и мини-тестом.
            </p>
          </div>
          <div className={styles.wordChips}>
            {targetWords.map((w) => (
              <span key={w} className={styles.wordChip} lang="en">
                {w}
              </span>
            ))}
          </div>
          <form className={styles.controls} onSubmit={(e) => void handleGenerateStory(e)}>
            <label className={styles.field}>
              Уровень
              <select value={storyLevel} onChange={(e) => setStoryLevel(e.target.value)}>
                {levels.map((l) => (
                  <option key={l} value={l}>
                    {l}
                  </option>
                ))}
              </select>
            </label>
            <label className={styles.field}>
              Формат
              <select
                value={storyStyle}
                onChange={(e) => setStoryStyle(e.target.value as 'story' | 'dialogue' | 'article')}
              >
                <option value="story">Короткий рассказ</option>
                <option value="dialogue">Диалог</option>
                <option value="article">Мини-статья</option>
              </select>
            </label>
            <label className={styles.field}>
              Тема (необязательно)
              <input
                type="text"
                maxLength={200}
                placeholder="Например: путешествие в горы"
                value={storyTheme}
                onChange={(e) => setStoryTheme(e.target.value)}
              />
            </label>
            <button type="submit" className={buttonStyles.primary} disabled={busy || !aiEnabled}>
              <Icon name="spark" /> {busy ? 'Пишем…' : 'Собрать текст (2 лимита)'}
            </button>
          </form>

          {!aiEnabled && (
            <p className={panelStyles.desc}>
              Подключи ключ ИИ в <a href="#settings" style={{ textDecoration: 'underline' }}>Настройках</a>, или используй вкладку «Свой текст» — она работает полностью офлайн.
            </p>
          )}
          {error && (
            <p role="alert" style={{ color: 'var(--bad-ink)', fontSize: '14px' }}>
              {error}
            </p>
          )}

          {story && (
            <>
              <div>
                <h3 lang="en">{story.title}</h3>
                <p className={panelStyles.desc}>{story.titleRu}</p>
              </div>
              {story.paragraphs.map((p, idx) => (
                <div key={idx} className={styles.paragraph}>
                  <p className={styles.paragraphText} lang="en">
                    {renderInteractiveText(p.en, story.wordGlosses)}
                  </p>
                  {showRu[idx] && <p className={styles.paragraphRu}>{p.ru}</p>}
                  <div className={styles.paragraphActions}>
                    <button
                      type="button"
                      className={buttonStyles.quietbtn}
                      onClick={() => speakText(p.en, state.speechRate, note, state.speechAccent)}
                    >
                      <Icon name="volume" /> Озвучить
                    </button>
                    <button
                      type="button"
                      className={buttonStyles.textbtn}
                      onClick={() => setShowRu((m) => ({ ...m, [idx]: !m[idx] }))}
                    >
                      {showRu[idx] ? 'Скрыть перевод' : 'Перевод абзаца'}
                    </button>
                  </div>
                </div>
              ))}

              <div className={styles.quizBox}>
                <h4>Проверка понимания</h4>
                {story.questions.map((q, qIdx) => {
                  const chosen = quizAnswers[qIdx];
                  const answered = chosen !== undefined;
                  const layout = quizLayouts[qIdx] ?? [0, 1, 2, 3];
                  return (
                    <div key={qIdx} className={styles.quizItem}>
                      <b lang="en">{q.question}</b>
                      <div className={styles.quizOptions}>
                        {layout.map((optIdx) => {
                          const cls = answered
                            ? optIdx === 0
                              ? styles.quizOk
                              : optIdx === chosen
                                ? styles.quizBad
                                : ''
                            : '';
                          return (
                            <button
                              key={optIdx}
                              type="button"
                              disabled={answered}
                              lang="en"
                              className={`${styles.quizOpt} ${cls}`}
                              onClick={() => handleQuizAnswer(qIdx, optIdx)}
                            >
                              {q.options[optIdx]}
                            </button>
                          );
                        })}
                      </div>
                      {answered && <small className={panelStyles.desc}>{q.explanationRu}</small>}
                    </div>
                  );
                })}
              </div>
            </>
          )}
        </section>
      ) : (
        <section className={`${panelStyles.panel} ${styles.card}`}>
          <div>
            <h3>Интерактивная читалка</h3>
            <p className={panelStyles.desc}>
              Вставь любую статью, письмо или субтитры. Нажми на любое слово, чтобы услышать, увидеть перевод и сохранить его с этим же предложением.
            </p>
          </div>
          <div className={styles.sampleRow}>
            {SAMPLE_PASSAGES.map((sample) => (
              <button
                key={sample.label}
                type="button"
                className={buttonStyles.quietbtn}
                onClick={() => {
                  setCustomText(sample.text);
                  setSelectedWord(null);
                }}
              >
                {sample.label}
              </button>
            ))}
          </div>
          <textarea
            className={styles.textarea}
            lang="en"
            maxLength={4000}
            value={customText}
            onChange={(e) => setCustomText(e.target.value)}
            placeholder="Вставь английский текст (до 4000 символов)…"
          />
          {customText.trim() && (
            <div className={styles.paragraph}>
              <p className={styles.paragraphText} lang="en">
                {renderInteractiveText(customText)}
              </p>
            </div>
          )}
        </section>
      )}

      {selectedWord && (
        <form className={`${panelStyles.panel} ${styles.inspector}`} style={{ marginTop: '14px' }} onSubmit={handleSaveInspected}>
          <div className={styles.inspectorHead}>
            <div>
              <strong lang="en" style={{ fontSize: '18px' }}>
                {selectedWord.word}
              </strong>
              {getWordIpa(selectedWord.word) && (
                <span style={{ fontFamily: 'var(--font-mono)', fontSize: '12px', color: 'var(--muted)', marginLeft: '8px' }}>
                  {getWordIpa(selectedWord.word)}
                </span>
              )}
            </div>
            <div style={{ display: 'flex', gap: '6px' }}>
              <button
                type="button"
                className={buttonStyles.iconbtn}
                aria-label="Прослушать предложение"
                onClick={() => speakText(selectedWord.sentence, state.speechRate, note, state.speechAccent)}
              >
                <Icon name="volume" />
              </button>
              <button
                type="button"
                className={buttonStyles.iconbtn}
                aria-label="Закрыть карточку слова"
                onClick={() => setSelectedWord(null)}
              >
                <Icon name="cross" />
              </button>
            </div>
          </div>
          <p className={panelStyles.desc} lang="en">
            {selectedWord.sentence}
          </p>
          <div className={styles.controls}>
            <input
              type="text"
              maxLength={110}
              placeholder="Перевод на русский"
              style={{ flex: '1 1 220px', padding: '8px 12px', borderRadius: '8px', border: '1px solid var(--border-strong)', background: 'var(--surface)' }}
              value={saveMeaning}
              onChange={(e) => setSaveMeaning(e.target.value)}
            />
            <button type="submit" className={buttonStyles.primary}>
              <Icon name="plus" /> В мой словарь
            </button>
          </div>
        </form>
      )}
    </>
  );
}
