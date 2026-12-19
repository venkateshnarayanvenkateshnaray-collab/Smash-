import React from 'react';
import { AlertTriangle, Pause, RotateCcw, ShieldAlert, Volume2, VolumeX } from 'lucide-react';
import { GameHudSnapshot, ScorePopup } from '../game/types';

interface HudOverlayProps {
  hud: GameHudSnapshot;
  aimPx: { x: number; y: number };
  popups: ScorePopup[];
  muted: boolean;
  throwPulse: boolean;
  onPause: () => void;
  onRestart: () => void;
  onToggleMute: () => void;
  onMobileThrow: () => void;
}

export const HudOverlay: React.FC<HudOverlayProps> = ({
  hud,
  aimPx,
  popups,
  muted,
  throwPulse,
  onPause,
  onRestart,
  onToggleMute,
  onMobileThrow,
}) => {
  const lowBalls = hud.balls <= 6;

  const flashClass =
    hud.screenFlash === 'damage'
      ? 'shadow-[inset_0_0_100px_rgba(239,68,68,0.62)]'
      : hud.screenFlash === 'golden'
        ? 'shadow-[inset_0_0_95px_rgba(251,191,36,0.45)]'
        : hud.screenFlash === 'crystal'
          ? 'shadow-[inset_0_0_70px_rgba(56,189,248,0.35)]'
          : hud.screenFlash === 'portal'
            ? 'shadow-[inset_0_0_115px_rgba(125,211,252,0.58)]'
            : '';

  return (
    <div
      className={`pointer-events-none fixed inset-0 z-10 overflow-hidden transition-shadow duration-150 ${flashClass}`}
    >
      {/* Top Perimeter HUD Bar */}
      <div className="flex items-start justify-between gap-3 p-3 sm:p-5">
        {/* Top-Left: Balls, Score, Distance & Combo Multiplier */}
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <div
              className={`flex items-center gap-2.5 rounded-xl border px-3.5 py-2 ${
                lowBalls
                  ? 'border-red-400/60 bg-[#1c0910]/88 text-red-100'
                  : 'border-sky-300/25 bg-[#070f20]/82 text-slate-100'
              }`}
            >
              <svg width="24" height="24" viewBox="0 0 28 28" aria-hidden="true" className="shrink-0">
                <defs>
                  <radialGradient id="hudBallGrad" cx="35%" cy="30%" r="65%">
                    <stop offset="0%" stopColor="#ffffff" />
                    <stop offset="45%" stopColor="#cbd5e1" />
                    <stop offset="100%" stopColor="#334155" />
                  </radialGradient>
                </defs>
                <circle cx="14" cy="14" r="11" fill="url(#hudBallGrad)" stroke="#94a3b8" strokeWidth="1" />
              </svg>
              <div className="flex items-baseline gap-1.5">
                <span className="font-mono-num text-2xl sm:text-3xl font-bold leading-none">
                  {hud.balls}
                </span>
                <span className="text-xs font-medium text-sky-200/75">Balls</span>
              </div>
            </div>

            {hud.comboMultiplier > 1 && (
              <div className="rounded-xl border border-amber-300/45 bg-[#1b1306]/88 px-3 py-2 text-center">
                <div className="font-mono-num text-lg sm:text-xl font-bold leading-none text-amber-300">
                  x{hud.comboMultiplier}
                </div>
                <div className="text-[10px] font-medium text-amber-100/80 mt-0.5">Combo</div>
              </div>
            )}
          </div>

          <div className="flex items-center gap-2 rounded-lg border border-sky-300/20 bg-[#070f20]/78 px-3 py-1.5 text-xs sm:text-sm text-slate-200">
            <span className="text-sky-200/70">Score</span>
            <span className="font-mono-num font-semibold text-white">{hud.score.toLocaleString()}</span>
            <span className="text-sky-300/35" aria-hidden="true">·</span>
            <span className="text-sky-200/70">Dist</span>
            <span className="font-mono-num font-semibold text-sky-200">
              {hud.distance}m / {hud.totalDistance}m
            </span>
          </div>
        </div>

        {/* Top-Center: Level Progress & Boss Bar */}
        <div className="hidden sm:flex flex-col items-center gap-1.5 rounded-xl border border-sky-300/22 bg-[#070f20]/82 px-4 py-2 min-w-[245px]">
          <div className="flex items-center gap-2 text-xs sm:text-sm font-medium text-slate-100 whitespace-nowrap">
            <span className="font-display font-semibold text-sky-300">Level {hud.level}/10</span>
            <span className="text-sky-300/40" aria-hidden="true">·</span>
            <span>{hud.levelName}</span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-slate-800">
            <div
              className="h-full rounded-full bg-sky-400 transition-transform duration-150 origin-left"
              style={{ transform: `scaleX(${Math.max(0.03, hud.levelProgress)})` }}
            />
          </div>
        </div>

        {/* Top-Right: Mute, Restart & Pause Controls */}
        <div className="pointer-events-auto flex items-center gap-2">
          <button
            type="button"
            onClick={onToggleMute}
            aria-label={muted ? 'Unmute sound' : 'Mute sound'}
            title={muted ? 'Unmute (M)' : 'Mute (M)'}
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-sky-300/25 bg-[#070f20]/85 text-slate-100 transition-colors hover:border-sky-300/60 hover:bg-[#0d1c38] cursor-pointer"
          >
            {muted ? <VolumeX className="h-5 w-5 text-slate-400" /> : <Volume2 className="h-5 w-5 text-sky-300" />}
          </button>

          <button
            type="button"
            onClick={onRestart}
            aria-label="Restart run"
            title="Restart (R)"
            className="flex min-h-[44px] min-w-[44px] items-center justify-center rounded-xl border border-sky-300/25 bg-[#070f20]/85 text-slate-100 transition-colors hover:border-sky-300/60 hover:bg-[#0d1c38] cursor-pointer"
          >
            <RotateCcw className="h-5 w-5 text-slate-200" />
          </button>

          <button
            type="button"
            onClick={onPause}
            aria-label="Pause game"
            title="Pause (P / Esc)"
            className="flex min-h-[44px] items-center gap-2 rounded-xl border border-sky-300/25 bg-[#070f20]/85 px-3.5 text-sm font-medium text-slate-100 transition-colors hover:border-sky-300/60 hover:bg-[#0d1c38] cursor-pointer whitespace-nowrap"
          >
            <Pause className="h-4 w-4 text-sky-300" />
            <span className="hidden sm:inline">Pause</span>
          </button>
        </div>
      </div>

      {/* Mobile Level Readout */}
      <div className="sm:hidden flex justify-center -mt-1 px-3">
        <div className="flex items-center gap-2 rounded-lg border border-sky-300/20 bg-[#070f20]/82 px-3 py-1 text-xs text-slate-100">
          <span className="font-display font-semibold text-sky-300">Level {hud.level}/10</span>
          <span className="text-sky-300/40" aria-hidden="true">·</span>
          <span>{hud.levelName}</span>
        </div>
      </div>

      {/* Level 10 Boss Encounter Bar */}
      {hud.bossState?.active && (
        <div className="mt-2 flex justify-center px-4">
          <div className="w-full max-w-md rounded-xl border border-red-400/50 bg-[#1a080e]/90 px-4 py-2.5 text-center shadow-lg">
            <div className="flex items-center justify-center gap-2 text-xs font-display font-bold tracking-wide text-red-200">
              <ShieldAlert className="h-4 w-4 text-amber-400" />
              <span>MECHANICAL GLASS TOWER · HIT CORE #{hud.bossState.currentStep} OF 4</span>
            </div>
            <div className="mt-1.5 grid grid-cols-4 gap-1.5">
              {[1, 2, 3, 4].map((step) => {
                const destroyed = step < hud.bossState!.currentStep;
                const active = step === hud.bossState!.currentStep;
                return (
                  <div
                    key={step}
                    className={`h-2 rounded-full ${
                      destroyed
                        ? 'bg-slate-700'
                        : active
                          ? 'bg-amber-400'
                          : 'bg-red-500/55'
                    }`}
                  />
                );
              })}
            </div>
          </div>
        </div>
      )}

      {/* 3-Second Red Danger Warning Indicator + Safe Pathway Hint */}
      {hud.warningText && (
        <div className="mt-3 flex justify-center px-4">
          <div className="flex flex-col items-center rounded-xl border border-red-500/80 bg-[#26070d]/92 px-4 py-2 text-center shadow-lg">
            <div className="flex items-center gap-2 text-xs sm:text-sm font-bold text-red-100">
              <AlertTriangle className="h-4 w-4 shrink-0 text-red-400" />
              <span>{hud.warningText}</span>
              <span className="font-mono-num text-amber-300">
                {hud.warningSeconds.toFixed(1)}s
              </span>
            </div>
            {hud.safePathHint && (
              <div className="text-[11px] font-medium text-sky-300 mt-0.5">
                Safe Path: {hud.safePathHint}
              </div>
            )}
          </div>
        </div>
      )}

      {/* Level Transition Banner */}
      {hud.levelBanner && (
        <div className="mt-5 flex justify-center px-4">
          <div className="rounded-xl border border-sky-300/40 bg-[#061126]/88 px-6 py-2.5 text-center">
            <div className="font-display text-lg sm:text-2xl font-bold tracking-wide text-white">
              {hud.levelBanner}
            </div>
            {hud.levelSubBanner && (
              <div className="text-xs text-sky-300/90 mt-0.5">{hud.levelSubBanner}</div>
            )}
          </div>
        </div>
      )}

      {/* Dynamic Aiming Reticle */}
      <div
        className="pointer-events-none fixed -translate-x-1/2 -translate-y-1/2 transition-transform duration-75"
        style={{
          left: `${aimPx.x}px`,
          top: `${aimPx.y}px`,
          transform: `translate(-50%, -50%) scale(${throwPulse ? 1.28 : 1})`,
        }}
      >
        <svg width="46" height="46" viewBox="0 0 46 46" aria-hidden="true">
          <circle
            cx="23"
            cy="23"
            r="14"
            fill="none"
            stroke="rgba(125, 211, 252, 0.82)"
            strokeWidth="1.5"
            strokeDasharray="6 4"
          />
          <circle cx="23" cy="23" r="2.5" fill="#e0f2fe" />
          <path
            d="M23 4 V10 M23 36 V42 M4 23 H10 M36 23 H42"
            stroke="rgba(224, 242, 254, 0.9)"
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </svg>
      </div>

      {/* Floating Score & Feedback Popups */}
      {popups.map((p) => {
        const toneColor =
          p.tone === 'golden'
            ? 'text-amber-300'
            : p.tone === 'crystal'
              ? 'text-sky-300'
              : p.tone === 'reinforced'
                ? 'text-purple-300'
                : p.tone === 'boss'
                  ? 'text-orange-300'
                  : p.tone === 'danger'
                    ? 'text-red-400'
                    : 'text-slate-100';
        return (
          <div
            key={p.id}
            className="animate-score-pop pointer-events-none fixed text-center"
            style={{ left: `${p.x}px`, top: `${p.y}px` }}
          >
            <div className={`font-display text-base sm:text-lg font-bold drop-shadow ${toneColor}`}>
              {p.text}
            </div>
            {p.subtext && (
              <div className="font-mono-num text-xs text-slate-200/85">{p.subtext}</div>
            )}
          </div>
        );
      })}

      {/* Bottom Controls Strip + Mobile On-Screen Throw Button */}
      <div className="fixed inset-x-0 bottom-3 flex items-end justify-between px-4 sm:px-6">
        <div className="hidden md:block text-xs text-slate-300/75 bg-[#070f20]/75 border border-sky-300/15 rounded-lg px-3 py-1.5">
          Aim: Mouse · Throw: Click / Space · Pause: P / Esc · Restart: R · Mute: M
        </div>
        <div className="md:hidden text-[11px] text-slate-300/80 bg-[#070f20]/78 border border-sky-300/15 rounded-lg px-2.5 py-1">
          Drag to aim · Tap to throw
        </div>

        <button
          type="button"
          onPointerDown={(e) => {
            e.stopPropagation();
            onMobileThrow();
          }}
          aria-label="Throw metal ball"
          className="pointer-events-auto lg:hidden flex h-16 w-16 items-center justify-center rounded-full border-2 border-sky-300/65 bg-[#0b1b36]/92 text-xs font-display font-bold tracking-wide text-sky-100 shadow-lg active:scale-95 cursor-pointer"
        >
          THROW
        </button>
      </div>
    </div>
  );
};
