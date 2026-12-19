import { useCallback, useEffect, useRef, useState } from 'react';
import { HudOverlay } from './components/HudOverlay';
import { Screens } from './components/Screens';
import { SmashHitEngine } from './game/engine';
import { soundEngine } from './game/sound';
import {
  GameHudSnapshot,
  GameScreen,
  LEVELS,
  ScorePopup,
  SoundSettings,
  STARTING_BALLS,
  TOTAL_GAME_DISTANCE,
} from './game/types';

const INITIAL_HUD: GameHudSnapshot = {
  balls: STARTING_BALLS,
  score: 0,
  bestScore: 0,
  distance: 0,
  totalDistance: TOTAL_GAME_DISTANCE,
  level: 1,
  levelName: LEVELS[0].name,
  levelProgress: 0,
  comboCount: 0,
  comboMultiplier: 1,
  ballsThrown: 0,
  ballsHit: 0,
  accuracyPercent: 100,
  goldenCollected: 0,
  crystalsCollected: 0,
  levelsCompleted: 0,
  unlockedLevel: 1,
  checkpointLevel: 1,
  warningText: null,
  warningSeconds: 0,
  safePathHint: null,
  levelBanner: null,
  levelSubBanner: null,
  bossState: null,
  lossReason: null,
  screenFlash: 'none',
};

export default function App() {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const engineRef = useRef<SmashHitEngine | null>(null);

  const [screen, setScreen] = useState<GameScreen>('start');
  const screenRef = useRef<GameScreen>('start');
  const [hud, setHud] = useState<GameHudSnapshot>(INITIAL_HUD);
  const [soundSettings, setSoundSettings] = useState<SoundSettings>(() => soundEngine.getSettings());
  const [popups, setPopups] = useState<ScorePopup[]>([]);
  const [throwPulse, setThrowPulse] = useState(false);
  const [aimPx, setAimPx] = useState(() => ({
    x: typeof window !== 'undefined' ? window.innerWidth / 2 : 640,
    y: typeof window !== 'undefined' ? window.innerHeight / 2 : 360,
  }));

  const touchStartRef = useRef<{ x: number; y: number; id: number } | null>(null);
  const pulseTimerRef = useRef<number | null>(null);

  const triggerReticlePulse = useCallback(() => {
    setThrowPulse(true);
    if (pulseTimerRef.current !== null) {
      clearTimeout(pulseTimerRef.current);
    }
    pulseTimerRef.current = window.setTimeout(() => setThrowPulse(false), 120);
  }, []);

  useEffect(() => {
    screenRef.current = screen;
  }, [screen]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const engine = new SmashHitEngine(container, {
      onHudUpdate: (snapshot) => {
        setHud(snapshot);
      },
      onScreenChange: (next) => {
        screenRef.current = next;
        setScreen(next);
      },
      onScorePopup: (popup) => {
        setPopups((prev) => [...prev.slice(-7), popup]);
        window.setTimeout(() => {
          setPopups((prev) => prev.filter((item) => item.id !== popup.id));
        }, 920);
      },
    });
    engineRef.current = engine;

    return () => {
      engine.dispose();
      engineRef.current = null;
      soundEngine.dispose();
      if (pulseTimerRef.current !== null) {
        clearTimeout(pulseTimerRef.current);
      }
    };
  }, []);

  const handleUpdateSound = useCallback((patch: Partial<SoundSettings>) => {
    const updated = soundEngine.updateSettings(patch);
    setSoundSettings(updated);
  }, []);

  const handleToggleMute = useCallback(() => {
    const nextMuted = soundEngine.toggleMute();
    setSoundSettings((prev) => ({ ...prev, muted: nextMuted }));
  }, []);

  const handleStartFresh = useCallback(() => {
    setPopups([]);
    engineRef.current?.startFreshGame();
  }, []);

  const handleStartLevel = useCallback((levelNum: number) => {
    setPopups([]);
    engineRef.current?.startLevel(levelNum);
  }, []);

  const handleRestartLevel = useCallback(() => {
    setPopups([]);
    engineRef.current?.restartCurrentLevel();
  }, []);

  const handleMainMenu = useCallback(() => {
    setPopups([]);
    engineRef.current?.returnToMainMenu();
  }, []);

  const handlePauseToggle = useCallback(() => {
    engineRef.current?.togglePause();
  }, []);

  const handleRestartRun = useCallback(() => {
    setPopups([]);
    engineRef.current?.restartRun();
  }, []);

  const handleMobileThrow = useCallback(() => {
    if (screenRef.current !== 'playing') return;
    engineRef.current?.throwBall();
    triggerReticlePulse();
  }, [triggerReticlePulse]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (
        e.code === 'ArrowUp' ||
        e.code === 'ArrowDown' ||
        e.code === 'ArrowLeft' ||
        e.code === 'ArrowRight' ||
        e.code === 'Space'
      ) {
        e.preventDefault();
      }

      if (e.repeat) return;

      if (e.code === 'Space') {
        if (screenRef.current === 'playing') {
          engineRef.current?.throwBall();
          triggerReticlePulse();
        }
        return;
      }

      if (e.code === 'KeyP' || e.code === 'Escape') {
        if (screenRef.current === 'playing' || screenRef.current === 'paused') {
          engineRef.current?.togglePause();
        }
        return;
      }

      if (e.code === 'KeyR') {
        if (screenRef.current !== 'start') {
          setPopups([]);
          engineRef.current?.restartRun();
        }
        return;
      }

      if (e.code === 'KeyM') {
        const nextMuted = soundEngine.toggleMute();
        setSoundSettings((prev) => ({ ...prev, muted: nextMuted }));
      }
    };

    window.addEventListener('keydown', onKeyDown, { passive: false });
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [triggerReticlePulse]);

  return (
    <div className="relative h-screen w-screen overflow-hidden bg-[#040812] select-none">
      <div
        ref={mountRef}
        className={`absolute inset-0 ${screen === 'playing' ? 'cursor-crosshair' : 'cursor-default'}`}
        onPointerMove={(e) => {
          if (screenRef.current !== 'playing') return;
          setAimPx({ x: e.clientX, y: e.clientY });
          engineRef.current?.setAimFromClientCoords(e.clientX, e.clientY);
        }}
        onPointerDown={(e) => {
          if (screenRef.current !== 'playing') return;
          setAimPx({ x: e.clientX, y: e.clientY });
          engineRef.current?.setAimFromClientCoords(e.clientX, e.clientY);

          if (e.pointerType === 'mouse') {
            if (e.button === 0) {
              engineRef.current?.throwBall(e.clientX, e.clientY);
              triggerReticlePulse();
            }
          } else {
            touchStartRef.current = { x: e.clientX, y: e.clientY, id: e.pointerId };
          }
        }}
        onPointerUp={(e) => {
          if (screenRef.current !== 'playing') return;
          if (e.pointerType !== 'mouse' && touchStartRef.current?.id === e.pointerId) {
            const dx = e.clientX - touchStartRef.current.x;
            const dy = e.clientY - touchStartRef.current.y;
            touchStartRef.current = null;
            if (dx * dx + dy * dy < 24 * 24) {
              engineRef.current?.throwBall(e.clientX, e.clientY);
              triggerReticlePulse();
            }
          }
        }}
        onPointerCancel={() => {
          touchStartRef.current = null;
        }}
      />

      {screen === 'playing' && (
        <HudOverlay
          hud={hud}
          aimPx={aimPx}
          popups={popups}
          muted={soundSettings.muted}
          throwPulse={throwPulse}
          onPause={handlePauseToggle}
          onRestart={handleRestartRun}
          onToggleMute={handleToggleMute}
          onMobileThrow={handleMobileThrow}
        />
      )}

      <Screens
        screen={screen}
        hud={hud}
        soundSettings={soundSettings}
        onStartFresh={handleStartFresh}
        onStartLevel={handleStartLevel}
        onRestartLevel={handleRestartLevel}
        onMainMenu={handleMainMenu}
        onResume={handlePauseToggle}
        onUpdateSound={handleUpdateSound}
      />
    </div>
  );
}
