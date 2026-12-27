import type { AppState, SavedCalque, ThinkingMode, WordCard, WordRecord } from '@/shared/types';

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

function mergeCalques(local: SavedCalque[] = [], remote: SavedCalque[] = []): SavedCalque[] {
  const map = new Map<string, SavedCalque>();
  for (const item of remote) {
    if (item?.id) map.set(item.id, item);
  }
  for (const item of local) {
    if (!item?.id) continue;
    const prev = map.get(item.id);
    map.set(item.id, prev ? { ...prev, ...item, resolved: Boolean(prev.resolved || item.resolved) } : item);
  }
  return [...map.values()].slice(0, 100);
}

export function mergeAppStates(local: AppState, remote: AppState): AppState {
  const records: Record<string, WordRecord> = { ...remote.records };
  for (const [id, rec] of Object.entries(local.records)) {
    const other = records[id];
    if (!other) {
      records[id] = rec;
    } else {
      const localTs = rec.updatedAt ?? 0;
      const remoteTs = other.updatedAt ?? 0;
      const pickLocal = localTs !== remoteTs ? localTs > remoteTs : (rec.n || 0) >= (other.n || 0);
      const winner = pickLocal ? rec : other;
      // Keep SRS fields (reviewStage, reviewDue, ease, interval) atomically from the newer record
      // so a forgotten word on one device is NOT overwritten by an older high interval.
      records[id] = {
        ...winner,
        n: Math.max(rec.n || 0, other.n || 0),
        ok: Math.min(Math.max(rec.n || 0, other.n || 0), Math.max(rec.ok || 0, other.ok || 0)),
        updatedAt: Math.max(localTs, remoteTs) || undefined,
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
    dialogue: [],
  };
  for (const mode of ['en2en', 'situation', 'frame', 'dialogue'] as ThinkingMode[]) {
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

  const frozenDays = [...new Set([...(remote.frozenDays || []), ...(local.frozenDays || [])])].slice(-60);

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
    savedCalques: mergeCalques(local.savedCalques, remote.savedCalques),
    frozenDays,
    streakFreezes: Math.max(local.streakFreezes || 0, remote.streakFreezes || 0),
    placementDone: Boolean(local.placementDone || remote.placementDone),
    xp: Math.max(local.xp || 0, remote.xp || 0),
    bestCombo: Math.max(local.bestCombo || 0, remote.bestCombo || 0),
  };
}
