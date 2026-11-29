import React, { useEffect, useState } from 'react';
import { AD_REWARD_BOARDS, AD_REWARD_KEYS } from '../game/runnerLogic';
import { AdRewardKind } from '../game/types';
import { BoardIcon, CoinIcon, KeyIcon } from './GaliLogo';

interface RewardedAdModalProps {
  rewardKind: AdRewardKind | null;
  onClaim: (reward: AdRewardKind) => void;
  onClose: () => void;
}

const AD_SPOTS = [
  {
    sponsor: 'Chai Chowk Express',
    headline: 'Hot Kadak Chai — Zero Speed Limits!',
    tagline: 'Fuel every bazaar dash with golden spice.',
    accent: '#ff5a36',
  },
  {
    sponsor: 'Phursiti Motors',
    headline: 'Turbo Hoverboards — Built for the Gali',
    tagline: 'Double-tap anytime to surf past traffic safely.',
    accent: '#5be0ff',
  },
  {
    sponsor: 'Sona Bazaar Vault',
    headline: 'Double Your Street Treasure Today',
    tagline: 'Collect Cyan Keys & unlock legendary runners.',
    accent: '#ffd23f',
  },
];

const AD_SECONDS = 5;

export const RewardedAdModal: React.FC<RewardedAdModalProps> = ({
  rewardKind,
  onClaim,
  onClose,
}) => {
  const [secondsLeft, setSecondsLeft] = useState(AD_SECONDS);
  const [spotIndex, setSpotIndex] = useState(0);

  useEffect(() => {
    if (!rewardKind) return;
    setSecondsLeft(AD_SECONDS);
    setSpotIndex((prev) => (prev + 1) % AD_SPOTS.length);

    const timer = window.setInterval(() => {
      setSecondsLeft((prev) => {
        if (prev <= 1) {
          window.clearInterval(timer);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);

    return () => window.clearInterval(timer);
  }, [rewardKind]);

  if (!rewardKind) return null;

  const spot = AD_SPOTS[spotIndex];
  const progressPct = ((AD_SECONDS - secondsLeft) / AD_SECONDS) * 100;
  const rewardLabel =
    rewardKind === 'board'
      ? `+${AD_REWARD_BOARDS} Hoverboard`
      : rewardKind === 'keys'
      ? `+${AD_REWARD_KEYS} Cyan Keys`
      : 'Free Run Revive';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="reward-ad-title"
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#0b1224]/85"
    >
      <div className="w-full max-w-md rounded-3xl bg-[#121c36] border-2 border-white/25 p-6 shadow-2xl text-center">
        <div className="flex items-center justify-between text-xs font-extrabold tracking-wide uppercase text-white/75 mb-3">
          <span>Sponsored Ad · {spot.sponsor}</span>
          <span className="tabular-nums text-[#ffd23f]">
            {secondsLeft > 0 ? `Reward in ${secondsLeft}s` : 'Reward Ready!'}
          </span>
        </div>

        {/* Vibrant animated in-universe street ad showcase */}
        <div
          className="rounded-2xl p-5 border border-white/15 mb-4"
          style={{
            background: `linear-gradient(135deg, #1b2a4d 0%, #0f172a 100%)`,
          }}
        >
          <div className="flex items-center justify-center gap-3 mb-3">
            {rewardKind === 'board' ? (
              <BoardIcon className="w-11 h-11" />
            ) : rewardKind === 'keys' ? (
              <KeyIcon className="w-11 h-11" />
            ) : (
              <CoinIcon className="w-11 h-11" />
            )}
          </div>
          <h3
            id="reward-ad-title"
            className="text-2xl font-extrabold text-white gali-text-shadow leading-snug"
          >
            {spot.headline}
          </h3>
          <p className="text-sm text-white/80 mt-1.5">{spot.tagline}</p>

          <div className="mt-4 inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl bg-white/10 border border-white/20 text-sm font-extrabold text-[#ffd23f]">
            <span>Reward: {rewardLabel}</span>
          </div>
        </div>

        {/* Countdown Progress Bar */}
        <div className="h-2.5 w-full rounded-full bg-white/15 overflow-hidden mb-5">
          <div
            className="h-full rounded-full transition-all duration-500"
            style={{
              width: `${progressPct}%`,
              backgroundColor: spot.accent,
            }}
          />
        </div>

        <div className="flex gap-3">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-3 rounded-2xl bg-[#1e293b] hover:bg-[#334155] border border-white/15 text-white/85 text-sm font-bold cursor-pointer transition-colors"
          >
            Skip
          </button>
          <button
            type="button"
            disabled={secondsLeft > 0}
            onClick={() => onClaim(rewardKind)}
            className={`flex-1 py-3 rounded-2xl text-lg font-extrabold border transition-all ${
              secondsLeft > 0
                ? 'bg-white/10 border-white/15 text-white/45 cursor-not-allowed'
                : 'arcade-btn border-white/75 text-white cursor-pointer'
            }`}
          >
            {secondsLeft > 0 ? `Please wait (${secondsLeft}s)...` : `Claim ${rewardLabel}`}
          </button>
        </div>
      </div>
    </div>
  );
};
