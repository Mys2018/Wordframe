import type { WordCard } from '@/shared/types';

export function looksPhrasal(value: unknown): boolean {
  return (
    typeof value === 'string' &&
    /^(?!(?:the|a|an|as|far|next|right|straight|up|well) )[a-z]+ (?:about|across|after|against|ahead|along|apart|around|aside|at|away|back|behind|by|down|for|forth|forward|from|in|into|of|off|on|onto|out|over|past|round|through|to|together|under|up|upon|with)(?: (?:against|at|for|from|in|into|of|on|to|upon|with|without))?$/i.test(
      value.trim()
    )
  );
}

export function stableRank(value: string): number {
  let hash = 2166136261;
  for (const char of value) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  return hash >>> 0;
}

export interface PhrasalOptionsResult {
  options: string[];
  reverseOptions: string[];
  optionTranslations: string[];
  reverseTranslations: string[];
}

export function phrasalOptions(target: WordCard, cards: WordCard[]): PhrasalOptionsResult | undefined {
  const key = (value: string) => value.toLowerCase().replaceAll('ё', 'е').replace(/[^\p{L}]+/gu, ' ').trim();
  const irregular = new Map<string, string>(
    Object.entries({
      gave: 'give',
      given: 'give',
      ran: 'run',
      taken: 'take',
      took: 'take',
      made: 'make',
      went: 'go',
      gone: 'go',
      brought: 'bring',
      came: 'come',
      got: 'get',
      gotten: 'get',
      woke: 'wake',
      woken: 'wake',
    })
  );
  const family = (word: string) =>
    key(word).replace(/^[a-z]+/, (head) =>
      (irregular.get(head) ?? head).replace(/(?:ies|ied)$/, 'y').replace(/(?:ing|ed|s)$/, '').replace(/e$/, '')
    );
  const meanings = (text: string) => text.split(/[,;/]|\s+или\s+/i).map(key).filter(Boolean);
  const seenEn = new Set([family(target.word)]);
  const seenRu = new Set(meanings(target.right));
  const contexts = target.contexts ?? [target];
  const inContext = (field: 'sentence' | 'translation', value: string) =>
    contexts.some((context) => (' ' + key(context[field]) + ' ').includes(' ' + key(value) + ' '));

  const peers = cards
    .filter((card) => card.phrasal)
    .map((card) => ({
      card,
      priority: Number(card.level === target.level) * 2 + Number(card.collection === target.collection),
      rank: stableRank(target.word + '|' + card.word),
    }))
    .sort((a, b) => b.priority - a.priority || a.rank - b.rank);

  const en = [target.word];
  const ru = [target.right];
  for (const { card } of peers) {
    const english = family(card.word);
    const russian = meanings(card.right);
    if (
      seenEn.has(english) ||
      russian.some((value) => seenRu.has(value)) ||
      inContext('sentence', card.word) ||
      russian.some((value) => inContext('translation', value))
    ) {
      continue;
    }
    en.push(card.word);
    ru.push(card.right);
    seenEn.add(english);
    for (const value of russian) seenRu.add(value);
    if (en.length === 4) {
      return { options: ru, reverseOptions: en, optionTranslations: en, reverseTranslations: ru };
    }
  }
  return undefined;
}

interface CardProfile {
  card: WordCard;
  word: string;
  family: string;
  meaning: string;
  roots: string[];
  size: number;
  sentences: string[];
  translations: string[];
  terms: Set<string>;
}

const genericTerms = new Set(
  (
    'about after again among appear before both called cannot could distinct different ' +
    'each explorer character example found from game has have here into item known listed list means more other ' +
    'said separate shows some special such than that their them then there these they this those used want were ' +
    'what when where which while will with would'
  ).split(' ')
);

const englishText = (value: string) => (value.toLowerCase().match(/[a-z]+(?:'[a-z]+)*/g) ?? []).join(' ');
const russianText = (value: string) => (value.toLowerCase().replaceAll('ё', 'е').match(/[а-я]+/g) ?? []).join(' ');
const englishFamily = (value: string) =>
  englishText(value).replace(/[a-z]{4,}/g, (word) =>
    word.replace(/(ies|ied)$/, 'y').replace(/(ing|ed|es|s)$/, '').replace(/e$/, '')
  );
const russianRoots = (value: string) => value.split(' ').filter((word) => word.length >= 4).map((word) => word.slice(0, 5));
const contained = (text: string, value: string) => (' ' + text + ' ').includes(' ' + value + ' ');
const scopeKey = (part: string, phrasal: boolean | undefined, level?: string, collection?: string) =>
  [part, Boolean(phrasal), level, collection].join('|');

function avoidAmbiguity(target: CardProfile, candidate: CardProfile): boolean {
  return (
    target.family === candidate.family ||
    contained(target.meaning, candidate.meaning) ||
    contained(candidate.meaning, target.meaning) ||
    candidate.roots.some((root) => target.roots.includes(root)) ||
    target.sentences.some((sentence) => contained(sentence, candidate.word)) ||
    target.translations.some((sentence) => contained(sentence, candidate.meaning))
  );
}

export function createReverseChoiceResolver(
  words: WordCard[],
  authoredDistractors: Record<string, string[]>
) {
  const indexMap = (map: Map<string, CardProfile[]>, key: string, candidate: CardProfile) => {
    const list = map.get(key);
    if (list) list.push(candidate);
    else map.set(key, [candidate]);
  };

  let corpus: {
    profiles: CardProfile[];
    byId: Map<string, CardProfile>;
    byMeaning: Map<string, CardProfile[]>;
    byTerm: Map<string, CardProfile[]>;
    byScope: Map<string, CardProfile[]>;
  } | null = null;

  const buildIndex = () => {
    const profiles: CardProfile[] = words
      .map((card) => {
        const meaning = russianText(card.right);
        const contexts = card.contexts ?? [card];
        const word = englishText(card.word);
        return {
          card,
          word,
          family: englishFamily(card.word),
          meaning,
          roots: russianRoots(meaning),
          size: word.split(' ').length,
          sentences: contexts.map((c) => englishText(c.sentence)),
          translations: contexts.map((c) => russianText(c.translation)),
          terms: new Set(
            contexts.flatMap((c) =>
              englishText(c.sentence.replace(/\[[^\]]+\]/, ''))
                .split(' ')
                .filter((term) => term.length >= 4 && !genericTerms.has(term))
            )
          ),
        };
      })
      .sort((a, b) => a.card.id.localeCompare(b.card.id));

    const byId = new Map<string, CardProfile>();
    const byMeaning = new Map<string, CardProfile[]>();
    const byTerm = new Map<string, CardProfile[]>();
    const byScope = new Map<string, CardProfile[]>();

    for (const profile of profiles) {
      const { id, part, phrasal, level, collection } = profile.card;
      byId.set(id, profile);
      indexMap(byMeaning, profile.meaning, profile);
      for (const term of profile.terms) indexMap(byTerm, term, profile);
      indexMap(byScope, scopeKey(part, phrasal, level, collection), profile);
      indexMap(byScope, scopeKey(part, phrasal), profile);
    }
    return { profiles, byId, byMeaning, byTerm, byScope };
  };

  const cache = new Map<string, string[]>();

  return (id: string, legacy = false): string[] | undefined => {
    const key = legacy ? `legacy:${id}` : id;
    if (cache.has(key)) return cache.get(key);
    corpus ??= buildIndex();
    const target = corpus.byId.get(id);
    if (!target) return undefined;

    const { card } = target;
    if (!legacy && card.phrasal && card.optionTranslations) {
      cache.set(key, card.optionTranslations);
      return card.optionTranslations;
    }
    const fixed = authoredDistractors[card.id];
    if (fixed) {
      const res = [card.word, ...fixed];
      cache.set(key, res);
      return res;
    }

    const scores = new Map<CardProfile, number>();
    const score = (candidate: CardProfile, weight: number) => {
      const other = candidate.card;
      if (other.part !== card.part || Boolean(other.phrasal) !== Boolean(card.phrasal)) return;
      scores.set(candidate, (scores.get(candidate) ?? 0) + weight);
    };

    const meanings = legacy ? card.legacyOptions ?? card.options : card.options;
    for (const [idx, option] of meanings.slice(1).entries()) {
      for (const candidate of corpus.byMeaning.get(russianText(option)) ?? []) {
        score(candidate, (card.collection ? 6 : 16) - idx);
      }
    }
    for (const term of target.terms) {
      const peers = corpus.byTerm.get(term);
      if (!peers || peers.length > 40) continue;
      for (const candidate of peers) score(candidate, peers.length <= 8 ? 9 : 6);
    }

    const ranked = [...scores].map(([candidate, points]) => ({
      candidate,
      points:
        points +
        (candidate.card.level === card.level ? 2 : 0) +
        (candidate.card.collection === card.collection ? 1 : 0) -
        Math.min(3, Math.abs(target.size - candidate.size)),
      rank: stableRank(`${card.id}:${candidate.card.id}`),
    }));
    ranked.sort(
      (a, b) => b.points - a.points || a.rank - b.rank || a.candidate.card.id.localeCompare(b.candidate.card.id)
    );

    const options = [card.word];
    const families = new Set([target.family]);
    const collect = (candidate: CardProfile) => {
      if (families.has(candidate.family) || avoidAmbiguity(target, candidate)) return;
      families.add(candidate.family);
      options.push(candidate.card.word);
    };
    for (const { candidate } of ranked) {
      collect(candidate);
      if (options.length === 4) break;
    }

    const fallbackPools = [
      corpus.byScope.get(scopeKey(card.part, card.phrasal, card.level, card.collection)),
      corpus.byScope.get(scopeKey(card.part, card.phrasal)),
      card.phrasal ? [] : corpus.profiles,
    ];
    for (const pool of fallbackPools) {
      if (options.length === 4) break;
      if (!pool?.length) continue;
      const start = stableRank(card.id) % pool.length;
      for (let offset = 0; offset < pool.length && options.length < 4; offset++) {
        collect(pool[(start + offset) % pool.length]);
      }
    }

    if (options.length !== 4) return undefined;
    cache.set(key, options);
    return options;
  };
}

export function choiceTranslation(
  w: WordCard,
  option: string,
  index: number,
  reverse: boolean,
  words: WordCard[],
  authoredDistractors: Record<string, string[]>
): string | null {
  if (index === 0) return reverse ? w.right : w.word;
  if (reverse && w.phrasal && w.optionTranslations) return w.options[index] ?? null;
  const stored = reverse ? w.reverseTranslations : w.optionTranslations;
  if (stored?.[index]) return stored[index];
  const authored = w.id === 'A1-4' ? null : authoredDistractors[w.id];
  if (authored) {
    if (reverse) {
      const match = authored.findIndex((value) => value.toLowerCase() === option.toLowerCase());
      if (match >= 0) return w.options[match + 1] ?? null;
    } else {
      const match = w.options.findIndex((value) => value.toLowerCase() === option.toLowerCase());
      if (match > 0) return authored[match - 1] ?? null;
    }
  }
  const match = words.find((card) =>
    reverse ? card.word.toLowerCase() === option.toLowerCase() : card.right.toLowerCase() === option.toLowerCase()
  );
  return match ? (reverse ? match.right : match.word) : null;
}
