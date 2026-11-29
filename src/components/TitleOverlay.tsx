import React, { useState } from 'react';
import { evaluateLoginStreakStatus } from '../game/loginStreak';
import { countMissionSummary, getLocalDateKey } from '../game/missions';
import { AD_REWARD_KEYS, BOARD_KEY_COST, CHARACTERS } from '../game/runnerLogic';
import { CharacterId, PlayerSaveData } from '../game/types';
import {
  BoardIcon,
  CoinIcon,
  GaliLogo,
  KeyIcon,
  MissionIcon,
  SoundIcon,
  StreakIcon,
  TrophyIcon,
} from './GaliLogo';

interface TitleOverlayProps {
  save: PlayerSaveData;
  onStart: () => void;
  onSelectCharacter: (charId: CharacterId) => { ok: boolean; reason?: string };
  onBuyBoard: () => { ok: boolean; reason?: string };
  onWatchAd: (reward: 'board' | 'keys') => void;
  onOpenMissions: () => void;
  onOpenLeaderboard: () => void;
  onOpenStreak: () => void;
  onToggleMute: () => void;
}

export const TitleOverlay: React.FC<TitleOverlayProps> = ({
  save,
  onStart,
  onSelectCharacter,
  onBuyBoard,
  onWatchAd,
  onOpenMissions,
  onOpenLeaderboard,
  onOpenStreak,
  onToggleMute,
}) => {
  const [notice, setNotice] = useState<string | null>(null);
  const missionSummary = countMissionSummary(save.dailyMissions);
  const streakStatus = evaluateLoginStreakStatus(save.loginStreak, getLocalDateKey());

  const showTempNotice = (msg: string) => {
    setNotice(msg);
    window.setTimeout(() => setNotice(null), 2000);
  };

  const handleCharClick = (charId: CharacterId) => {
    const res = onSelectCharacter(charId);
    if (!res.ok && res.reason) {
      showTempNotice(res.reason);
    } else {
      setNotice(null);
    }
  };

  const handleBuyBoardClick = () => {
    const res = onBuyBoard();
    if (res.ok) {
      showTempNotice('+1 Hoverboard Added!');
    } else if (res.reason) {
      showTempNotice(res.reason);
    }
  };

  return (
    <div className="fixed inset-0 z-10 flex flex-col justify-between pointer-events-none safe-top safe-bottom px-4 py-3 sm:px-6 sm:py-5">
      {/* Top Bar: Bank & Sound Utility */}
      <div className="flex items-start justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3 sm:gap-4 text-lg sm:text-xl font-extrabold gali-text-shadow tabular-nums">
          <span className="flex items-center gap-1.5">
            <CoinIcon className="w-6 h-6" />
            <b className="text-[#ffd23f]">{save.totalCoins}</b>
          </span>
          <span className="flex items-center gap-1.5" data-testid="title-keys">
            <KeyIcon className="w-6 h-6" />
            <i className="not-italic text-[#5be0ff]">{save.keys}</i>
          </span>
          <span className="flex items-center gap-1.5" data-testid="title-boards">
            <BoardIcon className="w-6 h-6" />
            <b className="text-white">{save.boards}</b>
          </span>
          {save.bestScore > 0 && (
            <span className="text-white/95 text-base sm:text-lg">
              Best <span className="text-[#ffd23f]">{save.bestScore}</span>
            </span>
          )}
        </div>

        <div className="pointer-events-auto flex flex-wrap items-center justify-end gap-1.5 sm:gap-2">
          <button
            type="button"
            onClick={onOpenStreak}
            aria-label={
              streakStatus.canClaimToday
                ? `Daily Login Streak: Claim Day ${streakStatus.activeStreakDay} (+${streakStatus.todayRewardCoins} Coins)`
                : `Daily Login Streak: Day ${streakStatus.activeStreakDay} claimed`
            }
            className={`h-10 sm:h-11 px-2.5 sm:px-3 flex items-center gap-1.5 rounded-xl border shadow-lg transition-transform active:translate-y-0.5 cursor-pointer text-xs sm:text-sm font-extrabold whitespace-nowrap ${
              streakStatus.canClaimToday
                ? 'bg-[#ffd23f] text-[#141e3c] border-white hover:bg-[#ffe066]'
                : 'bg-[#121c36]/85 text-white border-white/20 hover:bg-[#1b294d]'
            }`}
          >
            <StreakIcon className="w-4 h-4 sm:w-5 sm:h-5" />
            <span>Day {streakStatus.activeStreakDay}</span>
            {streakStatus.canClaimToday && (
              <span className="tabular-nums text-[11px] font-extrabold px-1.5 py-0.5 rounded-md bg-[#141e3c] text-[#ffd23f]">
                +{streakStatus.todayRewardCoins}
              </span>
            )}
          </button>

          <button
            type="button"
            onClick={onOpenLeaderboard}
            aria-label="Top 5 High Scores"
            className="h-10 sm:h-11 px-2.5 sm:px-3 flex items-center gap-1.5 rounded-xl bg-[#121c36]/85 text-white border border-white/20 shadow-lg hover:bg-[#1b294d] active:translate-y-0.5 transition-transform cursor-pointer text-xs sm:text-sm font-extrabold whitespace-nowrap"
          >
            <TrophyIcon className="w-4 h-4 sm:w-5 sm:h-5" />
            <span>Top 5</span>
          </button>

          <button
            type="button"
            onClick={onOpenMissions}
            aria-label={`Daily Missions (${missionSummary.completed} of ${missionSummary.total} completed)`}
            className={`h-10 sm:h-11 px-2.5 sm:px-3 flex items-center gap-1.5 rounded-xl border shadow-lg transition-transform active:translate-y-0.5 cursor-pointer text-xs sm:text-sm font-extrabold whitespace-nowrap ${
              missionSummary.claimable > 0
                ? 'bg-[#ffd23f] text-[#141e3c] border-white hover:bg-[#ffe066]'
                : 'bg-[#121c36]/85 text-white border-white/20 hover:bg-[#1b294d]'
            }`}
          >
            <MissionIcon className="w-4 h-4 sm:w-5 sm:h-5" />
            <span>Missions</span>
            <span
              className={`tabular-nums text-xs font-extrabold px-1.5 py-0.5 rounded-md ${
                missionSummary.claimable > 0
                  ? 'bg-[#141e3c] text-[#ffd23f]'
                  : 'bg-white/15 text-[#ffd23f]'
              }`}
            >
              {missionSummary.claimable > 0
                ? `${missionSummary.claimable} Ready`
                : `${missionSummary.completed}/${missionSummary.total}`}
            </span>
          </button>

          <button
            type="button"
            tabIndex={-1}
            onClick={(e) => {
              e.currentTarget.blur();
              onToggleMute();
            }}
            aria-label={save.muted ? 'Unmute sound (M)' : 'Mute sound (M)'}
            className="w-10 h-10 sm:w-11 sm:h-11 flex items-center justify-center rounded-xl bg-[#121c36]/85 border border-white/20 shadow-lg hover:bg-[#1b294d] active:translate-y-0.5 transition-transform cursor-pointer shrink-0"
          >
            <SoundIcon muted={save.muted} className="w-5 h-5 sm:w-6 sm:h-6" />
          </button>
        </div>
      </div>

      {/* Upper Negative-Space Title Emblem */}
      <div className="flex flex-col items-center mt-1 sm:mt-2">
        <GaliLogo />
      </div>

      {/* Spacer allowing center 3D Gali vista & runner showcase to breathe */}
      <div className="flex-1 min-h-[100px]" />

      {/* Bottom Interactive Cluster: Runner Switcher + Primary Play CTA + Control Hint */}
      <div className="flex flex-col items-center gap-2 pb-0.5">
        {notice && (
          <div
            role="status"
            className="px-4 py-1.5 rounded-xl bg-[#121c36]/90 border border-[#ffd23f]/50 text-[#ffd23f] text-sm font-bold shadow-md"
          >
            {notice}
          </div>
        )}

        {/* Hoverboard Shop & Rewarded Ad Bar */}
        <div
          role="group"
          aria-label="Hoverboard Shop and Ads"
          className="pointer-events-auto flex flex-wrap items-center justify-center gap-1.5 p-1 rounded-2xl bg-[#121c36]/85 border border-white/20 shadow-xl"
        >
          <button
            type="button"
            onClick={handleBuyBoardClick}
            className={`px-3 py-1.5 rounded-xl text-xs sm:text-sm font-extrabold whitespace-nowrap cursor-pointer flex items-center gap-1.5 transition-colors ${
              save.keys >= BOARD_KEY_COST
                ? 'bg-[#0284c7] hover:bg-[#0ea5e9] text-white'
                : 'bg-white/8 text-white/75 hover:bg-white/14'
            }`}
          >
            <BoardIcon className="w-4 h-4" />
            <span>+1 Board</span>
            <span className="flex items-center gap-0.5 text-[#5be0ff] tabular-nums">
              <KeyIcon className="w-3.5 h-3.5" />
              {BOARD_KEY_COST}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onWatchAd('board')}
            className="px-3 py-1.5 rounded-xl bg-[#ff5a36] hover:bg-[#ff6e4d] text-white text-xs sm:text-sm font-extrabold whitespace-nowrap cursor-pointer flex items-center gap-1 transition-colors"
          >
            <span>Ad: +1 Board</span>
          </button>

          <button
            type="button"
            onClick={() => onWatchAd('keys')}
            className="px-3 py-1.5 rounded-xl bg-[#16a34a] hover:bg-[#22c55e] text-white text-xs sm:text-sm font-extrabold whitespace-nowrap cursor-pointer flex items-center gap-1 transition-colors"
          >
            <span>Ad: +{AD_REWARD_KEYS} Keys</span>
          </button>
        </div>

        {/* Runner Switcher */}
        <div
          role="group"
          aria-label="Choose Runner"
          className="pointer-events-auto flex items-center gap-1.5 p-1 rounded-2xl bg-[#121c36]/85 border border-white/20 shadow-xl"
        >
          {CHARACTERS.map((char) => {
            const unlocked = save.unlockedCharacters.includes(char.id);
            const selected = save.selectedCharacter === char.id;
            return (
              <button
                key={char.id}
                type="button"
                onClick={() => handleCharClick(char.id)}
                className={`px-3 py-1.5 rounded-xl text-sm font-extrabold whitespace-nowrap shrink-0 transition-colors cursor-pointer flex items-center gap-1.5 ${
                  selected
                    ? 'bg-[#ffd23f] text-[#141e3c] shadow-sm'
                    : unlocked
                    ? 'text-white hover:bg-white/10'
                    : 'text-white/80 hover:bg-white/10'
                }`}
              >
                <span>{char.name}</span>
                {!unlocked && (
                  <span className="flex items-center gap-0.5 text-xs text-[#ffd23f] tabular-nums">
                    <CoinIcon className="w-3.5 h-3.5" />
                    {char.unlockCoins}
                  </span>
                )}
              </button>
            );
          })}
        </div>

        {/* Primary Play CTA */}
        <button
          type="button"
          data-start="true"
          onClick={onStart}
          className="pointer-events-auto arcade-btn px-9 py-2.5 sm:py-3 rounded-2xl text-white text-2xl sm:text-3xl font-extrabold tracking-wide border-2 border-white/85 whitespace-nowrap cursor-pointer"
        >
          Tap to Dash!
        </button>

        {/* Single-line clean control hint */}
        <p className="text-xs sm:text-sm font-semibold text-white/95 gali-text-shadow text-center tracking-wide">
          A/D or ←/→ Dodge · W/↑/Space Jump · S/↓ Slide · Double-Tap / B Board
        </p>
      </div>
    </div>
  );
};
