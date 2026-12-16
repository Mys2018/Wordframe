"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.HttpAuthClient = void 0;
class HttpAuthClient {
    baseUrl;
    internalToken;
    fetchFn;
    constructor(options) {
        this.baseUrl = options.baseUrl.replace(/\/+$/, '');
        this.internalToken = options.internalToken;
        this.fetchFn = options.fetchFn ?? fetch;
    }
    async getSession(cookieHeader) {
        const headers = {
            'x-internal-token': this.internalToken
        };
        if (cookieHeader)
            headers.cookie = cookieHeader;
        const res = await this.fetchFn(`${this.baseUrl}/internal/session`, {
            headers,
            signal: AbortSignal.timeout(5_000)
        });
        if (res.status === 401)
            return null;
        if (!res.ok) {
            throw new Error(`Auth session check failed: HTTP ${res.status}`);
        }
        const data = (await res.json());
        return data.user ?? null;
    }
    async getAiSettings(userId) {
        const res = await this.fetchFn(`${this.baseUrl}/internal/users/${encodeURIComponent(String(userId))}/ai-settings`, {
            headers: { 'x-internal-token': this.internalToken },
            signal: AbortSignal.timeout(5_000)
        });
        if (!res.ok) {
            throw new Error(`Failed to fetch AI settings: HTTP ${res.status}`);
        }
        const data = (await res.json());
        return {
            source: data.source === 'personal' ? 'personal' : 'shared',
            key: data.key ?? null,
            model: data.model ?? null
        };
    }
    async saveAiSettings(userId, payload) {
        const res = await this.fetchFn(`${this.baseUrl}/internal/users/${encodeURIComponent(String(userId))}/ai-settings`, {
            method: 'PUT',
            headers: {
                'x-internal-token': this.internalToken,
                'content-type': 'application/json'
            },
            body: JSON.stringify(payload),
            signal: AbortSignal.timeout(5_000)
        });
        if (!res.ok) {
            throw new Error(`Failed to save AI settings: HTTP ${res.status}`);
        }
    }
    async getQuota(userId) {
        const res = await this.fetchFn(`${this.baseUrl}/internal/users/${encodeURIComponent(String(userId))}/quota`, {
            headers: { 'x-internal-token': this.internalToken },
            signal: AbortSignal.timeout(5_000)
        });
        if (!res.ok) {
            throw new Error(`Failed to fetch quota: HTTP ${res.status}`);
        }
        return (await res.json());
    }
    async consumeQuota(userId, amount) {
        const res = await this.fetchFn(`${this.baseUrl}/internal/users/${encodeURIComponent(String(userId))}/quota/consume`, {
            method: 'POST',
            headers: {
                'x-internal-token': this.internalToken,
                'content-type': 'application/json'
            },
            body: JSON.stringify({ amount }),
            signal: AbortSignal.timeout(5_000)
        });
        if (!res.ok) {
            throw new Error(`Failed to consume quota: HTTP ${res.status}`);
        }
        return (await res.json());
    }
}
exports.HttpAuthClient = HttpAuthClient;
//# sourceMappingURL=auth-client.js.map