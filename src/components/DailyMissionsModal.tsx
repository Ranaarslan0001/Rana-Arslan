import React from 'react';
import { countMissionSummary } from '../game/missions';
import { DailyMissionsState } from '../game/types';
import { CoinIcon, KeyIcon, MissionIcon } from './GaliLogo';

interface DailyMissionsModalProps {
  open: boolean;
  missionsState: DailyMissionsState;
  onClaim: (missionId: string) => void;
  onClose: () => void;
}

export const DailyMissionsModal: React.FC<DailyMissionsModalProps> = ({
  open,
  missionsState,
  onClaim,
  onClose,
}) => {
  if (!open) return null;

  const summary = countMissionSummary(missionsState);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="missions-title"
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#0f172a]/75"
    >
      <div className="w-full max-w-md rounded-3xl bg-[#121c36] border-2 border-[#ffd23f]/65 p-5 sm:p-6 shadow-2xl text-white">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#ffd23f]/15 border border-[#ffd23f]/45 flex items-center justify-center shrink-0">
              <MissionIcon className="w-6 h-6" />
            </div>
            <div>
              <h2 id="missions-title" className="text-2xl font-extrabold leading-tight gali-text-shadow">
                Daily Missions
              </h2>
              <p className="text-xs font-semibold text-white/70 tabular-nums">
                {missionsState.dateKey} · {summary.completed}/{summary.total} Completed
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Daily Missions"
            className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center text-lg font-extrabold text-white/90 cursor-pointer transition-colors"
          >
            ×
          </button>
        </div>

        {/* Mission Cards */}
        <div className="flex flex-col gap-3">
          {missionsState.missions.map((mission) => {
            const pct = Math.max(0, Math.min(100, (mission.progress / mission.target) * 100));
            const isComplete = mission.progress >= mission.target;
            const rewardLabel = `+${mission.rewardAmount} ${
              mission.rewardKind === 'keys' ? 'Keys' : 'Coins'
            }`;

            return (
              <div
                key={mission.id}
                data-testid={`mission-card-${mission.id}`}
                className={`rounded-2xl p-3.5 border transition-colors ${
                  mission.claimed
                    ? 'bg-[#0b1328]/80 border-[#22c55e]/35'
                    : isComplete
                    ? 'bg-[#1a294d] border-[#ffd23f]/80 shadow-md'
                    : 'bg-white/8 border-white/14'
                }`}
              >
                <div className="flex items-start justify-between gap-3 mb-2">
                  <div className="text-sm sm:text-base font-extrabold leading-snug text-white">
                    {mission.title}
                  </div>
                  <div className="flex items-center gap-1 px-2 py-0.5 rounded-lg bg-[#0b1328]/80 border border-white/15 shrink-0 text-xs font-extrabold tabular-nums">
                    {mission.rewardKind === 'keys' ? (
                      <>
                        <KeyIcon className="w-3.5 h-3.5" />
                        <span className="text-[#5be0ff]">{rewardLabel}</span>
                      </>
                    ) : (
                      <>
                        <CoinIcon className="w-3.5 h-3.5" />
                        <span className="text-[#ffd23f]">{rewardLabel}</span>
                      </>
                    )}
                  </div>
                </div>

                {/* Progress Bar + Status */}
                <div className="flex items-center gap-3">
                  <div className="flex-1">
                    <div className="h-2.5 w-full rounded-full bg-white/15 overflow-hidden">
                      <div
                        className={`h-full rounded-full transition-all duration-200 ${
                          isComplete ? 'bg-[#22c55e]' : 'bg-[#ffd23f]'
                        }`}
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <div className="mt-1 text-xs font-bold text-white/75 tabular-nums">
                      {mission.progress} / {mission.target}
                    </div>
                  </div>

                  {mission.claimed ? (
                    <span className="px-3 py-1.5 rounded-xl bg-[#16a34a]/25 border border-[#86efac]/40 text-[#86efac] text-xs font-extrabold shrink-0">
                      Claimed ✓
                    </span>
                  ) : isComplete ? (
                    <button
                      type="button"
                      onClick={() => onClaim(mission.id)}
                      aria-label={`Claim ${mission.title} reward`}
                      className="px-3.5 py-1.5 rounded-xl bg-[#ffd23f] hover:bg-[#ffe066] text-[#141e3c] text-xs sm:text-sm font-extrabold shadow-md cursor-pointer transition-colors shrink-0"
                    >
                      Claim {rewardLabel}
                    </button>
                  ) : (
                    <span className="px-2.5 py-1 rounded-xl bg-white/8 text-white/65 text-xs font-bold shrink-0">
                      In Progress
                    </span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {/* Footer */}
        <button
          type="button"
          onClick={onClose}
          className="mt-5 w-full py-2.5 rounded-2xl bg-white/12 hover:bg-white/20 text-white text-base font-extrabold cursor-pointer transition-colors"
        >
          Back
        </button>
      </div>
    </div>
  );
};
