import { useEffect, useMemo, useState, type ChangeEvent, type FormEvent } from 'react';
import { useAi, useAppState, useContent } from '@/entities/session';
import { allLevels, allParts, gameCollection, partLabels, weakWordIds, wordStatus } from '@/entities/word';
import { api } from '@/shared/api/client';
import { calendarDay, cleared, reviewDue, shuffle, speakText } from '@/shared/lib';
import { useNotice } from '@/shared/model';
import type { WordCard } from '@/shared/types';
import { buttonStyles, Icon, panelStyles } from '@/shared/ui';
import styles from './DictionaryList.module.css';

type DictTab = 'saved' | 'weak' | 'catalog';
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

const PAGE_SIZE = 40;

const CREATE_PARTS: readonly [string, string][] = [
  ['noun', 'Существительное'],
  ['verb', 'Глагол'],
  ['adj', 'Прилагательное'],
  ['adv', 'Наречие'],
  ['phrasal', 'Фразовый глагол'],
  ['prep', 'Предлог'],
  ['conj', 'Союз'],
  ['det', 'Определитель'],
];

function ensureBracketedSentence(word: string, rawSentence: string): string {
  const cleanWord = word.trim();
  const trimmed = rawSentence.trim();
  if (!trimmed) return `[${cleanWord}]`;
  if (/\[[^\]]+\]/.test(trimmed)) return trimmed;
  const escaped = cleanWord.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`\\b(${escaped})\\b`, 'i');
  if (re.test(trimmed)) return trimmed.replace(re, '[$1]');
  return `${trimmed} [${cleanWord}]`;
}

function buildFallbackOptions(
  targetRight: string,
  targetPart: string,
  targetLevel: string,
  words: WordCard[]
): string[] {
  const norm = (v: string) => v.trim().toLowerCase();
  const options = [targetRight.trim()];
  const seen = new Set([norm(targetRight)]);
  const pools = [
    words.filter((w) => w.collection !== gameCollection && w.part === targetPart && w.level === targetLevel),
    words.filter((w) => w.collection !== gameCollection && w.part === targetPart),
    words.filter((w) => w.collection !== gameCollection),
  ];
  for (const pool of pools) {
    for (const item of shuffle(pool)) {
      if (options.length >= 4) break;
      const key = norm(item.right);
      if (key && !seen.has(key)) {
        seen.add(key);
        options.push(item.right);
      }
    }
    if (options.length >= 4) break;
  }
  while (options.length < 4) {
    options.push(`вариант ${options.length + 1}`);
  }
  return options;
}

function parseCsvTags(raw: string): string[] {
  return [...new Set(raw.split(/[,#]+/).map((t) => t.trim().toLowerCase().slice(0, 24)).filter(Boolean))].slice(0, 5);
}

function parseImportRows(text: string): { word: string; right: string; sentence: string; translation: string; level: string; tags: string[] }[] {
  const rows: { word: string; right: string; sentence: string; translation: string; level: string; tags: string[] }[] = [];
  for (const rawLine of text.split(/\r?\n/)) {
    const line = rawLine.trim();
    if (!line || line.startsWith('#')) continue;
    const sep = line.includes('\t') ? '\t' : ';';
    const cols = line.split(sep).map((c) => c.trim());
    if (cols.length < 2) continue;
    const [word, right, sentence = '', translation = '', rawLevel = 'B1', rawTags = ''] = cols;
    if (!word || !right || /[<>&]/.test(line)) continue;
    const level = ['A1', 'A2', 'B1', 'B2', 'C1'].includes(rawLevel.toUpperCase()) ? rawLevel.toUpperCase() : 'B1';
    rows.push({ word: word.slice(0, 70), right: right.slice(0, 110), sentence: sentence.slice(0, 280), translation: translation.slice(0, 360), level, tags: parseCsvTags(rawTags) });
    if (rows.length >= 100) break;
  }
  return rows;
}

function escapeCsvCell(value: string): string {
  return /[;\r\n"]/.test(value) ? `"${value.replaceAll('"', '""')}"` : value;
}

export function DictionaryList() {
  const { words, levels } = useContent();
  const { aiEnabled, customAi, refreshQuota } = useAi();
  const { note } = useNotice();
  const {
    state,
    bank,
    route,
    buildSession,
    updateState,
    navigate,
    saveWord,
    addCustomCard,
    updateCustomCard,
    importCustomCards,
    removeCustomCard,
    setWordTags,
    resetWordErrors,
  } = useAppState();

  const initialTab: DictTab =
    route[1] === 'weak' ? 'weak' : route[1] === 'catalog' ? 'catalog' : 'saved';
  const [tab, setTab] = useState<DictTab>(initialTab);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<DictFilter>('all');
  const [levelFilter, setLevelFilter] = useState<string>(allLevels);
  const [partFilter, setPartFilter] = useState<string>(allParts);
  const [tagFilter, setTagFilter] = useState<string>('all');
  const [showCasualties, setShowCasualties] = useState<boolean>(state.includeCasualties);
  const [visibleLimit, setVisibleLimit] = useState(PAGE_SIZE);

  // Custom word creation / edit form state
  const [createOpen, setCreateOpen] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [newWord, setNewWord] = useState('');
  const [newRight, setNewRight] = useState('');
  const [newLevel, setNewLevel] = useState('B1');
  const [newPart, setNewPart] = useState('noun');
  const [newSentence, setNewSentence] = useState('');
  const [newTranslation, setNewTranslation] = useState('');
  const [newTags, setNewTags] = useState('');
  const [aiDraft, setAiDraft] = useState<Partial<WordCard> | null>(null);
  const [aiFilling, setAiFilling] = useState(false);

  // CSV / Anki import state
  const [importOpen, setImportOpen] = useState(false);
  const [importText, setImportText] = useState('');
  const importPreview = useMemo(() => parseImportRows(importText), [importText]);

  const allTags = useMemo(() => {
    const set = new Set<string>();
    for (const tags of Object.values(state.wordTags || {})) {
      for (const t of tags) set.add(t);
    }
    return [...set].sort();
  }, [state.wordTags]);

  useEffect(() => {
    if (route[1] === 'weak') setTab('weak');
    else if (route[1] === 'catalog') setTab('catalog');
    else if (route[0] === 'dictionary' && !route[1]) setTab('saved');
  }, [route]);

  useEffect(() => {
    setVisibleLimit(PAGE_SIZE);
  }, [tab, query, statusFilter, levelFilter, partFilter, tagFilter, showCasualties]);

  const today = calendarDay();
  const weakIds = useMemo(() => weakWordIds(state.records, bank), [bank, state.records]);

  const savedCards = useMemo(
    () => state.saved.map((id) => bank.get(id)).filter((w): w is WordCard => Boolean(w)),
    [bank, state.saved]
  );

  const weakCards = useMemo(
    () => weakIds.map((id) => bank.get(id)).filter((w): w is WordCard => Boolean(w)),
    [bank, weakIds]
  );

  const catalogCards = useMemo(() => {
    const list: WordCard[] = [...state.customCards, ...state.aiCards];
    const seen = new Set(list.map((c) => c.id));
    for (const w of words) {
      if (!seen.has(w.id)) list.push(w);
    }
    return list;
  }, [state.aiCards, state.customCards, words]);

  const activeSource = useMemo(() => {
    if (tab === 'saved') return savedCards;
    if (tab === 'weak') return weakCards;
    return catalogCards;
  }, [catalogCards, savedCards, tab, weakCards]);

  const filtered = useMemo(() => {
    const q = query.toLowerCase().trim();
    return activeSource.filter((w) => {
      if (tab === 'catalog' && !showCasualties && w.collection === gameCollection && levelFilter !== gameCollection) {
        return false;
      }
      if (q && !`${w.word} ${w.right}`.toLowerCase().includes(q)) return false;
      if (levelFilter === 'custom') {
        if (!w.id.startsWith('custom-word-')) return false;
      } else if (levelFilter === gameCollection) {
        if (w.collection !== gameCollection) return false;
      } else if (levelFilter !== allLevels) {
        if (w.level !== levelFilter) return false;
      }
      if (partFilter !== allParts) {
        if (partFilter === 'phrasal') {
          if (!w.phrasal) return false;
        } else if (w.part !== partFilter) {
          return false;
        }
      }
      if (tab === 'saved') {
        const r = state.records[w.id];
        if (statusFilter === 'due') return reviewDue(r) <= today;
        if (statusFilter === 'weak') return Boolean(r && r.n > r.ok);
      }
      if (tagFilter !== 'all') {
        const tags = state.wordTags?.[w.id] ?? [];
        if (!tags.includes(tagFilter)) return false;
      }
      return true;
    });
  }, [activeSource, levelFilter, partFilter, query, showCasualties, state.records, state.wordTags, statusFilter, tab, tagFilter, today]);

  const visibleItems = tab === 'catalog' ? filtered.slice(0, visibleLimit) : filtered;
  const remainingCount = filtered.length - visibleItems.length;

  const startReview = (kind: 'saved' | 'weak' | 'tag') => {
    const list =
      kind === 'weak'
        ? weakIds.slice(0, 10)
        : kind === 'tag'
          ? shuffle(filtered.map((w) => w.id)).slice(0, 10)
          : shuffle(state.saved).slice(0, 10);
    if (!list.length) return;
    updateState((prev) => ({
      ...prev,
      review: buildSession(list, prev.direction, prev),
    }));
    navigate('practice');
  };

  const resetCreateForm = () => {
    setEditingId(null);
    setNewWord('');
    setNewRight('');
    setNewSentence('');
    setNewTranslation('');
    setNewTags('');
    setAiDraft(null);
  };

  const handleEditCustom = (card: WordCard) => {
    setEditingId(card.id);
    setNewWord(card.word);
    setNewRight(card.right);
    setNewLevel(card.level);
    setNewPart(card.phrasal ? 'phrasal' : card.part);
    setNewSentence(card.sentence);
    setNewTranslation(card.translation);
    setNewTags((state.wordTags?.[card.id] ?? []).join(', '));
    setAiDraft(null);
    setCreateOpen(true);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleExportCsv = () => {
    const header = 'word;translation;sentence;sentence_translation;level;tags';
    const lines = savedCards.map((w) =>
      [
        escapeCsvCell(w.word),
        escapeCsvCell(w.right),
        escapeCsvCell(cleared(w.sentence)),
        escapeCsvCell(w.translation),
        escapeCsvCell(w.level),
        escapeCsvCell((state.wordTags?.[w.id] ?? []).join(',')),
      ].join(';')
    );
    const blob = new Blob(['\uFEFF' + [header, ...lines].join('\n')], { type: 'text/csv;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `wordframe-dictionary.csv`;
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
    note('Словарь экспортирован в CSV.');
  };

  const handleImportFile = (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    void file.text().then((txt) => setImportText(txt)).finally(() => {
      e.target.value = '';
    });
  };

  const handleCommitImport = () => {
    if (!importPreview.length) return;
    const cards: WordCard[] = importPreview.map((row) => ({
      id: `custom-word-${crypto.randomUUID()}`,
      level: row.level,
      part: 'noun',
      word: row.word,
      right: row.right,
      sentence: ensureBracketedSentence(row.word, row.sentence),
      translation: row.translation || row.right,
      options: buildFallbackOptions(row.right, 'noun', row.level, words),
      tags: row.tags,
    }));
    const count = importCustomCards(cards);
    if (count === 0) note('Все слова из списка уже есть в твоих карточках.');
    setImportText('');
    setImportOpen(false);
    setTab('saved');
  };

  const handleAiFill = async () => {
    const word = newWord.trim();
    if (!word || !/^[a-z]+(?:[' -][a-z]+)*$/i.test(word)) {
      note('Сначала введи английское слово или фразу (латиницей).');
      return;
    }
    if (aiFilling || !aiEnabled) return;
    setAiFilling(true);
    try {
      const data = await api.generate(
        {
          kind: 'custom-card',
          word,
          level: newLevel,
          part: newPart,
          ...(newRight.trim() ? { meaningHint: newRight.trim() } : {}),
        },
        customAi
      );
      const card = (data as { card?: WordCard }).card;
      if (!card) {
        note('Модель не вернула карточку. Попробуй ещё раз.');
        return;
      }
      setNewWord(card.word);
      setNewRight(card.right);
      setNewSentence(card.sentence);
      setNewTranslation(card.translation);
      setAiDraft(card);
      note('Пример и варианты заполнены с ИИ.');
    } catch (err) {
      note(err instanceof Error ? err.message : 'Не удалось заполнить карточку с ИИ.');
    } finally {
      setAiFilling(false);
      void refreshQuota();
    }
  };

  const handleCreateSubmit = (e: FormEvent) => {
    e.preventDefault();
    const word = newWord.trim();
    const right = newRight.trim();
    if (!word || !right) {
      note('Укажи английское слово и его перевод.');
      return;
    }
    if (/[<>&]/.test(`${word}${right}${newSentence}${newTranslation}`)) {
      note('Убери символы <, > и & из полей карточки.');
      return;
    }
    const isPhrasal = newPart === 'phrasal';
    const partValue = isPhrasal ? 'verb' : newPart;
    const sentence = ensureBracketedSentence(word, newSentence);
    const translation = newTranslation.trim() || right;
    const useAiExtras =
      aiDraft &&
      aiDraft.word?.toLowerCase() === word.toLowerCase() &&
      aiDraft.right?.toLowerCase() === right.toLowerCase() &&
      Array.isArray(aiDraft.options) &&
      aiDraft.options.length === 4;

    const cardId = editingId ?? `custom-word-${crypto.randomUUID()}`;
    const card: WordCard = {
      id: cardId,
      level: newLevel,
      part: partValue,
      ...(isPhrasal ? { phrasal: true } : {}),
      word,
      right,
      sentence,
      translation,
      options: useAiExtras
        ? aiDraft.options!
        : buildFallbackOptions(right, partValue, newLevel, words),
      ...(useAiExtras && aiDraft.optionTranslations ? { optionTranslations: aiDraft.optionTranslations } : {}),
      ...(useAiExtras && aiDraft.reverseOptions ? { reverseOptions: aiDraft.reverseOptions } : {}),
      ...(useAiExtras && aiDraft.reverseTranslations ? { reverseTranslations: aiDraft.reverseTranslations } : {}),
      ...(useAiExtras && aiDraft.glosses && aiDraft.sentence === sentence ? { glosses: aiDraft.glosses } : {}),
    };

    if (editingId) {
      updateCustomCard(card);
    } else {
      addCustomCard(card);
    }
    const parsedTags = parseCsvTags(newTags);
    if (parsedTags.length || editingId) {
      setWordTags(cardId, parsedTags);
    }
    resetCreateForm();
    setCreateOpen(false);
    setTab('saved');
    setLevelFilter(allLevels);
    setPartFilter(allParts);
    setStatusFilter('all');
    setQuery('');
  };

  const handleTabChange = (nextTab: DictTab) => {
    setTab(nextTab);
    if (nextTab === 'saved') navigate('dictionary');
    else navigate(`dictionary/${nextTab}`);
  };

  const catalogCount = useMemo(() => {
    if (showCasualties) return catalogCards.length;
    return catalogCards.filter((w) => w.collection !== gameCollection).length;
  }, [catalogCards, showCasualties]);

  return (
    <>
      <div className={panelStyles.rowhead}>
        <h2>Словарь</h2>
        <div className={panelStyles.rowheadActions}>
          <button
            type="button"
            className={buttonStyles.quietbtn}
            aria-expanded={createOpen}
            onClick={() => {
              if (createOpen) {
                resetCreateForm();
                setCreateOpen(false);
              } else {
                setCreateOpen(true);
                setImportOpen(false);
              }
            }}
          >
            <Icon name="plus" /> Добавить слово
          </button>
          <button
            type="button"
            className={buttonStyles.quietbtn}
            aria-expanded={importOpen}
            onClick={() => {
              setImportOpen((o) => !o);
              setCreateOpen(false);
            }}
          >
            Импорт CSV
          </button>
          {savedCards.length > 0 && (
            <button type="button" className={buttonStyles.quietbtn} onClick={handleExportCsv}>
              Экспорт CSV
            </button>
          )}
          {tab === 'weak' && weakIds.length > 0 && (
            <button
              type="button"
              className={buttonStyles.primary}
              onClick={() => startReview('weak')}
            >
              Тренировать сложные ({weakIds.length})
            </button>
          )}
          {tab !== 'weak' && tagFilter !== 'all' && filtered.length > 0 && (
            <button
              type="button"
              className={buttonStyles.primary}
              onClick={() => startReview('tag')}
            >
              Тренировать #{tagFilter} ({filtered.length})
            </button>
          )}
          {tab !== 'weak' && tagFilter === 'all' && state.saved.length > 0 && (
            <button
              type="button"
              className={buttonStyles.primary}
              onClick={() => startReview('saved')}
            >
              Повторить слова
            </button>
          )}
        </div>
      </div>

      {importOpen && (
        <section className={`${panelStyles.panel} ${styles.createPanel}`} aria-label="Импорт слов из CSV или TSV">
          <div className={styles.createHead}>
            <div>
              <h3>Импорт CSV / TSV (Anki, Quizlet)</h3>
              <p className={panelStyles.desc}>
                Формат строки: слово;перевод;пример;перевод_примера;уровень;теги (или через Tab). До 100 слов за раз.
              </p>
            </div>
            <button
              type="button"
              className={buttonStyles.iconbtn}
              aria-label="Закрыть импорт"
              onClick={() => setImportOpen(false)}
            >
              <Icon name="cross" />
            </button>
          </div>
          <div className={styles.createForm}>
            <textarea
              className={styles.importTextarea}
              rows={4}
              placeholder={'resilient;стойкий;The team stayed [resilient].;Команда осталась стойкой.;B2;работа,характер'}
              value={importText}
              onChange={(e) => setImportText(e.target.value)}
            />
            <div className={styles.createActions}>
              <label className={buttonStyles.quietbtn}>
                Выбрать файл .csv / .tsv
                <input type="file" accept=".csv,.tsv,.txt" hidden onChange={handleImportFile} />
              </label>
              <button
                type="button"
                className={buttonStyles.primary}
                disabled={!importPreview.length}
                onClick={handleCommitImport}
              >
                Импортировать ({importPreview.length})
              </button>
            </div>
          </div>
        </section>
      )}

      {createOpen && (
        <section className={`${panelStyles.panel} ${styles.createPanel}`} aria-label={editingId ? 'Редактировать карточку' : 'Добавить свою карточку'}>
          <div className={styles.createHead}>
            <div>
              <h3>{editingId ? 'Редактировать карточку' : 'Своя карточка'}</h3>
              <p className={panelStyles.desc}>
                Слово сразу попадёт в «Мой словарь» и интервальное повторение.
              </p>
            </div>
            <button
              type="button"
              className={buttonStyles.iconbtn}
              aria-label="Закрыть форму"
              onClick={() => {
                resetCreateForm();
                setCreateOpen(false);
              }}
            >
              <Icon name="cross" />
            </button>
          </div>
          <form className={styles.createForm} onSubmit={handleCreateSubmit}>
            <div className={styles.createRow}>
              <label className={styles.createField}>
                Слово или фраза (EN)
                <input
                  type="text"
                  lang="en"
                  maxLength={70}
                  required
                  placeholder="например: resilient"
                  value={newWord}
                  onChange={(e) => {
                    setNewWord(e.target.value);
                    setAiDraft(null);
                  }}
                />
              </label>
              <label className={styles.createField}>
                Перевод (RU)
                <input
                  type="text"
                  maxLength={110}
                  required
                  placeholder="например: стойкий"
                  value={newRight}
                  onChange={(e) => {
                    setNewRight(e.target.value);
                    setAiDraft(null);
                  }}
                />
              </label>
            </div>

            <div className={styles.createRow}>
              <label className={styles.createField}>
                Уровень
                <select
                  className={styles.selectInput}
                  value={newLevel}
                  onChange={(e) => setNewLevel(e.target.value)}
                >
                  {levels.map((lvl) => (
                    <option key={lvl} value={lvl}>
                      {lvl}
                    </option>
                  ))}
                </select>
              </label>
              <label className={styles.createField}>
                Часть речи
                <select
                  className={styles.selectInput}
                  value={newPart}
                  onChange={(e) => setNewPart(e.target.value)}
                >
                  {CREATE_PARTS.map(([val, label]) => (
                    <option key={val} value={val}>
                      {label}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label className={styles.createField}>
              Пример предложения на английском (необязательно)
              <input
                type="text"
                lang="en"
                maxLength={280}
                placeholder="Выдели слово скобками [word] или напиши фразу как есть"
                value={newSentence}
                onChange={(e) => setNewSentence(e.target.value)}
              />
            </label>

            <label className={styles.createField}>
              Перевод примера (необязательно)
              <input
                type="text"
                maxLength={360}
                placeholder="Естественный перевод предложения на русский"
                value={newTranslation}
                onChange={(e) => setNewTranslation(e.target.value)}
              />
            </label>

            <label className={styles.createField}>
              Теги через запятую (необязательно)
              <input
                type="text"
                maxLength={120}
                placeholder="например: работа, ielts, сериал"
                value={newTags}
                onChange={(e) => setNewTags(e.target.value)}
              />
            </label>

            <div className={styles.createActions}>
              <button type="submit" className={buttonStyles.primary}>
                {editingId ? 'Сохранить изменения' : 'Сохранить карточку'}
              </button>
              {aiEnabled && (
                <button
                  type="button"
                  className={buttonStyles.quietbtn}
                  disabled={aiFilling}
                  aria-busy={aiFilling || undefined}
                  onClick={() => void handleAiFill()}
                >
                  <Icon name="spark" />
                  {aiFilling ? ' Заполняем…' : ' Заполнить с ИИ'}
                </button>
              )}
            </div>
          </form>
        </section>
      )}

      <div className={styles.dictTabs} role="tablist" aria-label="Разделы словаря">
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'saved'}
          className={styles.dictTab}
          onClick={() => handleTabChange('saved')}
        >
          Мой словарь <span>{savedCards.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'weak'}
          className={styles.dictTab}
          onClick={() => handleTabChange('weak')}
        >
          Сложные слова <span>{weakCards.length}</span>
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={tab === 'catalog'}
          className={styles.dictTab}
          onClick={() => handleTabChange('catalog')}
        >
          Весь каталог <span>{catalogCount}</span>
        </button>
      </div>

      {tab === 'saved' && savedCards.length === 0 ? (
        <div className={`${panelStyles.panel} ${panelStyles.empty}`}>
          <span className={panelStyles.tile}>
            <Icon name="book" />
          </span>
          <h3>Здесь будут твои слова</h3>
          <p>
            Сохраняй слова закладкой в тренажёре, выбирай их во вкладке «Весь каталог» или добавь свою карточку.
          </p>
          <div className={panelStyles.finishActions}>
            <button
              type="button"
              className={buttonStyles.primary}
              onClick={() => handleTabChange('catalog')}
            >
              Открыть каталог
            </button>
            <button
              type="button"
              className={buttonStyles.quietbtn}
              onClick={() => setCreateOpen(true)}
            >
              <Icon name="plus" /> Добавить слово
            </button>
          </div>
        </div>
      ) : tab === 'weak' && weakCards.length === 0 ? (
        <div className={`${panelStyles.panel} ${panelStyles.empty}`}>
          <span className={panelStyles.tile}>
            <Icon name="check" />
          </span>
          <h3>Сложных слов пока нет</h3>
          <p>Сюда автоматически попадают карточки, в которых ты допускал ошибки.</p>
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
            <select
              aria-label="Фильтр по уровню"
              className={`${styles.selectInput} ${styles.toolbarSelect}`}
              value={levelFilter}
              onChange={(e) => setLevelFilter(e.target.value)}
            >
              <option value={allLevels}>Все уровни</option>
              {levels.map((lvl) => (
                <option key={lvl} value={lvl}>
                  {lvl}
                </option>
              ))}
              {state.customCards.length > 0 && <option value="custom">Свои слова</option>}
              <option value={gameCollection}>{gameCollection}</option>
            </select>
            <select
              aria-label="Фильтр по части речи"
              className={`${styles.selectInput} ${styles.toolbarSelect}`}
              value={partFilter}
              onChange={(e) => setPartFilter(e.target.value)}
            >
              {[...partLabels].map(([val, label]) => (
                <option key={val} value={val}>
                  {label}
                </option>
              ))}
            </select>
            {allTags.length > 0 && (
              <select
                aria-label="Фильтр по тегу"
                className={`${styles.selectInput} ${styles.toolbarSelect}`}
                value={tagFilter}
                onChange={(e) => setTagFilter(e.target.value)}
              >
                <option value="all">Все теги</option>
                {allTags.map((t) => (
                  <option key={t} value={t}>
                    #{t}
                  </option>
                ))}
              </select>
            )}
            {tab === 'saved' && (
              <div className={styles.dictFilters} role="group" aria-label="Фильтр по статусу">
                {FILTER_LABELS.map(([val, label]) => (
                  <button
                    key={val}
                    type="button"
                    className={buttonStyles.quietbtn}
                    aria-pressed={statusFilter === val}
                    onClick={() => setStatusFilter(val)}
                  >
                    {label}
                  </button>
                ))}
              </div>
            )}
            {tab === 'catalog' && (
              <button
                type="button"
                className={buttonStyles.quietbtn}
                aria-pressed={showCasualties}
                onClick={() => setShowCasualties((v) => !v)}
              >
                <Icon name="layers" /> Casualties
              </button>
            )}
          </div>

          <div className={styles.list} id="entries">
            {visibleItems.length === 0 ? (
              <p className={`${panelStyles.panel} ${panelStyles.empty}`}>
                По выбранным фильтрам слов пока нет.
              </p>
            ) : (
              visibleItems.map((w) => {
                const r = state.records[w.id];
                const st = wordStatus(w.id, state.records, today);
                const isSaved = state.saved.includes(w.id);
                const isCustom = w.id.startsWith('custom-word-');
                const partText = w.phrasal ? 'Фразовый' : partLabels.get(w.part) ?? w.part;
                const contexts = w.contexts?.length
                  ? w.contexts
                  : [{ sentence: w.sentence, translation: w.translation }];
                return (
                  <article key={w.id} className={`${panelStyles.panel} ${styles.entry}`}>
                    <div className={styles.entryMain}>
                      <div className={styles.entryHead}>
                        <small>{w.level}</small>
                        <span className={styles.partChip}>{partText}</span>
                        {isCustom && <span className={`${styles.wordBadge} ${styles.badgeCustom}`}>Своё</span>}
                        {(state.wordTags?.[w.id] ?? []).map((t) => (
                          <button
                            key={t}
                            type="button"
                            className={styles.tagChip}
                            onClick={() => setTagFilter(tagFilter === t ? 'all' : t)}
                          >
                            #{t}
                          </button>
                        ))}
                        {w.collection === gameCollection && (
                          <span className={styles.partChip}>Casualties</span>
                        )}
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
                      {tab === 'weak' && (
                        <button
                          type="button"
                          className={buttonStyles.quietbtn}
                          title="Убрать из списка сложных"
                          onClick={() => resetWordErrors(w.id)}
                        >
                          Сбросить
                        </button>
                      )}
                      <button
                        type="button"
                        className={buttonStyles.iconbtn}
                        aria-label="Прослушать фразу"
                        title="Прослушать фразу"
                        onClick={() =>
                          speakText(contexts[0]?.sentence ?? w.sentence, state.speechRate, note, state.speechAccent)
                        }
                      >
                        <Icon name="volume" />
                      </button>
                      <button
                        type="button"
                        className={`${buttonStyles.iconbtn} ${isSaved ? buttonStyles.saved : ''}`}
                        aria-label={isSaved ? 'Убрать из словаря' : 'Сохранить в словарь'}
                        title={isSaved ? 'Убрать из словаря' : 'Сохранить в словарь'}
                        aria-pressed={isSaved}
                        onClick={() => saveWord(w.id)}
                      >
                        <Icon name="save" />
                      </button>
                      {isCustom && (
                        <>
                          <button
                            type="button"
                            className={buttonStyles.iconbtn}
                            aria-label="Редактировать свою карточку"
                            title="Редактировать свою карточку"
                            onClick={() => handleEditCustom(w)}
                          >
                            <Icon name="pencil" />
                          </button>
                          <button
                            type="button"
                            className={buttonStyles.iconbtn}
                            aria-label="Удалить свою карточку"
                            title="Удалить свою карточку"
                            onClick={() => removeCustomCard(w.id)}
                          >
                            <Icon name="trash" />
                          </button>
                        </>
                      )}
                    </div>
                  </article>
                );
              })
            )}
          </div>

          {remainingCount > 0 && (
            <div className={styles.loadMoreWrap}>
              <button
                type="button"
                className={buttonStyles.quietbtn}
                onClick={() => setVisibleLimit((n) => n + PAGE_SIZE)}
              >
                Показать ещё {Math.min(PAGE_SIZE, remainingCount)} (осталось {remainingCount})
              </button>
            </div>
          )}
        </>
      )}
    </>
  );
}
