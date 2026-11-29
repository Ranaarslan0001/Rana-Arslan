import {
  DailyMissionItem,
  DailyMissionsState,
  PlayerSaveData,
  RunMissionStats,
} from './types';

export const ZERO_RUN_MISSION_STATS: RunMissionStats = {
  runCoins: 0,
  distance: 0,
  score: 0,
  boardsUsed: 0,
  jumps: 0,
  slides: 0,
  nearMisses: 0,
  powerups: 0,
};

type MissionTemplate = Omit<DailyMissionItem, 'progress' | 'claimed'>;

const DAILY_MISSION_SETS: readonly (readonly MissionTemplate[])[] = [
  [
    {
      id: 'coins_500_run',
      title: 'Collect 500 coins in one run',
      metric: 'coins_in_run',
      target: 500,
      rewardKind: 'keys',
      rewardAmount: 3,
    },
    {
      id: 'boards_3',
      title: 'Use 3 hoverboards',
      metric: 'boards_used',
      target: 3,
      rewardKind: 'coins',
      rewardAmount: 250,
    },
    {
      id: 'jumps_15',
      title: 'Jump 15 times',
      metric: 'jumps',
      target: 15,
      rewardKind: 'keys',
      rewardAmount: 2,
    },
  ],
  [
    {
      id: 'distance_450_run',
      title: 'Dash 450m in one run',
      metric: 'distance_in_run',
      target: 450,
      rewardKind: 'coins',
      rewardAmount: 300,
    },
    {
      id: 'slides_10',
      title: 'Slide 10 times',
      metric: 'slides',
      target: 10,
      rewardKind: 'keys',
      rewardAmount: 2,
    },
    {
      id: 'powerups_3',
      title: 'Grab 3 street powerups',
      metric: 'powerups',
      target: 3,
      rewardKind: 'coins',
      rewardAmount: 200,
    },
  ],
  [
    {
      id: 'score_1500_run',
      title: 'Score 1,500 points in one run',
      metric: 'score_in_run',
      target: 1500,
      rewardKind: 'keys',
      rewardAmount: 3,
    },
    {
      id: 'coins_300_total',
      title: 'Collect 300 total coins',
      metric: 'coins_total',
      target: 300,
      rewardKind: 'keys',
      rewardAmount: 2,
    },
    {
      id: 'near_miss_5',
      title: 'Pull off 5 near misses',
      metric: 'near_misses',
      target: 5,
      rewardKind: 'coins',
      rewardAmount: 250,
    },
  ],
  [
    {
      id: 'coins_500_run_b',
      title: 'Collect 500 coins in one run',
      metric: 'coins_in_run',
      target: 500,
      rewardKind: 'keys',
      rewardAmount: 3,
    },
    {
      id: 'boards_3_b',
      title: 'Use 3 hoverboards',
      metric: 'boards_used',
      target: 3,
      rewardKind: 'keys',
      rewardAmount: 2,
    },
    {
      id: 'powerups_4',
      title: 'Grab 4 street powerups',
      metric: 'powerups',
      target: 4,
      rewardKind: 'coins',
      rewardAmount: 300,
    },
  ],
];

const ANCHOR_DATE_UTC = Date.UTC(2026, 10, 28); // 2026-11-28 -> Set 0

export function getLocalDateKey(now: Date = new Date()): string {
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getSetIndexForDate(dateKey: string): number {
  const parts = dateKey.split('-').map(Number);
  if (parts.length !== 3 || parts.some((n) => !Number.isFinite(n))) {
    return 0;
  }
  const [y, m, d] = parts;
  const targetUtc = Date.UTC(y, m - 1, d);
  const diffDays = Math.round((targetUtc - ANCHOR_DATE_UTC) / 86400000);
  const len = DAILY_MISSION_SETS.length;
  return ((diffDays % len) + len) % len;
}

export function createDailyMissions(dateKey: string = getLocalDateKey()): DailyMissionsState {
  const templates = DAILY_MISSION_SETS[getSetIndexForDate(dateKey)];
  return {
    dateKey,
    missions: templates.map((t) => ({
      ...t,
      progress: 0,
      claimed: false,
    })),
  };
}

export function normalizeDailyMissions(
  existing: DailyMissionsState | undefined,
  dateKey: string = getLocalDateKey()
): DailyMissionsState {
  if (
    !existing ||
    existing.dateKey !== dateKey ||
    !Array.isArray(existing.missions) ||
    existing.missions.length === 0
  ) {
    return createDailyMissions(dateKey);
  }

  const fresh = createDailyMissions(dateKey);
  const byId = new Map(existing.missions.map((m) => [m.id, m]));
  return {
    dateKey,
    missions: fresh.missions.map((template) => {
      const saved = byId.get(template.id);
      if (!saved) return template;
      const progress =
        typeof saved.progress === 'number' && saved.progress >= 0
          ? Math.min(template.target, Math.floor(saved.progress))
          : 0;
      return {
        ...template,
        progress,
        claimed: Boolean(saved.claimed),
      };
    }),
  };
}

export function applyMissionProgress(
  state: DailyMissionsState,
  prevStats: RunMissionStats,
  nextStats: RunMissionStats
): {
  state: DailyMissionsState;
  changed: boolean;
  newlyCompleted: DailyMissionItem[];
} {
  let changed = false;
  const newlyCompleted: DailyMissionItem[] = [];

  const nextMissions = state.missions.map((m) => {
    if (m.claimed || m.progress >= m.target) {
      return m;
    }

    let nextProgress = m.progress;
    switch (m.metric) {
      case 'coins_in_run':
        nextProgress = Math.max(m.progress, nextStats.runCoins);
        break;
      case 'distance_in_run':
        nextProgress = Math.max(m.progress, nextStats.distance);
        break;
      case 'score_in_run':
        nextProgress = Math.max(m.progress, nextStats.score);
        break;
      case 'boards_used':
        nextProgress = m.progress + Math.max(0, nextStats.boardsUsed - prevStats.boardsUsed);
        break;
      case 'coins_total':
        nextProgress = m.progress + Math.max(0, nextStats.runCoins - prevStats.runCoins);
        break;
      case 'jumps':
        nextProgress = m.progress + Math.max(0, nextStats.jumps - prevStats.jumps);
        break;
      case 'slides':
        nextProgress = m.progress + Math.max(0, nextStats.slides - prevStats.slides);
        break;
      case 'near_misses':
        nextProgress = m.progress + Math.max(0, nextStats.nearMisses - prevStats.nearMisses);
        break;
      case 'powerups':
        nextProgress = m.progress + Math.max(0, nextStats.powerups - prevStats.powerups);
        break;
    }

    nextProgress = Math.min(m.target, Math.floor(nextProgress));
    if (nextProgress === m.progress) {
      return m;
    }

    changed = true;
    const updated: DailyMissionItem = { ...m, progress: nextProgress };
    if (nextProgress >= m.target) {
      newlyCompleted.push(updated);
    }
    return updated;
  });

  if (!changed) {
    return { state, changed: false, newlyCompleted };
  }

  return {
    state: {
      ...state,
      missions: nextMissions,
    },
    changed: true,
    newlyCompleted,
  };
}

export function claimMissionReward(
  save: PlayerSaveData,
  missionId: string
): {
  ok: boolean;
  save: PlayerSaveData;
  mission?: DailyMissionItem;
  reason?: string;
} {
  const target = save.dailyMissions.missions.find((m) => m.id === missionId);
  if (!target) {
    return { ok: false, save, reason: 'Mission not found' };
  }
  if (target.claimed) {
    return { ok: false, save, reason: 'Reward already claimed' };
  }
  if (target.progress < target.target) {
    return { ok: false, save, reason: 'Mission not completed yet' };
  }

  const nextMissions = save.dailyMissions.missions.map((m) =>
    m.id === missionId ? { ...m, claimed: true } : m
  );

  return {
    ok: true,
    mission: { ...target, claimed: true },
    save: {
      ...save,
      keys: target.rewardKind === 'keys' ? save.keys + target.rewardAmount : save.keys,
      totalCoins:
        target.rewardKind === 'coins' ? save.totalCoins + target.rewardAmount : save.totalCoins,
      dailyMissions: {
        ...save.dailyMissions,
        missions: nextMissions,
      },
    },
  };
}

export function countMissionSummary(state: DailyMissionsState): {
  completed: number;
  claimable: number;
  claimed: number;
  total: number;
} {
  let completed = 0;
  let claimable = 0;
  let claimed = 0;
  for (const m of state.missions) {
    if (m.progress >= m.target) completed++;
    if (m.progress >= m.target && !m.claimed) claimable++;
    if (m.claimed) claimed++;
  }
  return {
    completed,
    claimable,
    claimed,
    total: state.missions.length,
  };
}
