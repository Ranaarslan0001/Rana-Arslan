import React from 'react';
import { CHARACTERS } from '../game/runnerLogic';
import { LeaderboardEntry } from '../game/types';
import { CoinIcon, TrophyIcon } from './GaliLogo';

interface LeaderboardModalProps {
  open: boolean;
  entries: LeaderboardEntry[];
  bestScore: number;
  onClose: () => void;
}

export const LeaderboardModal: React.FC<LeaderboardModalProps> = ({
  open,
  entries,
  bestScore,
  onClose,
}) => {
  if (!open) return null;

  const getRunnerName = (id: LeaderboardEntry['characterId']) =>
    CHARACTERS.find((c) => c.id === id)?.name ?? 'Ubaid';

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="leaderboard-title"
      className="fixed inset-0 z-30 flex items-center justify-center p-4 bg-[#0f172a]/75"
    >
      <div className="w-full max-w-md rounded-3xl bg-[#121c36] border-2 border-[#5be0ff]/60 p-5 sm:p-6 shadow-2xl text-white">
        {/* Header */}
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="w-10 h-10 rounded-xl bg-[#ffd23f]/15 border border-[#ffd23f]/45 flex items-center justify-center shrink-0">
              <TrophyIcon className="w-6 h-6" />
            </div>
            <div>
              <h2 id="leaderboard-title" className="text-2xl font-extrabold leading-tight gali-text-shadow">
                Top 5 High Scores
              </h2>
              <p className="text-xs font-semibold text-white/70 tabular-nums">
                Local Hall of Fame · Best {bestScore}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close Leaderboard"
            className="w-9 h-9 rounded-xl bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center text-lg font-extrabold text-white/90 cursor-pointer transition-colors"
          >
            ×
          </button>
        </div>

        {/* Top 5 List */}
        {entries.length === 0 ? (
          <div className="rounded-2xl bg-white/6 border border-white/12 p-6 text-center">
            <p className="text-base font-extrabold text-white/90">No runs recorded yet</p>
            <p className="text-xs font-semibold text-white/65 mt-1">
              Dash down the Gali to set your first Top 5 score!
            </p>
          </div>
        ) : (
          <ol className="flex flex-col gap-2.5" data-testid="leaderboard-list">
            {entries.map((entry, idx) => {
              const rank = idx + 1;
              const rankBadgeClass =
                rank === 1
                  ? 'bg-[#ffd23f] text-[#141e3c] border-[#fef08a]'
                  : rank === 2
                  ? 'bg-[#e2e8f0] text-[#141e3c] border-white'
                  : rank === 3
                  ? 'bg-[#ff5a36] text-white border-[#fed7aa]'
                  : 'bg-white/12 text-white/85 border-white/15';

              return (
                <li
                  key={entry.id}
                  data-testid={`leaderboard-row-${rank}`}
                  className={`flex items-center justify-between gap-3 rounded-2xl px-3.5 py-2.5 border ${
                    rank === 1
                      ? 'bg-[#1a294d] border-[#ffd23f]/65 shadow-md'
                      : 'bg-white/8 border-white/12'
                  }`}
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <span
                      className={`w-8 h-8 rounded-xl border text-sm font-extrabold flex items-center justify-center shrink-0 tabular-nums ${rankBadgeClass}`}
                    >
                      #{rank}
                    </span>
                    <div className="min-w-0">
                      <div className="text-sm sm:text-base font-extrabold text-white truncate">
                        {getRunnerName(entry.characterId)}
                      </div>
                      <div className="flex items-center gap-2 text-xs font-bold text-white/70 tabular-nums">
                        <span className="text-[#5be0ff]">{entry.distance}m</span>
                        <span className="flex items-center gap-0.5 text-[#ffd23f]">
                          <CoinIcon className="w-3.5 h-3.5" />
                          {entry.runCoins}
                        </span>
                        {entry.dateKey && <span>· {entry.dateKey}</span>}
                      </div>
                    </div>
                  </div>

                  <div className="text-xl font-extrabold text-[#ffd23f] tabular-nums shrink-0">
                    {entry.score}
                  </div>
                </li>
              );
            })}
          </ol>
        )}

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
