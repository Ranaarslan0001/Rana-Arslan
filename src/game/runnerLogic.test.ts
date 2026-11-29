import test from 'node:test';
import assert from 'node:assert/strict';
import {
  AD_REWARD_BOARDS,
  AD_REWARD_KEYS,
  BASE_SPEED,
  BOARD_KEY_COST,
  HOVERBOARD_DURATION,
  INITIAL_BOARDS,
  MAX_SPEED,
  buyBoardWithKeys,
  computeEffectiveMultiplier,
  computeReviveKeyCost,
  computeRunSpeed,
  evaluateObstacleInteraction,
  generateTrackChunk,
  getDefaultSaveData,
  getObstacleSpec,
  grantAdReward,
  laneToX,
  loadSaveData,
  persistSaveData,
  tryActivateHoverboard,
  unlockOrSelectCharacter,
} from './runnerLogic';
import {
  ZERO_RUN_MISSION_STATS,
  applyMissionProgress,
  claimMissionReward,
  countMissionSummary,
  createDailyMissions,
  getLocalDateKey,
  normalizeDailyMissions,
} from './missions';
import {
  MAX_LEADERBOARD_ENTRIES,
  recordLeaderboardScore,
} from './leaderboard';
import {
  STREAK_COIN_REWARDS,
  claimDailyLoginReward,
  evaluateLoginStreakStatus,
  getDefaultLoginStreak,
  getPreviousDateKey,
} from './loginStreak';
import { ObstacleEntity } from './types';

function makeSeededRng(seed: number): () => number {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 0x100000000;
  };
}

test('laneToX maps -1, 0, 1 symmetrically', () => {
  assert.equal(laneToX(0), 0);
  assert.equal(laneToX(-1), -laneToX(1));
  assert.ok(laneToX(1) > 2);
});

test('speed ramps smoothly from BASE_SPEED and caps at MAX_SPEED', () => {
  assert.equal(computeRunSpeed(0), BASE_SPEED);
  assert.ok(computeRunSpeed(20) > BASE_SPEED);
  assert.equal(computeRunSpeed(500), MAX_SPEED);
});

test('low barrier hits when standing on ground, clears when jumping', () => {
  const spec = getObstacleSpec('barrier_low');
  const obs: ObstacleEntity = {
    id: 1,
    kind: 'barrier_low',
    lane: 0,
    z: -10,
    ...spec,
  };

  const groundHit = evaluateObstacleInteraction(0, 0, -10, false, obs);
  assert.equal(groundHit.hit, true);

  const jumpClear = evaluateObstacleInteraction(0, 1.0, -10, false, obs);
  assert.equal(jumpClear.hit, false);
});

test('overhead bazaar arch hits when standing, clears when sliding', () => {
  const spec = getObstacleSpec('arch_high');
  const obs: ObstacleEntity = {
    id: 2,
    kind: 'arch_high',
    lane: 0,
    z: -15,
    ...spec,
  };

  const standHit = evaluateObstacleInteraction(0, 0, -15, false, obs);
  assert.equal(standHit.hit, true);

  const slideClear = evaluateObstacleInteraction(0, 0, -15, true, obs);
  assert.equal(slideClear.hit, false);
});

test('ramp truck lets player ascend ramp and run on roof, while hitting front without ramp crashes', () => {
  const rampSpec = getObstacleSpec('ramp_truck');
  const rampTruck: ObstacleEntity = {
    id: 3,
    kind: 'ramp_truck',
    lane: 1,
    z: -20,
    ...rampSpec,
  };

  const x = laneToX(1);
  // Halfway up the front ramp (rampFrontZ = -20 + 3.1 + 3.4 = -13.5, frontZ = -16.9)
  const midRamp = evaluateObstacleInteraction(x, 1.2, -15.2, false, rampTruck);
  assert.equal(midRamp.hit, false);
  assert.ok(midRamp.onTopY !== null && midRamp.onTopY > 0.5);

  // Running on roof at height 2.65
  const onRoof = evaluateObstacleInteraction(x, 2.65, -20, false, rampTruck);
  assert.equal(onRoof.hit, false);
  assert.equal(onRoof.onTopY, rampSpec.height);

  // Simulate continuous traversal up the ramp and onto the roof with coarse 20fps steps (dz = 1.5m)
  let simY = 0;
  for (let z = -13.2; z >= -23.0; z -= 1.5) {
    const stepRes = evaluateObstacleInteraction(x, simY, z, false, rampTruck);
    assert.equal(stepRes.hit, false, `Should not crash while ascending ramp_truck at z=${z}`);
    if (stepRes.onTopY !== null) {
      simY = stepRes.onTopY;
    }
  }
  assert.equal(simY, rampSpec.height);

  // Ground-level lane switch straight into ramp_truck cab body still crashes
  const groundBodyHit = evaluateObstacleInteraction(x, 0, -18.5, false, rampTruck);
  assert.equal(groundBodyHit.hit, true);

  // Solid chai truck without ramp hits on ground
  const solidSpec = getObstacleSpec('chai_truck');
  const solidTruck: ObstacleEntity = {
    id: 4,
    kind: 'chai_truck',
    lane: 1,
    z: -20,
    ...solidSpec,
  };
  const crash = evaluateObstacleInteraction(x, 0, -17, false, solidTruck);
  assert.equal(crash.hit, true);
});

test('adjacent lane passage triggers nearMiss without crashing', () => {
  const spec = getObstacleSpec('rickshaw');
  const obs: ObstacleEntity = {
    id: 5,
    kind: 'rickshaw',
    lane: 0,
    z: -10,
    ...spec,
  };

  const adjacent = evaluateObstacleInteraction(laneToX(1), 0, -10, false, obs);
  assert.equal(adjacent.hit, false);
  assert.equal(adjacent.nearMiss, true);
});

test('generated chunks always leave at least one survivable lane per row', () => {
  const rng = makeSeededRng(42);
  const ids = { nextId: 1 };

  for (let c = 0; c < 40; c++) {
    const chunk = generateTrackChunk(-30 - c * 45, Math.min(1, c / 30), ids, rng);
    // Group obstacles by approximate row Z
    const rows = new Map<number, ObstacleEntity[]>();
    for (const o of chunk.obstacles) {
      const key = Math.round(o.z);
      const list = rows.get(key) ?? [];
      list.push(o);
      rows.set(key, list);
    }

    for (const [, rowObs] of rows) {
      const solidLanes = new Set(
        rowObs
          .filter((o) => o.kind === 'rickshaw' || o.kind === 'chai_truck' || o.kind === 'ramp_truck')
          .map((o) => o.lane)
      );
      assert.ok(solidLanes.size < 3, 'Never block all 3 lanes with impassable solid vehicles');
    }
  }
});

test('multiplier, revive cost, and character unlock progression work accurately', () => {
  assert.equal(
    computeEffectiveMultiplier({ magnet: 0, multiplier: 0, jetpack: 0, sneakers: 0 }),
    1
  );
  assert.equal(
    computeEffectiveMultiplier({ magnet: 0, multiplier: 5, jetpack: 0, sneakers: 0 }),
    2
  );
  assert.equal(computeReviveKeyCost(0), 1);
  assert.equal(computeReviveKeyCost(1), 2);
  assert.equal(computeReviveKeyCost(5), 4);

  let save = getDefaultSaveData();
  save.totalCoins = 200;
  const failBabu = unlockOrSelectCharacter(save, 'babu');
  assert.equal(failBabu.ok, false);

  const buyMaya = unlockOrSelectCharacter(save, 'maya');
  assert.equal(buyMaya.ok, true);
  assert.equal(buyMaya.save.selectedCharacter, 'maya');
  assert.equal(buyMaya.save.totalCoins, 50);
  assert.ok(buyMaya.save.unlockedCharacters.includes('maya'));
});

test('save data persists and loads cleanly', () => {
  const mem = new Map<string, string>();
  const mockStorage = {
    getItem: (k: string) => mem.get(k) ?? null,
    setItem: (k: string, v: string) => {
      mem.set(k, v);
    },
    removeItem: (k: string) => {
      mem.delete(k);
    },
    clear: () => mem.clear(),
    key: () => null,
    length: 0,
  } as unknown as Storage;

  const custom = {
    bestScore: 4250,
    totalCoins: 180,
    keys: 5,
    boards: 7,
    unlockedCharacters: ['ubaid', 'zain', 'maya'] as ('ubaid' | 'zain' | 'maya' | 'babu')[],
    selectedCharacter: 'maya' as const,
    muted: true,
    dailyMissions: createDailyMissions(getLocalDateKey()),
    highScores: [
      {
        id: 'r1',
        score: 4250,
        distance: 900,
        runCoins: 120,
        characterId: 'maya' as const,
        dateKey: '2026-11-28',
      },
    ],
    loginStreak: {
      streakCount: 3,
      lastClaimDateKey: '2026-11-28',
    },
  };
  persistSaveData(custom, mockStorage);
  const loaded = loadSaveData(mockStorage);
  assert.deepEqual(loaded, custom);
});

test('hoverboard starts with 10 boards, buys 1 for 3 keys, grants ad rewards, and blocks when empty', () => {
  const defaults = getDefaultSaveData();
  assert.equal(defaults.boards, INITIAL_BOARDS);
  assert.equal(defaults.boards, 10);

  const ready = tryActivateHoverboard(0, 0, defaults.boards);
  assert.equal(ready.activated, true);
  assert.equal(ready.boardRemaining, HOVERBOARD_DURATION);

  const empty = tryActivateHoverboard(0, 0, 0);
  assert.equal(empty.activated, false);

  const alreadyActive = tryActivateHoverboard(8.5, 0, 5);
  assert.equal(alreadyActive.activated, false);

  const cooling = tryActivateHoverboard(0, 2.3, 5);
  assert.equal(cooling.activated, false);

  // Buying 1 board costs 3 keys
  const bought = buyBoardWithKeys({ ...defaults, keys: BOARD_KEY_COST, boards: 0 });
  assert.equal(bought.ok, true);
  assert.equal(bought.save.keys, 0);
  assert.equal(bought.save.boards, 1);

  const failBuy = buyBoardWithKeys(bought.save);
  assert.equal(failBuy.ok, false);

  // Ad rewards
  const afterBoardAd = grantAdReward(bought.save, 'board');
  assert.equal(afterBoardAd.boards, 1 + AD_REWARD_BOARDS);
  const afterKeysAd = grantAdReward(afterBoardAd, 'keys');
  assert.equal(afterKeysAd.keys, AD_REWARD_KEYS);
});

test('daily missions track single-run and cumulative goals, grant key/coin rewards, and reset on new day', () => {
  const day0 = createDailyMissions('2026-11-28');
  assert.equal(day0.missions.length, 3);
  assert.equal(day0.missions[0].id, 'coins_500_run');
  assert.equal(day0.missions[1].id, 'boards_3');

  // Run 1: 220 coins, 2 hoverboards, 10 jumps
  const run1End = {
    ...ZERO_RUN_MISSION_STATS,
    runCoins: 220,
    boardsUsed: 2,
    jumps: 10,
  };
  const step1 = applyMissionProgress(day0, ZERO_RUN_MISSION_STATS, run1End);
  assert.equal(step1.changed, true);
  assert.equal(step1.state.missions[0].progress, 220);
  assert.equal(step1.state.missions[1].progress, 2);
  assert.equal(step1.state.missions[2].progress, 10);
  assert.equal(step1.newlyCompleted.length, 0);

  // Run 2 starts fresh: 100 coins (does not overwrite 220 best single run), +1 hoverboard (completes 3!), +5 jumps (completes 15!)
  const run2Mid = {
    ...ZERO_RUN_MISSION_STATS,
    runCoins: 100,
    boardsUsed: 1,
    jumps: 5,
  };
  const step2 = applyMissionProgress(step1.state, ZERO_RUN_MISSION_STATS, run2Mid);
  assert.equal(step2.changed, true);
  assert.equal(step2.state.missions[0].progress, 220); // single-run retains best 220
  assert.equal(step2.state.missions[1].progress, 3);
  assert.equal(step2.state.missions[2].progress, 15);
  assert.equal(step2.newlyCompleted.length, 2);

  // Run 2 hits 520 coins -> completes single-run 500 coin mission (capped at 500)
  const step3 = applyMissionProgress(step2.state, run2Mid, { ...run2Mid, runCoins: 520 });
  assert.equal(step3.state.missions[0].progress, 500);
  assert.equal(step3.newlyCompleted.length, 1);

  const summaryBeforeClaim = countMissionSummary(step3.state);
  assert.equal(summaryBeforeClaim.completed, 3);
  assert.equal(summaryBeforeClaim.claimable, 3);

  // Claim key reward & coin reward
  let save = { ...getDefaultSaveData(), dailyMissions: step3.state };
  const startKeys = save.keys;
  const startCoins = save.totalCoins;

  const claimCoinsMission = claimMissionReward(save, 'coins_500_run');
  assert.equal(claimCoinsMission.ok, true);
  assert.equal(claimCoinsMission.save.keys, startKeys + 3);

  // Cannot double-claim
  const doubleClaim = claimMissionReward(claimCoinsMission.save, 'coins_500_run');
  assert.equal(doubleClaim.ok, false);

  const claimBoardMission = claimMissionReward(claimCoinsMission.save, 'boards_3');
  assert.equal(claimBoardMission.ok, true);
  assert.equal(claimBoardMission.save.totalCoins, startCoins + 250);

  // Date rollover produces a fresh mission slate for the new day
  const nextDay = normalizeDailyMissions(claimBoardMission.save.dailyMissions, '2026-11-29');
  assert.equal(nextDay.dateKey, '2026-11-29');
  assert.notEqual(nextDay.missions[0].id, 'coins_500_run');
  assert.equal(nextDay.missions[0].progress, 0);
  assert.equal(nextDay.missions[0].claimed, false);
});

test('local leaderboard keeps top 5 scores sorted descending', () => {
  let entries = getDefaultSaveData().highScores;
  assert.equal(entries.length, 0);

  const scores = [150, 900, 420, 1200, 310, 80, 750];
  for (const s of scores) {
    entries = recordLeaderboardScore(entries, {
      score: s,
      distance: Math.floor(s / 3),
      runCoins: Math.floor(s / 10),
      characterId: 'ubaid',
      dateKey: '2026-11-29',
    }).entries;
  }

  assert.equal(entries.length, MAX_LEADERBOARD_ENTRIES);
  assert.deepEqual(
    entries.map((e) => e.score),
    [1200, 900, 750, 420, 310]
  );

  // Score lower than #5 does not displace Top 5
  const belowTop5 = recordLeaderboardScore(entries, {
    score: 50,
    distance: 20,
    runCoins: 2,
    characterId: 'zain',
    dateKey: '2026-11-29',
  });
  assert.equal(belowTop5.rank, null);
  assert.equal(belowTop5.entries.length, 5);
});

test('daily login streak escalates coins on consecutive days, blocks double-claim, and resets when missed', () => {
  assert.equal(getPreviousDateKey('2026-11-29'), '2026-11-28');
  assert.equal(getPreviousDateKey('2026-03-01'), '2026-02-28');

  let save = getDefaultSaveData();
  save.loginStreak = getDefaultLoginStreak();

  // Day 1 claim (+50 coins)
  const day1Status = evaluateLoginStreakStatus(save.loginStreak, '2026-11-28');
  assert.equal(day1Status.canClaimToday, true);
  assert.equal(day1Status.activeStreakDay, 1);
  assert.equal(day1Status.todayRewardCoins, STREAK_COIN_REWARDS[0]);

  const claim1 = claimDailyLoginReward(save, '2026-11-28');
  assert.equal(claim1.ok, true);
  assert.equal(claim1.rewardCoins, 50);
  assert.equal(claim1.save.totalCoins, 50);
  assert.equal(claim1.save.loginStreak.streakCount, 1);

  // Cannot double-claim same day
  const doubleClaim = claimDailyLoginReward(claim1.save, '2026-11-28');
  assert.equal(doubleClaim.ok, false);

  // Consecutive Day 2 (+100 coins) & Day 3 (+150 coins)
  const claim2 = claimDailyLoginReward(claim1.save, '2026-11-29');
  assert.equal(claim2.ok, true);
  assert.equal(claim2.streakDay, 2);
  assert.equal(claim2.rewardCoins, 100);
  assert.equal(claim2.save.totalCoins, 150);

  const claim3 = claimDailyLoginReward(claim2.save, '2026-11-30');
  assert.equal(claim3.ok, true);
  assert.equal(claim3.streakDay, 3);
  assert.equal(claim3.rewardCoins, 150);
  assert.equal(claim3.save.totalCoins, 300);

  // Skipping a day (2026-12-02) resets streak back to Day 1 (+50 coins)
  const skippedStatus = evaluateLoginStreakStatus(claim3.save.loginStreak, '2026-12-02');
  assert.equal(skippedStatus.canClaimToday, true);
  assert.equal(skippedStatus.activeStreakDay, 1);
  assert.equal(skippedStatus.todayRewardCoins, 50);
});
