import type { AppState, ThinkingMode, WordCard, WordRecord } from '@/shared/types';

function mergeCardsById(primary: WordCard[], secondary: WordCard[], cap: number): WordCard[] {
  const map = new Map<string, WordCard>();
  for (const card of secondary) {
    if (card?.id) map.set(card.id, card);
  }
  for (const card of primary) {
    if (card?.id) map.set(card.id, card);
  }
  return [...map.values()].slice(0, cap);
}

export function mergeAppStates(local: AppState, remote: AppState): AppState {
  const records: Record<string, WordRecord> = { ...remote.records };
  for (const [id, rec] of Object.entries(local.records)) {
    const other = records[id];
    if (!other) {
      records[id] = rec;
    } else {
      const winner = (rec.n || 0) >= (other.n || 0) ? rec : other;
      records[id] = {
        ...winner,
        n: Math.max(rec.n || 0, other.n || 0),
        ok: Math.max(rec.ok || 0, other.ok || 0),
        reviewStage: Math.max(rec.reviewStage || 0, other.reviewStage || 0),
        reviewDue: Math.max(rec.reviewDue || 0, other.reviewDue || 0),
      };
    }
  }

  const days: Record<string, number> = { ...remote.days };
  for (const [d, count] of Object.entries(local.days)) {
    days[d] = Math.max(days[d] || 0, count || 0);
  }

  const saved = [...new Set([...(local.saved || []), ...(remote.saved || [])])];
  const customCards = mergeCardsById(local.customCards || [], remote.customCards || [], 300);
  const aiCards = mergeCardsById(local.aiCards || [], remote.aiCards || [], 800);

  const thinkingDone: Record<string, number> = { ...(remote.thinkingDone || {}) };
  for (const [id, score] of Object.entries(local.thinkingDone || {})) {
    thinkingDone[id] = Math.max(thinkingDone[id] || 0, score || 0);
  }

  const wordTags: Record<string, string[]> = { ...(remote.wordTags || {}) };
  for (const [id, tags] of Object.entries(local.wordTags || {})) {
    wordTags[id] = [...new Set([...(wordTags[id] || []), ...tags])].slice(0, 5);
  }

  const unlockedAchievements = [
    ...new Set([...(remote.unlockedAchievements || []), ...(local.unlockedAchievements || [])]),
  ];

  const thinkingAiItems: AppState['thinkingAiItems'] = {
    en2en: [],
    situation: [],
    frame: [],
  };
  for (const mode of ['en2en', 'situation', 'frame'] as ThinkingMode[]) {
    const map = new Map<string, AppState['thinkingAiItems'][ThinkingMode][number]>();
    for (const item of remote.thinkingAiItems?.[mode] || []) {
      if (item?.id) map.set(item.id, item);
    }
    for (const item of local.thinkingAiItems?.[mode] || []) {
      if (item?.id) map.set(item.id, item);
    }
    thinkingAiItems[mode] = [...map.values()].slice(-60);
  }

  const customAliases: Record<string, string[]> = { ...(remote.customAliases || {}) };
  for (const [k, vals] of Object.entries(local.customAliases || {})) {
    customAliases[k] = [...new Set([...(customAliases[k] || []), ...vals])].slice(-8);
  }

  return {
    ...remote,
    ...local,
    records,
    days,
    saved,
    customCards,
    aiCards,
    customAliases,
    wordTags,
    thinkingDone,
    thinkingAiItems,
    unlockedAchievements,
    xp: Math.max(local.xp || 0, remote.xp || 0),
    bestCombo: Math.max(local.bestCombo || 0, remote.bestCombo || 0),
  };
}
