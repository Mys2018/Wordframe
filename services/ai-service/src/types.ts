export interface ModelInfo {
  id: string;
  label: string;
  speed: 'fast' | 'balanced';
}

export interface CardContext {
  sentence: string;
  translation: string;
}

export interface Card {
  id: string;
  word: string;
  right: string;
  sentence: string;
  translation: string;
  level: string;
  part?: string;
  collection?: string;
  phrasal?: boolean;
  contexts?: CardContext[];
}

export interface GrammarExercise {
  sentence: string;
  [key: string]: unknown;
}

export interface GrammarTopic {
  id: string;
  title: string;
  level: string;
  rule: string;
  examples: unknown[];
  exercises: GrammarExercise[];
}

export interface GenerationSpec<T = unknown> {
  instruction: string;
  input: Record<string, unknown>;
  count?: number;
  validate(data: unknown): T | undefined;
}

export interface ParsedCustomConfig {
  url: URL;
  format: 'openai' | 'anthropic';
  model: string;
  key: string;
}

export interface SessionUser {
  id: number | string;
  name?: string;
}

export interface AiSettings {
  source: 'shared' | 'personal';
  key: string | null;
  model: string | null;
}

export interface QuotaResult {
  limit?: number;
  remaining: number;
  resetsAt?: number | null;
  allowed: boolean;
}

export interface ContentProvider {
  getCards(): Promise<Map<string, Card>>;
  getTopics(): Promise<Map<string, GrammarTopic>>;
}

export interface AuthClient {
  getSession(cookieHeader?: string): Promise<SessionUser | null>;
  getAiSettings(userId: number | string): Promise<AiSettings>;
  saveAiSettings(
    userId: number | string,
    payload: { source: 'shared' | 'personal'; apiKey?: string; model: string; clearPersonalKey?: boolean }
  ): Promise<void>;
  getQuota(userId: number | string): Promise<QuotaResult>;
  consumeQuota(userId: number | string, amount: number): Promise<QuotaResult>;
  refundQuota?(userId: number | string, amount: number): Promise<QuotaResult>;
}

export interface UpstreamResponse {
  ok: boolean;
  status: number;
  json(): Promise<unknown>;
}

export interface UpstreamRequestOptions {
  method: string;
  redirect?: 'error' | 'follow' | 'manual';
  signal: AbortSignal;
  headers: Record<string, string>;
  body: string;
}

export type UpstreamRequestFn = (
  url: string | URL,
  options: UpstreamRequestOptions
) => Promise<UpstreamResponse>;
