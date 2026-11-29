import {
  ActivePowerups,
  CharacterConfig,
  CharacterId,
  CoinEntity,
  Lane,
  ObstacleEntity,
  ObstacleKind,
  PlayerSaveData,
  PowerupEntity,
  PowerupKind,
} from './types';
import { createDailyMissions, normalizeDailyMissions } from './missions';
import { normalizeLeaderboard } from './leaderboard';
import { getDefaultLoginStreak, normalizeLoginStreak } from './loginStreak';

export const LANE_WIDTH = 2.65;
export const LANES: readonly Lane[] = [-1, 0, 1];

export const BASE_SPEED = 15.5;
export const MAX_SPEED = 36.0;
export const SPEED_ACCEL = 0.24; // m/s per second of run

export const GRAVITY = -36.0;
export const JUMP_VELOCITY = 13.6;
export const SUPER_JUMP_VELOCITY = 17.4;
export const SLIDE_DURATION = 0.72;

export const PLAYER_HALF_WIDTH = 0.42;
export const PLAYER_STAND_HEIGHT = 1.68;
export const PLAYER_SLIDE_HEIGHT = 0.78;
export const PLAYER_HALF_DEPTH = 0.4;

export const POWERUP_DURATIONS: Record<PowerupKind, number> = {
  magnet: 10,
  multiplier: 12,
  jetpack: 6.5,
  sneakers: 11,
};

export const HOVERBOARD_DURATION = 16;
export const HOVERBOARD_COOLDOWN = 4;
export const INITIAL_BOARDS = 10;
export const BOARD_KEY_COST = 3;
export const AD_REWARD_BOARDS = 1;
export const AD_REWARD_KEYS = 2;

export const CHARACTERS: CharacterConfig[] = [
  {
    id: 'ubaid',
    name: 'Ubaid',
    tagline: 'White Lion Boss',
    unlockCoins: 0,
    shirtColor: 0xf8fafc,
    pantsColor: 0xf1f5f9,
    accentColor: 0xffd23f,
    skinColor: 0xf8fafc,
    hatStyle: 'lion_mane',
  },
  {
    id: 'zain',
    name: 'Zain',
    tagline: 'Street Cricket Sprinter',
    unlockCoins: 0,
    shirtColor: 0x16a34a,
    pantsColor: 0x1e293b,
    accentColor: 0xffd23f,
    skinColor: 0xd69e72,
    hatStyle: 'cap',
  },
  {
    id: 'maya',
    name: 'Maya',
    tagline: 'Bazaar Parkour Ace',
    unlockCoins: 150,
    shirtColor: 0xe11d48,
    pantsColor: 0x0f172a,
    accentColor: 0x5be0ff,
    skinColor: 0xdfa87e,
    hatStyle: 'headband',
  },
  {
    id: 'babu',
    name: 'Babu',
    tagline: 'Chai Chowk Legend',
    unlockCoins: 350,
    shirtColor: 0xf59e0b,
    pantsColor: 0x334155,
    accentColor: 0xff5a36,
    skinColor: 0xc98c62,
    hatStyle: 'aviator',
  },
];

export const SAVE_STORAGE_KEY = 'gali_dash_3d_save_v1';

export function getDefaultSaveData(): PlayerSaveData {
  return {
    bestScore: 0,
    totalCoins: 0,
    keys: 3, // Start with 3 cyan keys so players can experience Save Me early
    boards: INITIAL_BOARDS, // Start with 10 skateboards/hoverboards
    unlockedCharacters: ['ubaid', 'zain'],
    selectedCharacter: 'ubaid',
    muted: false,
    dailyMissions: createDailyMissions(),
    highScores: [],
    loginStreak: getDefaultLoginStreak(),
  };
}

export function loadSaveData(storage?: Storage): PlayerSaveData {
  const target = storage ?? (typeof localStorage !== 'undefined' ? localStorage : undefined);
  if (!target) return getDefaultSaveData();
  try {
    const raw = target.getItem(SAVE_STORAGE_KEY);
    if (!raw) return getDefaultSaveData();
    const parsed = JSON.parse(raw) as Partial<PlayerSaveData>;
    const defaults = getDefaultSaveData();
    const unlocked = Array.isArray(parsed.unlockedCharacters)
      ? parsed.unlockedCharacters.filter((id): id is CharacterId =>
          id === 'ubaid' || id === 'zain' || id === 'maya' || id === 'babu'
        )
      : defaults.unlockedCharacters;
    if (!unlocked.includes('zain')) unlocked.push('zain');

    const hadUbaid = unlocked.includes('ubaid');
    if (!hadUbaid) unlocked.unshift('ubaid');

    const selected: CharacterId = !hadUbaid
      ? 'ubaid'
      : parsed.selectedCharacter && unlocked.includes(parsed.selectedCharacter)
      ? parsed.selectedCharacter
      : 'ubaid';

    return {
      bestScore: typeof parsed.bestScore === 'number' && parsed.bestScore >= 0 ? Math.floor(parsed.bestScore) : 0,
      totalCoins: typeof parsed.totalCoins === 'number' && parsed.totalCoins >= 0 ? Math.floor(parsed.totalCoins) : 0,
      keys: typeof parsed.keys === 'number' && parsed.keys >= 0 ? Math.floor(parsed.keys) : defaults.keys,
      boards: typeof parsed.boards === 'number' && parsed.boards >= 0 ? Math.floor(parsed.boards) : defaults.boards,
      unlockedCharacters: unlocked,
      selectedCharacter: selected,
      muted: Boolean(parsed.muted),
      dailyMissions: normalizeDailyMissions(parsed.dailyMissions),
      highScores: normalizeLeaderboard(parsed.highScores),
      loginStreak: normalizeLoginStreak(parsed.loginStreak),
    };
  } catch {
    return getDefaultSaveData();
  }
}

export function persistSaveData(data: PlayerSaveData, storage?: Storage): void {
  const target = storage ?? (typeof localStorage !== 'undefined' ? localStorage : undefined);
  if (!target) return;
  try {
    target.setItem(SAVE_STORAGE_KEY, JSON.stringify(data));
  } catch {
    // Ignore storage quota errors
  }
}

export function unlockOrSelectCharacter(
  save: PlayerSaveData,
  charId: CharacterId
): { ok: boolean; save: PlayerSaveData; reason?: string } {
  const cfg = CHARACTERS.find((c) => c.id === charId);
  if (!cfg) return { ok: false, save, reason: 'Unknown runner' };

  if (save.unlockedCharacters.includes(charId)) {
    return { ok: true, save: { ...save, selectedCharacter: charId } };
  }

  if (save.totalCoins < cfg.unlockCoins) {
    return {
      ok: false,
      save,
      reason: `Need ${cfg.unlockCoins - save.totalCoins} more coins`,
    };
  }

  return {
    ok: true,
    save: {
      ...save,
      totalCoins: save.totalCoins - cfg.unlockCoins,
      unlockedCharacters: [...save.unlockedCharacters, charId],
      selectedCharacter: charId,
    },
  };
}

export function laneToX(lane: Lane): number {
  return lane * LANE_WIDTH;
}

export function clampLane(value: number): Lane {
  if (value <= -1) return -1;
  if (value >= 1) return 1;
  return 0;
}

export function computeRunSpeed(elapsedPlaySeconds: number): number {
  return Math.min(MAX_SPEED, BASE_SPEED + elapsedPlaySeconds * SPEED_ACCEL);
}

export function computeEffectiveMultiplier(active: ActivePowerups): number {
  return active.multiplier > 0 ? 2 : 1;
}

export function getObstacleSpec(kind: ObstacleKind): {
  length: number;
  height: number;
  clearanceBottom: number;
  hasRamp: boolean;
  rampLength: number;
  label: string;
} {
  switch (kind) {
    case 'barrier_low':
      return {
        length: 1.1,
        height: 1.05,
        clearanceBottom: 0,
        hasRamp: false,
        rampLength: 0,
        label: 'Fruit Crate Barricade',
      };
    case 'arch_high':
      return {
        length: 1.2,
        height: 2.95,
        clearanceBottom: 1.05,
        hasRamp: false,
        rampLength: 0,
        label: 'Bazaar Overhead Sign',
      };
    case 'rickshaw':
      return {
        length: 3.1,
        height: 2.05,
        clearanceBottom: 0,
        hasRamp: false,
        rampLength: 0,
        label: 'Auto-Rickshaw',
      };
    case 'chai_truck':
      return {
        length: 6.2,
        height: 2.95,
        clearanceBottom: 0,
        hasRamp: false,
        rampLength: 0,
        label: 'Street Truck',
      };
    case 'ramp_truck':
      return {
        length: 6.2,
        height: 2.65,
        clearanceBottom: 0,
        hasRamp: true,
        rampLength: 3.4,
        label: 'Street Cargo Truck',
      };
  }
}

export interface CollisionCheckResult {
  hit: boolean;
  onTopY: number | null;
  nearMiss: boolean;
  causeLabel: string;
}

/**
 * Evaluate player vs obstacle collision in world coordinates.
 * Player travels toward -Z (so front of obstacle facing player is at +Z edge: obs.z + length/2).
 */
export function evaluateObstacleInteraction(
  playerX: number,
  playerY: number,
  playerZ: number,
  isSliding: boolean,
  obs: ObstacleEntity
): CollisionCheckResult {
  const obsX = laneToX(obs.lane);
  const dx = Math.abs(playerX - obsX);
  const laneOverlapX = dx < (LANE_WIDTH * 0.36 + PLAYER_HALF_WIDTH);

  const obsFrontZ = obs.z + obs.length * 0.5; // closer to camera/player approach
  const obsBackZ = obs.z - obs.length * 0.5;  // further down-track (-Z)
  const rampFrontZ = obsFrontZ + obs.rampLength;

  const playerTop = playerY + (isSliding ? PLAYER_SLIDE_HEIGHT : PLAYER_STAND_HEIGHT);
  const playerFrontZ = playerZ - PLAYER_HALF_DEPTH;
  const playerBackZ = playerZ + PLAYER_HALF_DEPTH;

  // Check if player is on the wooden ramp leading onto a ramp_truck
  if (obs.hasRamp && laneOverlapX && playerZ <= rampFrontZ && playerZ >= obsFrontZ) {
    const t = Math.max(0, Math.min(1, (rampFrontZ - playerZ) / obs.rampLength));
    const rampSurfaceY = t * obs.height;
    if (playerY >= rampSurfaceY - 1.25) {
      return {
        hit: false,
        onTopY: rampSurfaceY,
        nearMiss: false,
        causeLabel: '',
      };
    }
  }

  // Check Z overlap with obstacle body
  const zOverlap = playerFrontZ < obsFrontZ && playerBackZ > obsBackZ;
  if (!zOverlap) {
    return { hit: false, onTopY: null, nearMiss: false, causeLabel: '' };
  }

  // Near-miss check if in adjacent lane or mid-dodge passing beside obstacle
  if (!laneOverlapX) {
    const near = dx < LANE_WIDTH * 1.05 && playerY < obs.height;
    return { hit: false, onTopY: null, nearMiss: near, causeLabel: '' };
  }

  // Player is in the obstacle's lane and Z bounds: check vertical clearance!
  // 1) Can stand on top of trucks/rickshaws if high enough (extra front-edge forgiveness when stepping off a ramp_truck ramp)
  const roofMargin =
    obs.kind === 'ramp_truck' && playerZ >= obsFrontZ - 1.8 ? 1.25 : 0.45;
  if ((obs.kind === 'ramp_truck' || obs.kind === 'chai_truck' || obs.kind === 'rickshaw') && playerY >= obs.height - roofMargin) {
    return {
      hit: false,
      onTopY: obs.height,
      nearMiss: false,
      causeLabel: '',
    };
  }

  // 2) Overhead slideable arch: cleared if playerTop <= clearanceBottom OR player jumped completely over height
  if (obs.clearanceBottom > 0) {
    if (playerTop <= obs.clearanceBottom || playerY >= obs.height - 0.15) {
      return { hit: false, onTopY: null, nearMiss: false, causeLabel: '' };
    }
    return {
      hit: true,
      onTopY: null,
      nearMiss: false,
      causeLabel: getObstacleSpec(obs.kind).label,
    };
  }

  // 3) Ground obstacle: cleared if player feet >= obs.height - small forgiveness margin
  if (playerY >= obs.height - 0.22) {
    return { hit: false, onTopY: null, nearMiss: false, causeLabel: '' };
  }

  return {
    hit: true,
    onTopY: null,
    nearMiss: false,
    causeLabel: getObstacleSpec(obs.kind).label,
  };
}

export interface GeneratedChunk {
  obstacles: ObstacleEntity[];
  coins: CoinEntity[];
  powerups: PowerupEntity[];
  nextStartZ: number;
}

export interface ChunkGeneratorIds {
  nextId: number;
}

/**
 * Deterministic-friendly fair chunk generator.
 * Guarantees at least 1 safe lane (either completely open, jumpable, or slideable) on every row!
 */
export function generateTrackChunk(
  startZ: number,
  difficulty01: number,
  ids: ChunkGeneratorIds,
  rng: () => number = Math.random
): GeneratedChunk {
  const obstacles: ObstacleEntity[] = [];
  const coins: CoinEntity[] = [];
  const powerups: PowerupEntity[] = [];

  const rows = 2;
  const rowSpacing = Math.max(18, 25 - difficulty01 * 5.5);
  let cursorZ = startZ;

  for (let r = 0; r < rows; r++) {
    const safeLaneIndex = Math.floor(rng() * 3);
    const safeLane = LANES[safeLaneIndex];

    // Pick pattern for this row
    const roll = rng();

    // Decide how many non-safe lanes get solid obstacles (1 or 2 based on difficulty)
    const blockTwoLanes = roll < 0.35 + difficulty01 * 0.38;

    for (let i = 0; i < 3; i++) {
      const lane = LANES[i];
      if (lane === safeLane) {
        // Safe lane either gets a jumpable/slideable challenge (35% chance) or open coin stream
        const safeRoll = rng();
        if (safeRoll < 0.22) {
          const spec = getObstacleSpec('barrier_low');
          obstacles.push({
            id: ids.nextId++,
            kind: 'barrier_low',
            lane,
            z: cursorZ,
            ...spec,
          });
          // Coin arc over the jump barrier
          for (let c = -2; c <= 2; c++) {
            const arcY = 0.8 + (1 - (c * c) / 5) * 1.45;
            coins.push({
              id: ids.nextId++,
              lane,
              x: laneToX(lane),
              y: arcY,
              z: cursorZ + c * 1.35,
              collected: false,
            });
          }
        } else if (safeRoll < 0.42) {
          const spec = getObstacleSpec('arch_high');
          obstacles.push({
            id: ids.nextId++,
            kind: 'arch_high',
            lane,
            z: cursorZ,
            ...spec,
          });
          // Low coin line under the arch
          for (let c = -2; c <= 2; c++) {
            coins.push({
              id: ids.nextId++,
              lane,
              x: laneToX(lane),
              y: 0.65,
              z: cursorZ + c * 1.5,
              collected: false,
            });
          }
        } else {
          // Open coin streak (with occasional cyan key or powerup)
          const streakCount = 5;
          for (let c = 0; c < streakCount; c++) {
            const zPos = cursorZ + 4 - c * 2.1;
            const isKeySpot = c === 2 && rng() < 0.045;
            coins.push({
              id: ids.nextId++,
              lane,
              x: laneToX(lane),
              y: 0.85,
              z: zPos,
              collected: false,
              isKey: isKeySpot,
            });
          }
          if (rng() < 0.14) {
            const pRoll = rng();
            const kind: PowerupKind =
              pRoll < 0.28
                ? 'magnet'
                : pRoll < 0.56
                ? 'multiplier'
                : pRoll < 0.8
                ? 'sneakers'
                : 'jetpack';
            powerups.push({
              id: ids.nextId++,
              kind,
              lane,
              y: 1.15,
              z: cursorZ - 7.5,
              collected: false,
            });
          }
        }
        continue;
      }

      // Non-safe lanes: either blocked or skipped if single-blocker row
      if (!blockTwoLanes && i !== (safeLaneIndex + 1) % 3) {
        // Leave second non-safe lane open with a short coin pair
        if (rng() < 0.5) {
          for (let c = 0; c < 3; c++) {
            coins.push({
              id: ids.nextId++,
              lane,
              x: laneToX(lane),
              y: 0.85,
              z: cursorZ + 2 - c * 2.0,
              collected: false,
            });
          }
        }
        continue;
      }

      const obsRoll = rng();
      let kind: ObstacleKind;
      if (obsRoll < 0.28) {
        kind = 'rickshaw';
      } else if (obsRoll < 0.52) {
        kind = 'ramp_truck';
      } else if (obsRoll < 0.72) {
        kind = 'chai_truck';
      } else if (obsRoll < 0.86) {
        kind = 'barrier_low';
      } else {
        kind = 'arch_high';
      }

      const spec = getObstacleSpec(kind);
      obstacles.push({
        id: ids.nextId++,
        kind,
        lane,
        z: cursorZ,
        ...spec,
      });

      // Rooftop bonus coins on ramp trucks!
      if (kind === 'ramp_truck') {
        for (let c = 0; c < 4; c++) {
          coins.push({
            id: ids.nextId++,
            lane,
            x: laneToX(lane),
            y: spec.height + 0.85,
            z: cursorZ + 2.2 - c * 1.6,
            collected: false,
          });
        }
      }
    }

    cursorZ -= rowSpacing;
  }

  return {
    obstacles,
    coins,
    powerups,
    nextStartZ: cursorZ,
  };
}

export function canAffordKeyRevive(keys: number): boolean {
  return keys >= 1;
}

export function computeReviveKeyCost(revivesUsed: number): number {
  // First revive costs 1 key, subsequent revives cost 1 + revivesUsed (or cap at 4)
  return Math.min(4, 1 + revivesUsed);
}

export function tryActivateHoverboard(
  boardRemaining: number,
  boardCooldown: number,
  boardsAvailable = 1
): { activated: boolean; boardRemaining: number; boardCooldown: number; reason?: string } {
  if (boardRemaining > 0) {
    return {
      activated: false,
      boardRemaining,
      boardCooldown,
      reason: 'Board already active',
    };
  }
  if (boardsAvailable <= 0) {
    return {
      activated: false,
      boardRemaining,
      boardCooldown,
      reason: 'No Boards! Buy (3 Keys) or Watch Ad',
    };
  }
  if (boardCooldown > 0) {
    return {
      activated: false,
      boardRemaining,
      boardCooldown,
      reason: `Board recharging (${boardCooldown.toFixed(1)}s)`,
    };
  }
  return {
    activated: true,
    boardRemaining: HOVERBOARD_DURATION,
    boardCooldown: 0,
  };
}

export function buyBoardWithKeys(
  save: PlayerSaveData
): { ok: boolean; save: PlayerSaveData; reason?: string } {
  if (save.keys < BOARD_KEY_COST) {
    return {
      ok: false,
      save,
      reason: `Need ${BOARD_KEY_COST} Keys (Watch Ad for +${AD_REWARD_KEYS})`,
    };
  }
  return {
    ok: true,
    save: {
      ...save,
      keys: save.keys - BOARD_KEY_COST,
      boards: save.boards + 1,
    },
  };
}

export function grantAdReward(
  save: PlayerSaveData,
  reward: 'board' | 'keys'
): PlayerSaveData {
  if (reward === 'board') {
    return {
      ...save,
      boards: save.boards + AD_REWARD_BOARDS,
    };
  }
  return {
    ...save,
    keys: save.keys + AD_REWARD_KEYS,
  };
}
