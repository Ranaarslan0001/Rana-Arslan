import React from 'react';
import {
  STREAK_COIN_REWARDS,
  evaluateLoginStreakStatus,
} from '../game/loginStreak';
import { LoginStreakState } from '../game/types';
import { CoinIcon, StreakIcon } from './GaliLogo';

interface LoginStreakModalProps {
  open: boolean;
  loginStreak: LoginStreakState;
  todayKey: string;
  onClaim: () => void;
  onClose: () => void;
}

export const LoginStreakModal: React.FC<LoginStreakModalProps> = ({
  open,
  loginStreak,
  todayKey,
  onClaim,
  onClose,
}) => {
  if (!open) return null;

  const status = evaluateLoginStreakStatus(loginStreak, todayKey);
  // Display days 1..7 (or current cycle if streak > 7, clamp highlighted slot to day 7+)
  const displaySlot = Math.min(STREAK_COIN_REWARDS.length, status.activeStreakDay);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="streak-title"
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#0f172a]/75"
    >
      <div className="w-full max-w-md rounded-3xl bg-[#121c36] border-2 border-[#ffd23f]/70 p-5 sm:p-6 shadow-2xl text-white">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#ff5a36]/20 border border-[#ff5a36]/60 flex items-center justify-center shrink-0">
              <StreakIcon className="w-6 h-6" />
            </div>
            <div>
              <h2 id="streak-title" className="text-2xl font-extrabold leading-tight gali-text-shadow">
                Daily Login Streak
              </h2>
              <p className="text-xs font-semibold text-white/75 tabular-nums">
                {status.claimedToday
                  ? `Day ${status.activeStreakDay} Claimed · Come back tomorrow for +${status.nextDayRewardCoins} Coins`
                  : `Day ${status.activeStreakDay} Ready · Consecutive days grow your coin bonus!`}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Daily Login Streak"
            className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center text-lg font-extrabold text-white/90 cursor-pointer transition-colors"
          >
            ×
          </button>
        </div>

        {/* 7-Day Escalating Coin Grid */}
        <div className="grid grid-cols-4 gap-2 mb-5">
          {STREAK_COIN_REWARDS.map((coins, index) => {
            const dayNum = index + 1;
            const isPastClaimed = status.claimedToday
              ? dayNum <= displaySlot
              : dayNum < displaySlot;
            const isTodayClaimable = status.canClaimToday && dayNum === displaySlot;
            const isDaySeven = dayNum === STREAK_COIN_REWARDS.length;

            return (
              <div
                key={dayNum}
                data-testid={`streak-day-${dayNum}`}
                className={`${isDaySeven ? 'col-span-2' : ''} rounded-2xl p-2.5 border text-center flex flex-col items-center justify-center gap-1 transition-colors ${
                  isTodayClaimable
                    ? 'bg-[#ffd23f] text-[#141e3c] border-white shadow-lg'
                    : isPastClaimed
                    ? 'bg-[#16a34a]/25 border-[#86efac]/50 text-white'
                    : 'bg-white/8 border-white/14 text-white/85'
                }`}
              >
                <span
                  className={`text-[11px] font-extrabold uppercase tracking-wide ${
                    isTodayClaimable
                      ? 'text-[#141e3c]'
                      : isPastClaimed
                      ? 'text-[#86efac]'
                      : 'text-white/65'
                  }`}
                >
                  {isDaySeven ? 'Day 7+' : `Day ${dayNum}`}
                </span>

                <div className="flex items-center justify-center gap-1 text-sm sm:text-base font-extrabold tabular-nums">
                  <CoinIcon className="w-4 h-4 shrink-0" />
                  <span>+{coins}</span>
                </div>

                <span className="text-[10px] font-extrabold leading-none">
                  {isTodayClaimable ? 'READY!' : isPastClaimed ? 'Claimed ✓' : 'Locked'}
                </span>
              </div>
            );
          })}
        </div>

        {/* Claim / Status Actions */}
        <div className="flex flex-col gap-2.5">
          {status.canClaimToday ? (
            <button
              type="button"
              onClick={onClaim}
              className="arcade-btn w-full py-3 rounded-2xl text-white text-lg font-extrabold border-2 border-white/80 flex items-center justify-center gap-2 cursor-pointer"
            >
              <CoinIcon className="w-5 h-5" />
              <span>Claim Day {status.activeStreakDay} (+{status.todayRewardCoins} Coins)</span>
            </button>
          ) : (
            <div className="w-full py-2.5 rounded-2xl bg-[#16a34a]/20 border border-[#86efac]/40 text-[#86efac] text-sm font-extrabold text-center">
              Today&apos;s Bonus Claimed! Next: +{status.nextDayRewardCoins} Coins Tomorrow
            </div>
          )}

          <button
            type="button"
            onClick={onClose}
            className="w-full py-2.5 rounded-2xl bg-white/12 hover:bg-white/20 text-white text-base font-extrabold cursor-pointer transition-colors"
          >
            Back
          </button>
        </div>
      </div>
    </div>
  );
};
