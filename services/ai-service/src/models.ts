import type { ModelInfo } from './types';

export const DEFAULT_MODEL = 'gpt-6-luna';

export const MODELS: ModelInfo[] = [
  { id: DEFAULT_MODEL, label: 'GPT-6 Luna', speed: 'fast' },
  { id: 'gpt-6.1-terra', label: 'GPT-6.1 Terra', speed: 'balanced' },
  { id: 'deepseek-v4.1-flash-1017', label: 'DeepSeek V4.1 Flash', speed: 'fast' },
  { id: 'deepseek-v4.1-flash-1017-fast', label: 'DeepSeek V4.1 Flash Fast', speed: 'fast' }
];

export function allowedModel(id: unknown): id is string {
  return typeof id === 'string' && MODELS.some(model => model.id === id);
}
