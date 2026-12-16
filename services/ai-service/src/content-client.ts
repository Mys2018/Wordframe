import type { Card, ContentProvider, GrammarTopic } from './types';

export interface HttpContentProviderOptions {
  baseUrl: string;
  internalToken: string;
  cacheTtlMs?: number;
  fetchFn?: typeof fetch;
}

export class HttpContentProvider implements ContentProvider {
  private readonly baseUrl: string;
  private readonly internalToken: string;
  private readonly cacheTtlMs: number;
  private readonly fetchFn: typeof fetch;
  private cardsCache: { data: Map<string, Card>; expiresAt: number } | null = null;
  private topicsCache: { data: Map<string, GrammarTopic>; expiresAt: number } | null = null;
  private cardsInFlight: Promise<Map<string, Card>> | null = null;
  private topicsInFlight: Promise<Map<string, GrammarTopic>> | null = null;

  constructor(options: HttpContentProviderOptions) {
    this.baseUrl = options.baseUrl.replace(/\/+$/, '');
    this.internalToken = options.internalToken;
    this.cacheTtlMs = options.cacheTtlMs ?? 5 * 60_000;
    this.fetchFn = options.fetchFn ?? fetch;
  }

  async getCards(): Promise<Map<string, Card>> {
    const now = Date.now();
    if (this.cardsCache && this.cardsCache.expiresAt > now) {
      return this.cardsCache.data;
    }
    if (this.cardsInFlight) return this.cardsInFlight;

    this.cardsInFlight = (async () => {
      const res = await this.fetchFn(`${this.baseUrl}/internal/content/cards`, {
        headers: { 'x-internal-token': this.internalToken },
        signal: AbortSignal.timeout(10_000)
      });
      if (!res.ok) {
        throw new Error(`Failed to fetch cards from content-service: HTTP ${res.status}`);
      }
      const raw = (await res.json()) as Card[] | { cards?: Card[] };
      const list = Array.isArray(raw) ? raw : raw.cards;
      if (!Array.isArray(list)) {
        throw new Error('Invalid cards payload from content-service');
      }
      const map = new Map<string, Card>(list.map(card => [card.id, card]));
      this.cardsCache = { data: map, expiresAt: Date.now() + this.cacheTtlMs };
      return map;
    })().finally(() => {
      this.cardsInFlight = null;
    });

    return this.cardsInFlight;
  }

  async getTopics(): Promise<Map<string, GrammarTopic>> {
    const now = Date.now();
    if (this.topicsCache && this.topicsCache.expiresAt > now) {
      return this.topicsCache.data;
    }
    if (this.topicsInFlight) return this.topicsInFlight;

    this.topicsInFlight = (async () => {
      const res = await this.fetchFn(`${this.baseUrl}/internal/content/grammar`, {
        headers: { 'x-internal-token': this.internalToken },
        signal: AbortSignal.timeout(10_000)
      });
      if (!res.ok) {
        throw new Error(`Failed to fetch grammar topics from content-service: HTTP ${res.status}`);
      }
      const raw = (await res.json()) as GrammarTopic[] | { topics?: GrammarTopic[] };
      const list = Array.isArray(raw) ? raw : raw.topics;
      if (!Array.isArray(list)) {
        throw new Error('Invalid grammar topics payload from content-service');
      }
      const map = new Map<string, GrammarTopic>(list.map(topic => [topic.id, topic]));
      this.topicsCache = { data: map, expiresAt: Date.now() + this.cacheTtlMs };
      return map;
    })().finally(() => {
      this.topicsInFlight = null;
    });

    return this.topicsInFlight;
  }
}

export function createStaticContentProvider(
  cards: Card[],
  topics: GrammarTopic[]
): ContentProvider {
  const cardMap = new Map(cards.map(c => [c.id, c]));
  const topicMap = new Map(topics.map(t => [t.id, t]));
  return {
    getCards: async () => cardMap,
    getTopics: async () => topicMap
  };
}
