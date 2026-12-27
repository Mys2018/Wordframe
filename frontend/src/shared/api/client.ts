import type {
  AccountUser,
  AiSettings,
  AppConfig,
  AppState,
  CardReportPayload,
  ContentBootstrap,
  CustomAiConfig,
  DialogueSummaryResult,
  DialogueTurnResponse,
  GrammarExercise,
  ReadingStoryResult,
  ThinkingEvalResult,
  WordCard,
  WordContext,
} from '@/shared/types';

export class ApiError extends Error {
  status: number;
  data: unknown;

  constructor(message: string, status: number, data?: unknown) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.data = data;
  }
}

async function requestJson<T>(url: string, init?: RequestInit): Promise<T> {
  const res = await fetch(url, {
    cache: 'no-store',
    ...init,
    headers: {
      ...(init?.body ? { 'Content-Type': 'application/json' } : {}),
      ...init?.headers,
    },
  });
  let data: unknown = null;
  let parseError = false;
  try {
    data = await res.json();
  } catch {
    parseError = true;
  }
  if (!res.ok) {
    const msg =
      data && typeof data === 'object' && 'error' in data && typeof (data as { error: unknown }).error === 'string'
        ? (data as { error: string }).error
        : `HTTP ${res.status}`;
    throw new ApiError(msg, res.status, data);
  }
  if (parseError || data === null) {
    throw new ApiError('Неполный или повреждённый ответ сервера.', res.status);
  }
  return data as T;
}

export function withCustomAiPayload<T extends Record<string, unknown>>(
  body: T,
  customAi: CustomAiConfig | null | undefined
): T & { custom?: Omit<CustomAiConfig, 'enabled'> } {
  if (!customAi?.enabled) return body;
  return {
    ...body,
    custom: {
      format: customAi.format,
      endpoint: customAi.endpoint,
      model: customAi.model,
      key: customAi.key,
    },
  };
}

export interface AccountMeResponse {
  user: AccountUser | null;
  progress: AppState | null;
  progressVersion?: number;
}

export const api = {
  getConfig: () => requestJson<AppConfig>('/api/config'),

  getBootstrap: () => requestJson<ContentBootstrap>('/api/content/bootstrap', { cache: 'default' }),

  getMe: () => requestJson<AccountMeResponse>('/api/account/me'),

  login: (name: string, password: string) =>
    requestJson<AccountMeResponse>('/api/account/login', {
      method: 'POST',
      body: JSON.stringify({ name, password }),
    }),

  register: (name: string, password: string) =>
    requestJson<AccountMeResponse>('/api/account/register', {
      method: 'POST',
      body: JSON.stringify({ name, password }),
    }),

  logout: () =>
    requestJson<{ ok: boolean }>('/api/account/logout', {
      method: 'POST',
      body: '{}',
    }),

  logoutAll: () =>
    requestJson<{ ok: boolean }>('/api/account/logout-all', {
      method: 'POST',
      body: '{}',
    }),

  changePassword: (currentPassword: string, newPassword: string) =>
    requestJson<{ ok: boolean }>('/api/account/password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    }),

  deleteAccount: (password: string) =>
    requestJson<{ ok: boolean }>('/api/account', {
      method: 'DELETE',
      body: JSON.stringify({ password }),
    }),

  saveProgress: (progress: AppState, version?: number, keepalive = false) =>
    requestJson<{ ok: boolean; progressVersion?: number }>('/api/account/progress', {
      method: 'POST',
      keepalive,
      body: JSON.stringify(version !== undefined ? { progress, version } : { progress }),
    }),

  getSettings: () => requestJson<AiSettings>('/api/settings'),

  saveSettings: (payload: {
    model: string;
    keySource?: 'shared' | 'personal';
    apiKey?: string;
    clearPersonalKey?: boolean;
  }) =>
    requestJson<AiSettings>('/api/settings', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),

  testModel: (model: string) =>
    requestJson<GrammarExercise & { quotaCharged?: number | null }>('/api/settings/test', {
      method: 'POST',
      body: JSON.stringify({ model }),
    }),

  generate: (payload: Record<string, unknown>, customAi?: CustomAiConfig | null, signal?: AbortSignal) =>
    requestJson<
      (
        | WordContext
        | GrammarExercise
        | { examples: [string, string, string[]?][] }
        | { cards: WordCard[] | GrammarExercise[] }
        | { card: WordCard }
      ) & {
        quotaCharged?: number | null;
      }
    >('/api/generate', {
      method: 'POST',
      signal,
      body: JSON.stringify(withCustomAiPayload(payload, customAi)),
    }),

  evaluateThinking: (payload: Record<string, unknown>, customAi?: CustomAiConfig | null) =>
    requestJson<ThinkingEvalResult>('/api/thinking/evaluate', {
      method: 'POST',
      body: JSON.stringify(withCustomAiPayload(payload, customAi)),
    }),

  generateThinking: (payload: Record<string, unknown>, customAi?: CustomAiConfig | null) =>
    requestJson<{ items: Record<string, unknown>[]; quotaCharged?: number | null }>('/api/thinking/generate', {
      method: 'POST',
      body: JSON.stringify(withCustomAiPayload(payload, customAi)),
    }),

  dialogueThinking: (payload: Record<string, unknown>, customAi?: CustomAiConfig | null) =>
    requestJson<DialogueTurnResponse | DialogueSummaryResult>('/api/thinking/dialogue', {
      method: 'POST',
      body: JSON.stringify(withCustomAiPayload(payload, customAi)),
    }),

  generateReadingStory: (payload: Record<string, unknown>, customAi?: CustomAiConfig | null) =>
    requestJson<ReadingStoryResult>('/api/reading/story', {
      method: 'POST',
      body: JSON.stringify(withCustomAiPayload(payload, customAi)),
    }),

  reportCard: (payload: CardReportPayload) =>
    requestJson<{ ok: boolean }>('/api/card-report', {
      method: 'POST',
      body: JSON.stringify(payload),
    }),
};
