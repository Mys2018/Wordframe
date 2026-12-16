"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.HttpContentProvider = void 0;
exports.createStaticContentProvider = createStaticContentProvider;
class HttpContentProvider {
    baseUrl;
    internalToken;
    cacheTtlMs;
    fetchFn;
    cardsCache = null;
    topicsCache = null;
    cardsInFlight = null;
    topicsInFlight = null;
    constructor(options) {
        this.baseUrl = options.baseUrl.replace(/\/+$/, '');
        this.internalToken = options.internalToken;
        this.cacheTtlMs = options.cacheTtlMs ?? 5 * 60_000;
        this.fetchFn = options.fetchFn ?? fetch;
    }
    async getCards() {
        const now = Date.now();
        if (this.cardsCache && this.cardsCache.expiresAt > now) {
            return this.cardsCache.data;
        }
        if (this.cardsInFlight)
            return this.cardsInFlight;
        this.cardsInFlight = (async () => {
            const res = await this.fetchFn(`${this.baseUrl}/internal/content/cards`, {
                headers: { 'x-internal-token': this.internalToken },
                signal: AbortSignal.timeout(10_000)
            });
            if (!res.ok) {
                throw new Error(`Failed to fetch cards from content-service: HTTP ${res.status}`);
            }
            const raw = (await res.json());
            const list = Array.isArray(raw) ? raw : raw.cards;
            if (!Array.isArray(list)) {
                throw new Error('Invalid cards payload from content-service');
            }
            const map = new Map(list.map(card => [card.id, card]));
            this.cardsCache = { data: map, expiresAt: Date.now() + this.cacheTtlMs };
            return map;
        })().finally(() => {
            this.cardsInFlight = null;
        });
        return this.cardsInFlight;
    }
    async getTopics() {
        const now = Date.now();
        if (this.topicsCache && this.topicsCache.expiresAt > now) {
            return this.topicsCache.data;
        }
        if (this.topicsInFlight)
            return this.topicsInFlight;
        this.topicsInFlight = (async () => {
            const res = await this.fetchFn(`${this.baseUrl}/internal/content/grammar`, {
                headers: { 'x-internal-token': this.internalToken },
                signal: AbortSignal.timeout(10_000)
            });
            if (!res.ok) {
                throw new Error(`Failed to fetch grammar topics from content-service: HTTP ${res.status}`);
            }
            const raw = (await res.json());
            const list = Array.isArray(raw) ? raw : raw.topics;
            if (!Array.isArray(list)) {
                throw new Error('Invalid grammar topics payload from content-service');
            }
            const map = new Map(list.map(topic => [topic.id, topic]));
            this.topicsCache = { data: map, expiresAt: Date.now() + this.cacheTtlMs };
            return map;
        })().finally(() => {
            this.topicsInFlight = null;
        });
        return this.topicsInFlight;
    }
}
exports.HttpContentProvider = HttpContentProvider;
function createStaticContentProvider(cards, topics) {
    const cardMap = new Map(cards.map(c => [c.id, c]));
    const topicMap = new Map(topics.map(t => [t.id, t]));
    return {
        getCards: async () => cardMap,
        getTopics: async () => topicMap
    };
}
//# sourceMappingURL=content-client.js.map