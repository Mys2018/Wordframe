import type { AiSettings, AuthClient, QuotaResult, SessionUser } from './types';

export interface HttpAuthClientOptions {
  baseUrl: string;
  internalToken: string;
  fetchFn?: typeof fetch;
}

export class HttpAuthClient implements AuthClient {
  private readonly baseUrl: string;
  private readonly internalToken: string;
  private readonly fetchFn: typeof fetch;

  constructor(options: HttpAuthClientOptions) {
    this.baseUrl = options.baseUrl.replace(/\/+$/, '');
    this.internalToken = options.internalToken;
    this.fetchFn = options.fetchFn ?? fetch;
  }

  async getSession(cookieHeader?: string): Promise<SessionUser | null> {
    const headers: Record<string, string> = {
      'x-internal-token': this.internalToken
    };
    if (cookieHeader) headers.cookie = cookieHeader;

    const res = await this.fetchFn(`${this.baseUrl}/internal/session`, {
      headers,
      signal: AbortSignal.timeout(5_000)
    });
    if (res.status === 401) return null;
    if (!res.ok) {
      throw new Error(`Auth session check failed: HTTP ${res.status}`);
    }
    const data = (await res.json()) as { user?: SessionUser | null };
    return data.user ?? null;
  }

  async getAiSettings(userId: number | string): Promise<AiSettings> {
    const res = await this.fetchFn(`${this.baseUrl}/internal/users/${encodeURIComponent(String(userId))}/ai-settings`, {
      headers: { 'x-internal-token': this.internalToken },
      signal: AbortSignal.timeout(5_000)
    });
    if (!res.ok) {
      throw new Error(`Failed to fetch AI settings: HTTP ${res.status}`);
    }
    const data = (await res.json()) as Partial<AiSettings>;
    return {
      source: data.source === 'personal' ? 'personal' : 'shared',
      key: data.key ?? null,
      model: data.model ?? null
    };
  }

  async saveAiSettings(
    userId: number | string,
    payload: { source: 'shared' | 'personal'; apiKey?: string; model: string; clearPersonalKey?: boolean }
  ): Promise<void> {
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

  async getQuota(userId: number | string): Promise<QuotaResult> {
    const res = await this.fetchFn(`${this.baseUrl}/internal/users/${encodeURIComponent(String(userId))}/quota`, {
      headers: { 'x-internal-token': this.internalToken },
      signal: AbortSignal.timeout(5_000)
    });
    if (!res.ok) {
      throw new Error(`Failed to fetch quota: HTTP ${res.status}`);
    }
    return (await res.json()) as QuotaResult;
  }

  async consumeQuota(userId: number | string, amount: number): Promise<QuotaResult> {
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
    return (await res.json()) as QuotaResult;
  }

  async refundQuota(userId: number | string, amount: number): Promise<QuotaResult> {
    const res = await this.fetchFn(`${this.baseUrl}/internal/users/${encodeURIComponent(String(userId))}/quota/refund`, {
      method: 'POST',
      headers: {
        'x-internal-token': this.internalToken,
        'content-type': 'application/json'
      },
      body: JSON.stringify({ amount }),
      signal: AbortSignal.timeout(5_000)
    });
    if (!res.ok) {
      throw new Error(`Failed to refund quota: HTTP ${res.status}`);
    }
    return (await res.json()) as QuotaResult;
  }
}
