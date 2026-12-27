import type { GrammarExercise, GrammarTopic, SessionState } from '@/shared/types';
export { GRAMMAR_CONTRASTS } from './contrasts';
export type { GrammarContrastPair } from './contrasts';

export const mixedTopics = 'all-topics';

export type ResolvedGapExercise = GrammarExercise & { topic?: GrammarTopic };

export function currentGap(
  s: SessionState,
  topicsById: Map<string, GrammarTopic>,
  gapBank: Map<string, ResolvedGapExercise>
): ResolvedGapExercise | undefined {
  const id = s.ids[s.pos];
  if (!id) return undefined;
  const generated = s.aiGaps?.[id];
  if (generated) {
    return {
      ...generated,
      id,
      topic: generated.topicId ? topicsById.get(generated.topicId) : undefined,
    };
  }
  return gapBank.get(id);
}
