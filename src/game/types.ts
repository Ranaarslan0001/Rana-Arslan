export type GameScreenState = 'title' | 'playing' | 'paused' | 'gameover';

export type Lane = -1 | 0 | 1;

export type CharacterId = 'ubaid' | 'zain' | 'maya' | 'babu';

export interface CharacterConfig {
  id: CharacterId;
  name: string;
  tagline: string;
  unlockCoins: number;
  shirtColor: number;
  pantsColor: number;
  accentColor: number;
  skinColor: number;
  hatStyle: 'lion_mane' | 'cap' | 'headband' | 'aviator';
}

export type ObstacleKind =
  | 'barrier_low'   // Jump over
  | 'arch_high'     // Slide under
  | 'rickshaw'      // Solid 1-lane auto-rickshaw (dodge around, or jump from ramp)
  | 'chai_truck'    // Tall painted street truck (dodge around)
  | 'ramp_truck';   // Truck with front wooden ramp — run onto roof!

export type PowerupKind = 'magnet' | 'multiplier' | 'jetpack' | 'sneakers';

export interface ObstacleEntity {
  id: number;
  kind: ObstacleKind;
  lane: Lane;
  z: number; // world Z (player runs toward -Z, or obstacles move toward +Z; let's use player moving toward -Z!)
  length: number;
  height: number;
  clearanceBottom: number; // > 0 for slideable arch_high
  hasRamp: boolean;
  rampLength: number;
  nearMissAwarded?: boolean;
}

export interface CoinEntity {
  id: number;
  lane: Lane;
  x: number;
  y: number;
  z: number;
  collected: boolean;
  isKey?: boolean;
}

export interface PowerupEntity {
  id: number;
  kind: PowerupKind;
  lane: Lane;
  y: number;
  z: number;
  collected: boolean;
}

export interface ActivePowerups {
  magnet: number;     // remaining seconds
  multiplier: number; // remaining seconds
  jetpack: number;    // remaining seconds
  sneakers: number;   // remaining seconds
}

export type AdRewardKind = 'board' | 'keys' | 'revive';

export type MissionMetric =
  | 'coins_in_run'
  | 'distance_in_run'
  | 'score_in_run'
  | 'boards_used'
  | 'coins_total'
  | 'jumps'
  | 'slides'
  | 'near_misses'
  | 'powerups';

export type MissionRewardKind = 'keys' | 'coins';

export interface DailyMissionItem {
  id: string;
  title: string;
  metric: MissionMetric;
  target: number;
  progress: number;
  rewardKind: MissionRewardKind;
  rewardAmount: number;
  claimed: boolean;
}

export interface DailyMissionsState {
  dateKey: string;
  missions: DailyMissionItem[];
}

export interface RunMissionStats {
  runCoins: number;
  distance: number;
  score: number;
  boardsUsed: number;
  jumps: number;
  slides: number;
  nearMisses: number;
  powerups: number;
}

export interface HudSnapshot {
  score: number;
  distance: number;
  runCoins: number;
  totalCoins: number;
  keys: number;
  boards: number;
  multiplier: number;
  speed: number;
  activePowerups: ActivePowerups;
  boardRemaining: number;
  boardCooldown: number;
  revivesUsed: number;
  runStats: RunMissionStats;
}

export interface RunSnapshot {
  score: number;
  bestScore: number;
  isNewBest: boolean;
  distance: number;
  runCoins: number;
  keysRemaining: number;
  boardsRemaining: number;
  revivesUsed: number;
  causeLabel: string;
}

export interface LeaderboardEntry {
  id: string;
  score: number;
  distance: number;
  runCoins: number;
  characterId: CharacterId;
  dateKey: string;
}

export interface LoginStreakState {
  streakCount: number;
  lastClaimDateKey: string | null;
}

export interface PlayerSaveData {
  bestScore: number;
  totalCoins: number;
  keys: number;
  boards: number;
  unlockedCharacters: CharacterId[];
  selectedCharacter: CharacterId;
  muted: boolean;
  dailyMissions: DailyMissionsState;
  highScores: LeaderboardEntry[];
  loginStreak: LoginStreakState;
}

export interface BannerMessage {
  id: number;
  text: string;
  tone: 'gold' | 'key' | 'boost' | 'warn';
}
