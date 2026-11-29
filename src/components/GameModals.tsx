import React from 'react';
import { computeReviveKeyCost } from '../game/runnerLogic';
import { GameScreenState, RunSnapshot } from '../game/types';
import { CoinIcon, KeyIcon, MissionIcon, TrophyIcon } from './GaliLogo';

interface GameModalsProps {
  screenState: GameScreenState;
  runSnapshot: RunSnapshot | null;
  canAdRevive: boolean;
  claimableMissionsCount: number;
  onResume: () => void;
  onRestart: () => void;
  onBackToTitle: () => void;
  onReviveWithKey: () => void;
  onWatchAdRevive: () => void;
  onOpenMissions: () => void;
  onOpenLeaderboard: () => void;
}

export const GameModals: React.FC<GameModalsProps> = ({
  screenState,
  runSnapshot,
  canAdRevive,
  claimableMissionsCount,
  onResume,
  onRestart,
  onBackToTitle,
  onReviveWithKey,
  onWatchAdRevive,
  onOpenMissions,
  onOpenLeaderboard,
}) => {
  if (screenState === 'paused') {
    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="pause-title"
        className="fixed inset-0 z-20 flex items-center justify-center p-4 bg-[#0f172a]/55"
      >
        <div className="w-full max-w-sm rounded-3xl bg-[#121c36]/95 border-2 border-white/20 p-6 shadow-2xl text-center">
          <h2 id="pause-title" className="text-3xl font-extrabold text-white gali-text-shadow">
            Game Paused
          </h2>
          <p className="text-sm text-white/75 mt-1 mb-6">
            Take a chai break — the street waits for you.
          </p>

          <div className="flex flex-col gap-3">
            <button
              type="button"
              onClick={onResume}
              className="arcade-btn w-full py-3 rounded-2xl text-white text-xl font-extrabold border border-white/60 cursor-pointer"
            >
              Resume
            </button>
            <button
              type="button"
              onClick={onRestart}
              className="w-full py-2.5 rounded-2xl bg-[#1e293b] hover:bg-[#334155] border border-white/15 text-white text-lg font-bold cursor-pointer transition-colors"
            >
              Restart Run
            </button>
            <button
              type="button"
              onClick={onBackToTitle}
              className="w-full py-2.5 rounded-2xl bg-transparent hover:bg-white/10 text-white/85 text-base font-bold cursor-pointer transition-colors"
            >
              Back to Title
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (screenState === 'gameover' && runSnapshot) {
    const keyCost = computeReviveKeyCost(runSnapshot.revivesUsed);
    const canRevive = runSnapshot.keysRemaining >= keyCost;

    return (
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="gameover-title"
        className="fixed inset-0 z-20 flex items-center justify-center p-4 bg-[#0f172a]/60"
      >
        <div className="w-full max-w-sm rounded-3xl bg-[#121c36]/95 border-2 border-white/20 p-6 shadow-2xl text-center">
          {runSnapshot.isNewBest ? (
            <p className="text-sm font-extrabold text-[#ffd23f] tracking-wide mb-1">
              NEW STREET RECORD!
            </p>
          ) : (
            <p className="text-sm font-bold text-[#ff5a36] mb-1">
              Crashed into {runSnapshot.causeLabel || 'Obstacle'}
            </p>
          )}

          <h2 id="gameover-title" className="text-3xl font-extrabold text-white gali-text-shadow">
            Run Over
          </h2>

          {/* Compact 3-Stat Grid */}
          <div className="grid grid-cols-3 gap-2.5 my-5">
            <div className="rounded-2xl bg-white/8 border border-white/12 p-3">
              <div className="text-xs text-white/70 font-semibold">Score</div>
              <div className="text-2xl font-extrabold text-white tabular-nums">
                {runSnapshot.score}
              </div>
            </div>
            <div className="rounded-2xl bg-white/8 border border-white/12 p-3">
              <div className="text-xs text-white/70 font-semibold">Distance</div>
              <div className="text-2xl font-extrabold text-[#5be0ff] tabular-nums">
                {runSnapshot.distance}m
              </div>
            </div>
            <div className="rounded-2xl bg-white/8 border border-white/12 p-3">
              <div className="text-xs text-white/70 font-semibold">Coins</div>
              <div className="text-2xl font-extrabold text-[#ffd23f] tabular-nums flex items-center justify-center gap-1">
                <CoinIcon className="w-4 h-4" />
                {runSnapshot.runCoins}
              </div>
            </div>
          </div>

          <div className="text-sm text-white/80 font-bold mb-5 tabular-nums">
            Best Score: <span className="text-[#ffd23f]">{runSnapshot.bestScore}</span>
          </div>

          <div className="flex flex-col gap-3">
            {canRevive && (
              <button
                type="button"
                onClick={onReviveWithKey}
                className="w-full py-3 rounded-2xl bg-[#0284c7] hover:bg-[#0ea5e9] border-2 border-[#5be0ff] text-white text-lg font-extrabold flex items-center justify-center gap-2 shadow-lg cursor-pointer transition-colors"
              >
                <KeyIcon className="w-5 h-5" />
                <span>
                  Save Me ({keyCost} {keyCost === 1 ? 'Key' : 'Keys'})
                </span>
              </button>
            )}

            {canAdRevive && (
              <button
                type="button"
                onClick={onWatchAdRevive}
                className="w-full py-2.5 rounded-2xl bg-[#16a34a] hover:bg-[#22c55e] border border-[#86efac]/70 text-white text-base font-extrabold flex items-center justify-center gap-2 shadow-md cursor-pointer transition-colors"
              >
                <span>Watch Ad — Free Save Me</span>
              </button>
            )}

            <button
              type="button"
              data-start="true"
              onClick={onRestart}
              className="arcade-btn w-full py-3 rounded-2xl text-white text-xl font-extrabold border border-white/70 cursor-pointer"
            >
              Play Again
            </button>

            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={onOpenMissions}
                className={`py-2.5 px-2 rounded-2xl border text-sm font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                  claimableMissionsCount > 0
                    ? 'bg-[#ffd23f] hover:bg-[#ffe066] border-white text-[#141e3c]'
                    : 'bg-white/10 hover:bg-white/18 border-white/15 text-white'
                }`}
              >
                <MissionIcon className="w-4 h-4 shrink-0" />
                <span>Missions</span>
                {claimableMissionsCount > 0 && (
                  <span className="px-1.5 py-0.5 rounded-md bg-[#141e3c] text-[#ffd23f] text-[10px] font-extrabold">
                    {claimableMissionsCount}
                  </span>
                )}
              </button>

              <button
                type="button"
                onClick={onOpenLeaderboard}
                className="py-2.5 px-2 rounded-2xl border bg-white/10 hover:bg-white/18 border-white/15 text-white text-sm font-extrabold flex items-center justify-center gap-1.5 cursor-pointer transition-colors"
              >
                <TrophyIcon className="w-4 h-4 shrink-0" />
                <span>Top 5</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onBackToTitle}
              className="w-full py-2.5 rounded-2xl bg-transparent hover:bg-white/10 text-white/85 text-base font-bold cursor-pointer transition-colors"
            >
              Title Screen
            </button>
          </div>
        </div>
      </div>
    );
  }

  return null;
};
