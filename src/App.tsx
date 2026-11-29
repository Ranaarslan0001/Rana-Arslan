import { useCallback, useEffect, useRef, useState } from 'react';
import { DailyMissionsModal } from './components/DailyMissionsModal';
import { GameHud } from './components/GameHud';
import { GameModals } from './components/GameModals';
import { LeaderboardModal } from './components/LeaderboardModal';
import { LoginStreakModal } from './components/LoginStreakModal';
import { RewardedAdModal } from './components/RewardedAdModal';
import { TitleOverlay } from './components/TitleOverlay';
import { soundEngine } from './game/audio';
import { GaliEngine } from './game/GaliEngine';
import { recordLeaderboardScore } from './game/leaderboard';
import { claimDailyLoginReward } from './game/loginStreak';
import {
  ZERO_RUN_MISSION_STATS,
  applyMissionProgress,
  claimMissionReward,
  countMissionSummary,
  getLocalDateKey,
  normalizeDailyMissions,
} from './game/missions';
import {
  buyBoardWithKeys,
  computeReviveKeyCost,
  grantAdReward,
  loadSaveData,
  persistSaveData,
  unlockOrSelectCharacter,
} from './game/runnerLogic';
import {
  AdRewardKind,
  BannerMessage,
  CharacterId,
  GameScreenState,
  HudSnapshot,
  PlayerSaveData,
  RunMissionStats,
  RunSnapshot,
} from './game/types';

export default function App() {
  const autostart =
    typeof window !== 'undefined' &&
    new URLSearchParams(window.location.search).get('autostart') === '1';

  const [save, setSave] = useState<PlayerSaveData>(() => loadSaveData());
  const [screenState, setScreenState] = useState<GameScreenState>(
    autostart ? 'playing' : 'title'
  );
  const [hud, setHud] = useState<HudSnapshot>(() => ({
    score: 0,
    distance: 0,
    runCoins: 0,
    totalCoins: save.totalCoins,
    keys: save.keys,
    boards: save.boards,
    multiplier: 1,
    speed: 16,
    activePowerups: { magnet: 0, multiplier: 0, jetpack: 0, sneakers: 0 },
    boardRemaining: 0,
    boardCooldown: 0,
    revivesUsed: 0,
    runStats: { ...ZERO_RUN_MISSION_STATS },
  }));
  const [banner, setBanner] = useState<BannerMessage | null>(null);
  const [runSnapshot, setRunSnapshot] = useState<RunSnapshot | null>(null);
  const [activeAdReward, setActiveAdReward] = useState<AdRewardKind | null>(null);
  const [adReviveUsed, setAdReviveUsed] = useState(false);
  const [missionsOpen, setMissionsOpen] = useState(false);
  const [leaderboardOpen, setLeaderboardOpen] = useState(false);
  const [streakOpen, setStreakOpen] = useState(false);

  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<GaliEngine | null>(null);
  const saveRef = useRef(save);
  const screenRef = useRef(screenState);
  const bannerTimerRef = useRef<number | null>(null);
  const prevRunStatsRef = useRef<RunMissionStats>({ ...ZERO_RUN_MISSION_STATS });
  const missionBannerIdRef = useRef(10000);

  useEffect(() => {
    saveRef.current = save;
    persistSaveData(save);
    soundEngine.setMuted(save.muted);
    engineRef.current?.syncBank(save.totalCoins, save.keys, save.boards);
  }, [save]);

  useEffect(() => {
    screenRef.current = screenState;
    document.body.dataset.state = screenState;
    engineRef.current?.setScreenState(screenState);
  }, [screenState]);

  useEffect(() => {
    document.body.dataset.board = hud.boardRemaining > 0 ? 'active' : 'off';
  }, [hud.boardRemaining]);

  const showBanner = useCallback((msg: BannerMessage) => {
    setBanner(msg);
    if (bannerTimerRef.current !== null) {
      window.clearTimeout(bannerTimerRef.current);
    }
    bannerTimerRef.current = window.setTimeout(() => {
      setBanner(null);
    }, 1600);
  }, []);

  const syncMissionProgress = useCallback(
    (nextStats: RunMissionStats) => {
      const prevStats = prevRunStatsRef.current;
      prevRunStatsRef.current = nextStats;
      const todayKey = getLocalDateKey();
      const baseMissions = normalizeDailyMissions(saveRef.current.dailyMissions, todayKey);
      const res = applyMissionProgress(baseMissions, prevStats, nextStats);
      if (!res.changed) return;

      setSave((prev) => {
        const normalized = normalizeDailyMissions(prev.dailyMissions, todayKey);
        const applied = applyMissionProgress(normalized, prevStats, nextStats);
        if (!applied.changed && normalized === prev.dailyMissions) return prev;
        return { ...prev, dailyMissions: applied.state };
      });

      if (res.newlyCompleted.length > 0) {
        soundEngine.playPowerup();
        showBanner({
          id: missionBannerIdRef.current++,
          text: `Mission Complete: ${res.newlyCompleted[0].title}!`,
          tone: 'gold',
        });
      }
    },
    [showBanner]
  );

  // Mount WebGL scene once outside React HUD re-renders
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    const initialSave = saveRef.current;
    const engine = new GaliEngine(
      mount,
      initialSave.selectedCharacter,
      initialSave.totalCoins,
      initialSave.keys,
      initialSave.boards,
      {
        onHudUpdate: (nextHud) => {
          setHud(nextHud);
          syncMissionProgress(nextHud.runStats);
        },
        onBanner: (msg) => showBanner(msg),
        onCoinCollected: (amount) => {
          setSave((prev) => ({ ...prev, totalCoins: prev.totalCoins + amount }));
        },
        onKeyCollected: () => {
          setSave((prev) => ({ ...prev, keys: prev.keys + 1 }));
        },
        onBoardConsumed: () => {
          setSave((prev) => ({ ...prev, boards: Math.max(0, prev.boards - 1) }));
        },
        onCrash: (causeLabel, finalHud) => {
          syncMissionProgress(finalHud.runStats);
          const currentSave = saveRef.current;
          const isNewBest = finalHud.score > currentSave.bestScore;
          const bestScore = Math.max(currentSave.bestScore, finalHud.score);
          const dateKey = getLocalDateKey();
          setSave((prev) => {
            const lb = recordLeaderboardScore(prev.highScores, {
              score: finalHud.score,
              distance: finalHud.distance,
              runCoins: finalHud.runCoins,
              characterId: prev.selectedCharacter,
              dateKey,
            });
            return {
              ...prev,
              bestScore: Math.max(prev.bestScore, finalHud.score),
              highScores: lb.entries,
            };
          });
          setRunSnapshot({
            score: finalHud.score,
            bestScore,
            isNewBest,
            distance: finalHud.distance,
            runCoins: finalHud.runCoins,
            keysRemaining: finalHud.keys,
            boardsRemaining: finalHud.boards,
            revivesUsed: finalHud.revivesUsed,
            causeLabel,
          });
          setScreenState('gameover');
        },
      }
    );

    engineRef.current = engine;

    if (autostart) {
      prevRunStatsRef.current = { ...ZERO_RUN_MISSION_STATS };
      engine.startNewRun();
    }

    return () => {
      if (bannerTimerRef.current !== null) {
        window.clearTimeout(bannerTimerRef.current);
      }
      engine.dispose();
      engineRef.current = null;
    };
  }, [autostart, showBanner, syncMissionProgress]);

  const startRun = useCallback(() => {
    if (document.activeElement instanceof HTMLElement) {
      document.activeElement.blur();
    }
    prevRunStatsRef.current = { ...ZERO_RUN_MISSION_STATS };
    const todayKey = getLocalDateKey();
    setSave((prev) => {
      const normalized = normalizeDailyMissions(prev.dailyMissions, todayKey);
      return normalized.dateKey !== prev.dailyMissions.dateKey
        ? { ...prev, dailyMissions: normalized }
        : prev;
    });
    setRunSnapshot(null);
    setBanner(null);
    setAdReviveUsed(false);
    setMissionsOpen(false);
    setLeaderboardOpen(false);
    setStreakOpen(false);
    setScreenState('playing');
    engineRef.current?.startNewRun();
  }, []);

  const handleToggleMute = useCallback(() => {
    setSave((prev) => ({ ...prev, muted: !prev.muted }));
  }, []);

  const handleSelectCharacter = useCallback((charId: CharacterId) => {
    const res = unlockOrSelectCharacter(saveRef.current, charId);
    if (res.ok) {
      setSave(res.save);
      engineRef.current?.setCharacter(res.save.selectedCharacter);
      soundEngine.unlock();
      soundEngine.playCoin();
    }
    return { ok: res.ok, reason: res.reason };
  }, []);

  const handleBuyBoard = useCallback(() => {
    const res = buyBoardWithKeys(saveRef.current);
    if (res.ok) {
      setSave(res.save);
      soundEngine.unlock();
      soundEngine.playPowerup();
    }
    return { ok: res.ok, reason: res.reason };
  }, []);

  const handleClaimAdReward = useCallback((reward: AdRewardKind) => {
    setActiveAdReward(null);
    soundEngine.unlock();
    if (reward === 'revive') {
      setAdReviveUsed(true);
      setRunSnapshot(null);
      setScreenState('playing');
      engineRef.current?.reviveFromAd();
      return;
    }
    setSave((prev) => grantAdReward(prev, reward));
    soundEngine.playPowerup();
  }, []);

  const handleReviveWithKey = useCallback(() => {
    if (!runSnapshot) return;
    const cost = computeReviveKeyCost(runSnapshot.revivesUsed);
    if (saveRef.current.keys < cost) return;
    setSave((prev) => ({ ...prev, keys: prev.keys - cost }));
    setRunSnapshot(null);
    setScreenState('playing');
    engineRef.current?.reviveWithKey(cost);
  }, [runSnapshot]);

  const handleOpenMissions = useCallback(() => {
    const todayKey = getLocalDateKey();
    setSave((prev) => {
      const normalized = normalizeDailyMissions(prev.dailyMissions, todayKey);
      return normalized.dateKey !== prev.dailyMissions.dateKey
        ? { ...prev, dailyMissions: normalized }
        : prev;
    });
    setMissionsOpen(true);
  }, []);

  const handleClaimMission = useCallback((missionId: string) => {
    const res = claimMissionReward(saveRef.current, missionId);
    if (!res.ok) return;
    setSave(res.save);
    soundEngine.unlock();
    soundEngine.playPowerup();
  }, []);

  const handleClaimStreak = useCallback(() => {
    const res = claimDailyLoginReward(saveRef.current, getLocalDateKey());
    if (!res.ok) return;
    setSave(res.save);
    soundEngine.unlock();
    soundEngine.playPowerup();
  }, []);

  // Global keyboard shortcuts (Title Enter/Space, Pause Esc/P, Mute M)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat) return;

      if (e.code === 'KeyM') {
        handleToggleMute();
        return;
      }

      if (missionsOpen || leaderboardOpen || streakOpen || activeAdReward !== null) {
        if (e.code === 'Escape') {
          if (missionsOpen) setMissionsOpen(false);
          if (leaderboardOpen) setLeaderboardOpen(false);
          if (streakOpen) setStreakOpen(false);
        }
        return;
      }

      const cur = screenRef.current;
      if (cur === 'title' && (e.code === 'Enter' || e.code === 'Space')) {
        e.preventDefault();
        startRun();
      } else if (cur === 'playing' && (e.code === 'Escape' || e.code === 'KeyP')) {
        e.preventDefault();
        setScreenState('paused');
      } else if (cur === 'paused' && (e.code === 'Escape' || e.code === 'KeyP')) {
        e.preventDefault();
        setScreenState('playing');
      } else if (cur === 'gameover' && e.code === 'Enter') {
        e.preventDefault();
        startRun();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [activeAdReward, handleToggleMute, leaderboardOpen, missionsOpen, startRun, streakOpen]);

  const claimableMissionsCount = countMissionSummary(save.dailyMissions).claimable;

  return (
    <main className="relative w-full h-full overflow-hidden bg-[#7ad0ff]">
      {/* Isolated WebGL canvas mount */}
      <div
        ref={canvasMountRef}
        data-testid="gali-canvas-mount"
        className="absolute inset-0 w-full h-full"
      />

      {screenState === 'title' && (
        <TitleOverlay
          save={save}
          onStart={startRun}
          onSelectCharacter={handleSelectCharacter}
          onBuyBoard={handleBuyBoard}
          onWatchAd={(kind) => setActiveAdReward(kind)}
          onOpenMissions={handleOpenMissions}
          onOpenLeaderboard={() => setLeaderboardOpen(true)}
          onOpenStreak={() => setStreakOpen(true)}
          onToggleMute={handleToggleMute}
        />
      )}

      {(screenState === 'playing' || screenState === 'paused' || screenState === 'gameover') && (
        <GameHud
          hud={hud}
          muted={save.muted}
          banner={banner}
          onPause={() => setScreenState((s) => (s === 'playing' ? 'paused' : 'playing'))}
          onToggleMute={handleToggleMute}
        />
      )}

      <GameModals
        screenState={screenState}
        runSnapshot={runSnapshot}
        canAdRevive={!adReviveUsed}
        claimableMissionsCount={claimableMissionsCount}
        onResume={() => setScreenState('playing')}
        onRestart={startRun}
        onBackToTitle={() => {
          setRunSnapshot(null);
          setBanner(null);
          setScreenState('title');
        }}
        onReviveWithKey={handleReviveWithKey}
        onWatchAdRevive={() => setActiveAdReward('revive')}
        onOpenMissions={handleOpenMissions}
        onOpenLeaderboard={() => setLeaderboardOpen(true)}
      />

      <DailyMissionsModal
        open={missionsOpen}
        missionsState={save.dailyMissions}
        onClaim={handleClaimMission}
        onClose={() => setMissionsOpen(false)}
      />

      <LeaderboardModal
        open={leaderboardOpen}
        entries={save.highScores}
        bestScore={save.bestScore}
        onClose={() => setLeaderboardOpen(false)}
      />

      <LoginStreakModal
        open={streakOpen}
        loginStreak={save.loginStreak}
        todayKey={getLocalDateKey()}
        onClaim={handleClaimStreak}
        onClose={() => setStreakOpen(false)}
      />

      <RewardedAdModal
        rewardKind={activeAdReward}
        onClaim={handleClaimAdReward}
        onClose={() => setActiveAdReward(null)}
      />
    </main>
  );
}
