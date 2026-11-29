import { CharacterId, LeaderboardEntry } from './types';

export const MAX_LEADERBOARD_ENTRIES = 5;

function isValidCharacterId(id: unknown): id is CharacterId {
  return id === 'ubaid' || id === 'zain' || id === 'maya' || id === 'babu';
}

export function normalizeLeaderboard(raw: unknown): LeaderboardEntry[] {
  if (!Array.isArray(raw)) return [];
  const valid: LeaderboardEntry[] = [];
  for (let i = 0; i < raw.length; i++) {
    const item = raw[i] as Partial<LeaderboardEntry> | null | undefined;
    if (!item || typeof item.score !== 'number' || item.score <= 0) continue;
    valid.push({
      id: typeof item.id === 'string' && item.id.length > 0 ? item.id : `run_${i}_${Math.floor(item.score)}`,
      score: Math.floor(item.score),
      distance: typeof item.distance === 'number' && item.distance >= 0 ? Math.floor(item.distance) : 0,
      runCoins: typeof item.runCoins === 'number' && item.runCoins >= 0 ? Math.floor(item.runCoins) : 0,
      characterId: isValidCharacterId(item.characterId) ? item.characterId : 'ubaid',
      dateKey: typeof item.dateKey === 'string' && item.dateKey.length > 0 ? item.dateKey : '',
    });
  }

  valid.sort((a, b) => (b.score !== a.score ? b.score - a.score : b.distance - a.distance));
  return valid.slice(0, MAX_LEADERBOARD_ENTRIES);
}

export function recordLeaderboardScore(
  entries: LeaderboardEntry[],
  candidate: Omit<LeaderboardEntry, 'id'>
): { entries: LeaderboardEntry[]; rank: number | null } {
  const cleanScore = Math.floor(candidate.score);
  if (cleanScore <= 0) {
    return { entries: normalizeLeaderboard(entries), rank: null };
  }

  const newId = `run_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
  const nextEntry: LeaderboardEntry = {
    id: newId,
    score: cleanScore,
    distance: Math.max(0, Math.floor(candidate.distance)),
    runCoins: Math.max(0, Math.floor(candidate.runCoins)),
    characterId: isValidCharacterId(candidate.characterId) ? candidate.characterId : 'ubaid',
    dateKey: candidate.dateKey,
  };

  const combined = [...normalizeLeaderboard(entries), nextEntry].sort((a, b) =>
    b.score !== a.score ? b.score - a.score : b.distance - a.distance
  );
  const top = combined.slice(0, MAX_LEADERBOARD_ENTRIES);
  const idx = top.findIndex((e) => e.id === newId);

  return {
    entries: top,
    rank: idx >= 0 ? idx + 1 : null,
  };
}
