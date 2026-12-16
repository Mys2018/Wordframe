import type { ModelInfo } from './types';

export const DEFAULT_MODEL = 'deepseek-v4.1-flash-1017';

export const MODELS: ModelInfo[] = [
  { id: DEFAULT_MODEL, label: 'DeepSeek V4.1 Flash', speed: 'fast' },
  { id: 'deepseek-v4.1-flash-1017-fast', label: 'DeepSeek V4.1 Flash Fast', speed: 'fast' },
  { id: 'gpt-6-luna', label: 'GPT-6 Luna', speed: 'fast' },
  { id: 'gpt-6.1-terra', label: 'GPT-6.1 Terra', speed: 'balanced' }
];

export function allowedModel(id: unknown): id is string {
  return typeof id === 'string' && MODELS.some(model => model.id === id);
}
