import React from 'react';
import { HOVERBOARD_DURATION, POWERUP_DURATIONS } from '../game/runnerLogic';
import { BannerMessage, HudSnapshot, PowerupKind } from '../game/types';
import {
  BoardIcon,
  CoinIcon,
  JetpackIcon,
  KeyIcon,
  MagnetIcon,
  MultiplierIcon,
  PauseIcon,
  SneakersIcon,
  SoundIcon,
} from './GaliLogo';

interface GameHudProps {
  hud: HudSnapshot;
  muted: boolean;
  banner: BannerMessage | null;
  onPause: () => void;
  onToggleMute: () => void;
}

const POWERUP_META: Record<PowerupKind, { label: string; color: string }> = {
  magnet: { label: 'Magnet', color: '#ef4444' },
  multiplier: { label: '2x Boost', color: '#ffd23f' },
  jetpack: { label: 'Jetpack', color: '#ff5a36' },
  sneakers: { label: 'Sneakers', color: '#22c55e' },
};

function renderPowerupIcon(kind: PowerupKind) {
  switch (kind) {
    case 'magnet':
      return <MagnetIcon className="w-5 h-5" />;
    case 'multiplier':
      return <MultiplierIcon className="w-5 h-5" />;
    case 'jetpack':
      return <JetpackIcon className="w-5 h-5" />;
    case 'sneakers':
      return <SneakersIcon className="w-5 h-5" />;
  }
}

export const GameHud: React.FC<GameHudProps> = ({
  hud,
  muted,
  banner,
  onPause,
  onToggleMute,
}) => {
  const activePowerupList = (['jetpack', 'magnet', 'multiplier', 'sneakers'] as PowerupKind[]).filter(
    (k) => hud.activePowerups[k] > 0
  );

  return (
    <div className="fixed inset-0 z-10 pointer-events-none select-none">
      {/* Main Top #hud matching Gali Dash 3D design */}
      <header
        id="hud"
        className="safe-top flex items-start justify-between px-4 sm:px-6 pt-2.5 text-white font-extrabold text-[22px] sm:text-[26px] gali-text-shadow"
      >
        {/* Left: Score & Distance */}
        <div className="flex flex-col leading-tight">
          <div className="flex items-baseline gap-2.5 tabular-nums">
            <span className="text-3xl sm:text-4xl gali-stroke" data-testid="hud-score">
              {hud.score}
            </span>
            {hud.multiplier > 1 && (
              <span className="text-lg sm:text-xl text-[#ffd23f] gali-stroke">
                ×{hud.multiplier}
              </span>
            )}
          </div>
          <span className="text-sm sm:text-base font-extrabold text-white gali-stroke tabular-nums">
            {hud.distance}m
          </span>

          {/* Active Powerup & Hoverboard Timers */}
          {(hud.boardRemaining > 0 || activePowerupList.length > 0) && (
            <div className="mt-2 flex flex-col gap-1.5">
              {hud.boardRemaining > 0 && (
                <div
                  data-testid="hud-board-timer"
                  className="flex items-center gap-2 px-2.5 py-1 rounded-lg bg-[#121c36]/82 border border-[#5be0ff]/45 w-36"
                >
                  <BoardIcon className="w-5 h-5" />
                  <div className="flex-1 flex flex-col gap-0.5">
                    <div className="flex justify-between text-[11px] leading-none font-bold text-[#5be0ff]">
                      <span>Board</span>
                      <span className="tabular-nums">{hud.boardRemaining.toFixed(1)}s</span>
                    </div>
                    <div className="h-1.5 w-full rounded-full bg-white/20 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-100 bg-[#5be0ff]"
                        style={{
                          width: `${Math.max(0, Math.min(100, (hud.boardRemaining / HOVERBOARD_DURATION) * 100))}%`,
                        }}
                      />
                    </div>
                  </div>
                </div>
              )}
              {activePowerupList.map((kind) => {
                const rem = hud.activePowerups[kind];
                const pct = Math.max(0, Math.min(100, (rem / POWERUP_DURATIONS[kind]) * 100));
                const meta = POWERUP_META[kind];
                return (
                  <div
                    key={kind}
                    className="flex items-center gap-2 px-2.5 py-1 rounded-lg bg-[#121c36]/82 border border-white/15 w-36"
                  >
                    {renderPowerupIcon(kind)}
                    <div className="flex-1 flex flex-col gap-0.5">
                      <div className="flex justify-between text-[11px] leading-none font-bold">
                        <span>{meta.label}</span>
                        <span className="tabular-nums">{rem.toFixed(1)}s</span>
                      </div>
                      <div className="h-1.5 w-full rounded-full bg-white/20 overflow-hidden">
                        <div
                          className="h-full rounded-full transition-all duration-100"
                          style={{ width: `${pct}%`, backgroundColor: meta.color }}
                        />
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>

        {/* Right: Boards, Coins, Keys, and Utility Square Buttons */}
        <div className="flex items-center gap-3 sm:gap-4">
          <span className="flex items-center gap-1.5 tabular-nums" data-testid="hud-boards" title="Hoverboards">
            <BoardIcon className="w-6 h-6 sm:w-7 sm:h-7" />
            <b className="text-white gali-stroke">{hud.boards}</b>
          </span>

          <span className="flex items-center gap-1.5 tabular-nums" data-testid="hud-coins">
            <CoinIcon className="w-6 h-6 sm:w-7 sm:h-7" />
            <b className="text-[#ffd23f] gali-stroke">{hud.runCoins}</b>
          </span>

          <span className="flex items-center gap-1.5 tabular-nums" data-testid="hud-keys">
            <KeyIcon className="w-6 h-6 sm:w-7 sm:h-7" />
            <i className="not-italic text-[#5be0ff] gali-stroke">{hud.keys}</i>
          </span>

          <div className="flex items-center gap-2 pointer-events-auto ml-1">
            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onToggleMute();
              }}
              aria-label={muted ? 'Unmute sound (M)' : 'Mute sound (M)'}
              className="w-10 h-10 sm:w-11 sm:h-11 flex items-center justify-center rounded-xl bg-[#121c36]/82 border border-white/20 shadow-md hover:bg-[#1b294d] active:translate-y-0.5 cursor-pointer"
            >
              <SoundIcon muted={muted} className="w-5 h-5" />
            </button>

            <button
              type="button"
              tabIndex={-1}
              onClick={(e) => {
                e.currentTarget.blur();
                onPause();
              }}
              aria-label="Pause game (P)"
              className="w-10 h-10 sm:w-11 sm:h-11 flex items-center justify-center rounded-xl bg-[#121c36]/82 border border-white/20 shadow-md hover:bg-[#1b294d] active:translate-y-0.5 cursor-pointer"
            >
              <PauseIcon className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Transient #msg Banner at top: 22% */}
      {banner && (
        <div
          id="msg"
          key={banner.id}
          className="fixed left-0 right-0 top-[22%] text-center px-4 pointer-events-none msg-banner-anim"
        >
          <span
            className={`inline-block text-2xl sm:text-3xl font-extrabold gali-stroke ${
              banner.tone === 'key'
                ? 'text-[#5be0ff]'
                : banner.tone === 'gold'
                ? 'text-[#ffd23f]'
                : banner.tone === 'warn'
                ? 'text-[#ff5a36]'
                : 'text-white'
            }`}
          >
            {banner.text}
          </span>
        </div>
      )}
    </div>
  );
};
