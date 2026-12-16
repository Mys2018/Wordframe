import type { Card, CardContext } from './types';

export function looksPhrasal(value: unknown): boolean {
  return typeof value === 'string' &&
    /^(?!(?:the|a|an|as|far|next|right|straight|up|well) )[a-z]+ (?:about|across|after|against|ahead|along|apart|around|aside|at|away|back|behind|by|down|for|forth|forward|from|in|into|of|off|on|onto|out|over|past|round|through|to|together|under|up|upon|with)(?: (?:against|at|for|from|in|into|of|on|to|upon|with|without))?$/i.test(value.trim());
}

function stableRank(value: string): number {
  let hash = 2166136261;
  for (const char of value) hash = Math.imul(hash ^ char.charCodeAt(0), 16777619);
  return hash >>> 0;
}

export interface PhrasalTarget {
  word: string;
  right: string;
  sentence: string;
  translation: string;
  level: string;
  collection?: string;
  contexts?: CardContext[];
}

export interface PhrasalOptionsResult {
  options: string[];
  reverseOptions: string[];
  optionTranslations: string[];
  reverseTranslations: string[];
}

export function phrasalOptions(target: PhrasalTarget, cards: Card[]): PhrasalOptionsResult | undefined {
  const key = (value: string) => value.toLowerCase().replaceAll('ё', 'е').replace(/[^\p{L}]+/gu, ' ').trim();
  const irregular = new Map<string, string>(Object.entries({
    gave: 'give', given: 'give', ran: 'run', taken: 'take', took: 'take', made: 'make',
    went: 'go', gone: 'go', brought: 'bring', came: 'come', got: 'get', gotten: 'get', woke: 'wake', woken: 'wake'
  }));
  const family = (word: string) => key(word).replace(/^[a-z]+/, head =>
    (irregular.get(head) ?? head).replace(/(?:ies|ied)$/, 'y').replace(/(?:ing|ed|s)$/, '').replace(/e$/, ''));
  const meanings = (text: string) => text.split(/[,;/]|\s+или\s+/i).map(key).filter(Boolean);
  const seenEn = new Set([family(target.word)]);
  const seenRu = new Set(meanings(target.right));
  const contexts = target.contexts ?? [target];
  const inContext = (field: 'sentence' | 'translation', value: string) =>
    contexts.some(context => (' ' + key(context[field]) + ' ').includes(' ' + key(value) + ' '));

  const peers = cards.filter(card => card.phrasal).map(card => ({
    card,
    priority: Number(card.level === target.level) * 2 + Number(card.collection === target.collection),
    rank: stableRank(target.word + '|' + card.word)
  })).sort((a, b) => b.priority - a.priority || a.rank - b.rank);

  const en = [target.word];
  const ru = [target.right];
  for (const { card } of peers) {
    const english = family(card.word);
    const russian = meanings(card.right);
    if (seenEn.has(english) || russian.some(value => seenRu.has(value)) ||
      inContext('sentence', card.word) || russian.some(value => inContext('translation', value))) continue;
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
