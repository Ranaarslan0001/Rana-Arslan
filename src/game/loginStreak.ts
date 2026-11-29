import { getLocalDateKey } from './missions';
import { LoginStreakState, PlayerSaveData } from './types';

export const STREAK_COIN_REWARDS: readonly number[] = [50, 100, 150, 250, 350, 500, 750];

export function getDefaultLoginStreak(): LoginStreakState {
  return {
    streakCount: 0,
    lastClaimDateKey: null,
  };
}

export function normalizeLoginStreak(raw: unknown): LoginStreakState {
  if (!raw || typeof raw !== 'object') {
    return getDefaultLoginStreak();
  }
  const parsed = raw as Partial<LoginStreakState>;
  const streakCount =
    typeof parsed.streakCount === 'number' && parsed.streakCount >= 0
      ? Math.floor(parsed.streakCount)
      : 0;
  const lastClaimDateKey =
    typeof parsed.lastClaimDateKey === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(parsed.lastClaimDateKey)
      ? parsed.lastClaimDateKey
      : null;

  return {
    streakCount: lastClaimDateKey ? streakCount : 0,
    lastClaimDateKey,
  };
}

export function getPreviousDateKey(dateKey: string): string {
  const parts = dateKey.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) {
    return dateKey;
  }
  const [y, m, d] = parts;
  const prev = new Date(Date.UTC(y, m - 1, d - 1));
  const py = prev.getUTCFullYear();
  const pm = String(prev.getUTCMonth() + 1).padStart(2, '0');
  const pd = String(prev.getUTCDate()).padStart(2, '0');
  return `${py}-${pm}-${pd}`;
}

export function getStreakRewardForDay(streakDay: number): number {
  const idx = Math.max(0, Math.min(STREAK_COIN_REWARDS.length - 1, Math.floor(streakDay) - 1));
  return STREAK_COIN_REWARDS[idx];
}

export interface StreakEvaluation {
  canClaimToday: boolean;
  claimedToday: boolean;
  activeStreakDay: number;
  todayRewardCoins: number;
  nextDayRewardCoins: number;
}

export function evaluateLoginStreakStatus(
  streak: LoginStreakState,
  todayKey: string = getLocalDateKey()
): StreakEvaluation {
  if (streak.lastClaimDateKey === todayKey) {
    const activeDay = Math.max(1, streak.streakCount);
    return {
      canClaimToday: false,
      claimedToday: true,
      activeStreakDay: activeDay,
      todayRewardCoins: getStreakRewardForDay(activeDay),
      nextDayRewardCoins: getStreakRewardForDay(activeDay + 1),
    };
  }

  const yesterdayKey = getPreviousDateKey(todayKey);
  const isConsecutive = streak.lastClaimDateKey === yesterdayKey && streak.streakCount > 0;
  const activeDay = isConsecutive ? streak.streakCount + 1 : 1;

  return {
    canClaimToday: true,
    claimedToday: false,
    activeStreakDay: activeDay,
    todayRewardCoins: getStreakRewardForDay(activeDay),
    nextDayRewardCoins: getStreakRewardForDay(activeDay + 1),
  };
}

export function claimDailyLoginReward(
  save: PlayerSaveData,
  todayKey: string = getLocalDateKey()
): {
  ok: boolean;
  save: PlayerSaveData;
  rewardCoins: number;
  streakDay: number;
  reason?: string;
} {
  const status = evaluateLoginStreakStatus(save.loginStreak, todayKey);
  if (!status.canClaimToday) {
    return {
      ok: false,
      save,
      rewardCoins: 0,
      streakDay: status.activeStreakDay,
      reason: 'Today bonus already claimed',
    };
  }

  return {
    ok: true,
    rewardCoins: status.todayRewardCoins,
    streakDay: status.activeStreakDay,
    save: {
      ...save,
      totalCoins: save.totalCoins + status.todayRewardCoins,
      loginStreak: {
        streakCount: status.activeStreakDay,
        lastClaimDateKey: todayKey,
      },
    },
  };
}
