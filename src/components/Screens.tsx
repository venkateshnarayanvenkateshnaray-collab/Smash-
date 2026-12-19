import React, { useState } from 'react';
import {
  Award,
  BookOpen,
  Grid,
  Home,
  Lock,
  Play,
  RotateCcw,
  Sliders,
  Trophy,
  Volume2,
  VolumeX,
} from 'lucide-react';
import { GameHudSnapshot, GameScreen, LEVELS, SoundSettings } from '../game/types';

interface ScreensProps {
  screen: GameScreen;
  hud: GameHudSnapshot;
  soundSettings: SoundSettings;
  onStartFresh: () => void;
  onStartLevel: (levelNum: number) => void;
  onRestartLevel: () => void;
  onMainMenu: () => void;
  onResume: () => void;
  onUpdateSound: (patch: Partial<SoundSettings>) => void;
}

type StartTab = 'home' | 'howto' | 'levels' | 'sound';

export const Screens: React.FC<ScreensProps> = ({
  screen,
  hud,
  soundSettings,
  onStartFresh,
  onStartLevel,
  onRestartLevel,
  onMainMenu,
  onResume,
  onUpdateSound,
}) => {
  const [tab, setTab] = useState<StartTab>('home');

  if (screen === 'playing') return null;

  if (screen === 'start') {
    return (
      <div className="fixed inset-0 z-20 flex items-center justify-center p-3 sm:p-6 bg-[#030712]/52">
        <div className="w-full max-w-2xl rounded-2xl border border-sky-300/25 bg-[#060e20]/92 p-5 sm:p-8 shadow-2xl max-h-[94vh] overflow-y-auto">
          {/* Title Lockup */}
          <div className="flex flex-col items-center text-center">
            <svg
              viewBox="0 0 430 68"
              className="w-full max-w-[340px] h-auto"
              role="img"
              aria-label="SMASH HIT"
            >
              <defs>
                <linearGradient id="glassTitleGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                  <stop offset="0%" stopColor="#ffffff" />
                  <stop offset="48%" stopColor="#bae6fd" />
                  <stop offset="100%" stopColor="#38bdf8" />
                </linearGradient>
              </defs>
              <polygon
                points="28,10 46,34 28,58 10,34"
                fill="rgba(56, 189, 248, 0.22)"
                stroke="#7dd3fc"
                strokeWidth="2"
              />
              <polygon points="28,18 38,34 28,50 18,34" fill="rgba(224, 242, 254, 0.5)" />
              <text
                x="62"
                y="48"
                fill="url(#glassTitleGrad)"
                fontFamily="Outfit, sans-serif"
                fontSize="42"
                fontWeight="800"
                letterSpacing="4"
              >
                SMASH HIT
              </text>
            </svg>
            <div className="mt-1 font-display text-xs sm:text-sm font-bold tracking-[0.28em] text-amber-300 uppercase">
              Extreme Edition
            </div>
            <p className="mt-2 text-sm sm:text-base font-medium text-sky-100">
              Aim, Shoot, Smash and Survive
            </p>
          </div>

          {/* Navigation Tabs */}
          <div className="mt-5 grid grid-cols-4 gap-1.5 rounded-xl bg-[#0a152b] p-1 border border-sky-300/15">
            <button
              type="button"
              onClick={() => setTab('home')}
              className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg px-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'home' ? 'bg-sky-400 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              <Play className="h-3.5 w-3.5" />
              <span>Play</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('howto')}
              className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg px-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'howto' ? 'bg-sky-400 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              <BookOpen className="h-3.5 w-3.5" />
              <span>How to Play</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('levels')}
              className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg px-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'levels' ? 'bg-sky-400 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              <Grid className="h-3.5 w-3.5" />
              <span>Levels</span>
            </button>
            <button
              type="button"
              onClick={() => setTab('sound')}
              className={`flex min-h-[40px] items-center justify-center gap-1.5 rounded-lg px-2 text-xs sm:text-sm font-semibold transition-colors cursor-pointer whitespace-nowrap ${
                tab === 'sound' ? 'bg-sky-400 text-slate-950' : 'text-slate-300 hover:text-white'
              }`}
            >
              <Sliders className="h-3.5 w-3.5" />
              <span>Sound</span>
            </button>
          </div>

          {/* Tab Content */}
          {tab === 'home' && (
            <div className="mt-5">
              <div className="grid grid-cols-3 gap-3 border-t border-b border-sky-300/15 py-4 text-center">
                <div>
                  <div className="text-xs text-slate-400">Best Score</div>
                  <div className="font-mono-num mt-0.5 flex items-center justify-center gap-1.5 text-lg font-bold text-amber-300">
                    <Trophy className="h-4 w-4" />
                    <span>{hud.bestScore.toLocaleString()}</span>
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">Unlocked</div>
                  <div className="font-mono-num mt-0.5 text-lg font-bold text-sky-300">
                    {hud.unlockedLevel} / 10
                  </div>
                </div>
                <div>
                  <div className="text-xs text-slate-400">Starting Balls</div>
                  <div className="font-mono-num mt-0.5 text-lg font-bold text-white">30</div>
                </div>
              </div>

              <div className="mt-5 flex flex-col items-center gap-3">
                <button
                  type="button"
                  onClick={onStartFresh}
                  className="flex min-h-[52px] w-full max-w-xs items-center justify-center gap-2.5 rounded-xl bg-sky-400 px-8 py-3 font-display text-lg font-bold text-slate-950 transition-colors hover:bg-sky-300 cursor-pointer"
                >
                  <Play className="h-5 w-5 fill-slate-950" />
                  <span>Start Game</span>
                </button>

                {hud.checkpointLevel > 1 && (
                  <button
                    type="button"
                    onClick={() => onStartLevel(hud.checkpointLevel)}
                    className="flex min-h-[46px] w-full max-w-xs items-center justify-center gap-2 rounded-xl border border-sky-300/35 bg-[#0d1c38] px-6 text-sm font-semibold text-sky-100 hover:border-sky-300/65 cursor-pointer"
                  >
                    <span>Continue Checkpoint (Level {hud.checkpointLevel})</span>
                  </button>
                )}
              </div>
            </div>
          )}

          {tab === 'howto' && (
            <div className="mt-5 space-y-4 text-xs sm:text-sm text-slate-200">
              <div className="grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-sky-300/15 bg-[#0a152b]/75 p-3.5">
                  <div className="font-display font-semibold text-sky-300 mb-1.5">Glass & Crystals</div>
                  <ul className="space-y-1 text-slate-200/90">
                    <li>Normal Glass (Blue/White): 1 hit to smash</li>
                    <li>Reinforced Glass (Purple): 2 hits required</li>
                    <li>Blue Diamond Crystal: +3 metal balls</li>
                    <li>Golden Diamond Crystal: +8 metal balls</li>
                  </ul>
                </div>
                <div className="rounded-xl border border-sky-300/15 bg-[#0a152b]/75 p-3.5">
                  <div className="font-display font-semibold text-red-300 mb-1.5">Hazards & Boss</div>
                  <ul className="space-y-1 text-slate-200/90">
                    <li>Barriers & Lasers: Cost 5 balls if hit</li>
                    <li>Shoot glowing blue locks to clear gates</li>
                    <li>Consecutive hits build up to x5 Combo</li>
                    <li>Level 10 Boss: Hit weak points 1 to 4 in order</li>
                  </ul>
                </div>
              </div>
              <div className="rounded-xl border border-sky-300/15 bg-[#0a152b]/75 p-3.5">
                <span className="font-semibold text-white">Controls: </span>
                Mouse or Touch Drag to Aim · Left Click, Tap, or Spacebar to Throw · P / Esc Pause · R Restart · M Mute
              </div>
            </div>
          )}

          {tab === 'levels' && (
            <div className="mt-5">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 max-h-[300px] overflow-y-auto pr-1">
                {LEVELS.map((lvl) => {
                  const unlocked = lvl.id <= hud.unlockedLevel;
                  return (
                    <button
                      key={lvl.id}
                      type="button"
                      disabled={!unlocked}
                      onClick={() => unlocked && onStartLevel(lvl.id)}
                      className={`flex items-center justify-between rounded-xl border px-3.5 py-2.5 text-left transition-colors ${
                        unlocked
                          ? 'border-sky-300/25 bg-[#0a162d] hover:border-sky-300/65 hover:bg-[#102242] cursor-pointer'
                          : 'border-slate-800 bg-[#070d1a] opacity-55 cursor-not-allowed'
                      }`}
                    >
                      <div className="min-w-0 pr-2">
                        <div className="flex items-center gap-2 text-xs sm:text-sm font-display font-semibold text-white">
                          <span className="text-sky-300">L{lvl.id}</span>
                          <span className="truncate">{lvl.name}</span>
                        </div>
                        <div className="text-[11px] text-slate-400 truncate mt-0.5">
                          {lvl.subtitle}
                        </div>
                      </div>
                      {unlocked ? (
                        <Play className="h-4 w-4 shrink-0 text-sky-300" />
                      ) : (
                        <Lock className="h-4 w-4 shrink-0 text-slate-500" />
                      )}
                    </button>
                  );
                })}
              </div>
              <div className="mt-3 text-center text-xs text-slate-400">
                Checkpoints saved after Levels 3, 6, and 9
              </div>
            </div>
          )}

          {tab === 'sound' && (
            <div className="mt-5 space-y-4">
              <div className="rounded-xl border border-sky-300/15 bg-[#0a152b]/75 p-4 space-y-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm font-medium text-slate-100">Master Audio</span>
                  <button
                    type="button"
                    onClick={() => onUpdateSound({ muted: !soundSettings.muted })}
                    className="flex min-h-[40px] items-center gap-2 rounded-lg border border-sky-300/30 bg-[#0d1c38] px-3.5 text-xs font-semibold text-slate-100 cursor-pointer"
                  >
                    {soundSettings.muted ? (
                      <>
                        <VolumeX className="h-4 w-4 text-slate-400" />
                        <span>Muted</span>
                      </>
                    ) : (
                      <>
                        <Volume2 className="h-4 w-4 text-sky-300" />
                        <span>Active</span>
                      </>
                    )}
                  </button>
                </div>

                <div>
                  <div className="flex justify-between text-xs text-slate-300 mb-1.5">
                    <span>Volume</span>
                    <span className="font-mono-num">{Math.round(soundSettings.masterVolume * 100)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    value={Math.round(soundSettings.masterVolume * 100)}
                    onChange={(e) => onUpdateSound({ masterVolume: Number(e.target.value) / 100 })}
                    className="w-full accent-sky-400 cursor-pointer"
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <button
                    type="button"
                    onClick={() => onUpdateSound({ musicEnabled: !soundSettings.musicEnabled })}
                    className={`min-h-[42px] rounded-lg border text-xs font-semibold cursor-pointer ${
                      soundSettings.musicEnabled
                        ? 'border-sky-300/40 bg-sky-400/15 text-sky-200'
                        : 'border-slate-700 bg-slate-900 text-slate-400'
                    }`}
                  >
                    Music: {soundSettings.musicEnabled ? 'On' : 'Off'}
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateSound({ sfxEnabled: !soundSettings.sfxEnabled })}
                    className={`min-h-[42px] rounded-lg border text-xs font-semibold cursor-pointer ${
                      soundSettings.sfxEnabled
                        ? 'border-sky-300/40 bg-sky-400/15 text-sky-200'
                        : 'border-slate-700 bg-slate-900 text-slate-400'
                    }`}
                  >
                    SFX: {soundSettings.sfxEnabled ? 'On' : 'Off'}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    );
  }

  if (screen === 'paused') {
    return (
      <div className="fixed inset-0 z-20 flex items-center justify-center p-4 bg-[#030712]/65">
        <div className="w-full max-w-sm rounded-2xl border border-sky-300/25 bg-[#070f21]/95 p-6 text-center shadow-2xl">
          <h2 className="font-display text-2xl font-bold text-white">Paused</h2>
          <p className="mt-1 text-sm text-sky-200/80">
            Level {hud.level}/10 · {hud.levelName}
          </p>

          <div className="mt-6 flex flex-col gap-2.5">
            <button
              type="button"
              onClick={onResume}
              className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-sky-400 px-6 font-display text-base font-bold text-slate-950 hover:bg-sky-300 cursor-pointer"
            >
              <Play className="h-4 w-4 fill-slate-950" />
              <span>Resume</span>
            </button>

            <button
              type="button"
              onClick={onRestartLevel}
              className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-sky-300/30 bg-[#0d1c38] px-6 text-sm font-semibold text-slate-100 hover:border-sky-300/60 cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              <span>Restart Level</span>
            </button>

            <button
              type="button"
              onClick={() => onUpdateSound({ muted: !soundSettings.muted })}
              className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-700 bg-[#0a1326] px-6 text-sm font-medium text-slate-200 hover:border-slate-500 cursor-pointer"
            >
              {soundSettings.muted ? (
                <VolumeX className="h-4 w-4" />
              ) : (
                <Volume2 className="h-4 w-4 text-sky-300" />
              )}
              <span>{soundSettings.muted ? 'Unmute Sound' : 'Mute Sound'}</span>
            </button>

            <button
              type="button"
              onClick={onMainMenu}
              className="flex min-h-[44px] items-center justify-center gap-2 rounded-xl border border-slate-800 bg-transparent px-6 text-sm font-medium text-slate-300 hover:text-white cursor-pointer"
            >
              <Home className="h-4 w-4" />
              <span>Main Menu</span>
            </button>
          </div>
        </div>
      </div>
    );
  }

  // End screen: LEVEL COMPLETED or GAME OVER
  const isVictory = screen === 'victory';
  const rewards: string[] = [];
  if (isVictory) rewards.push('Boss Conqueror (+2,500)');
  if (hud.accuracyPercent >= 75 && hud.ballsThrown >= 5) rewards.push('Sharpshooter');
  if (hud.goldenCollected > 0) rewards.push(`Golden Hunter (${hud.goldenCollected})`);
  if (isVictory && hud.balls >= 15) rewards.push(`Ammo Reserve (+${hud.balls * 75})`);
  if (rewards.length === 0) rewards.push(`Crystals Smashed: ${hud.crystalsCollected}`);

  return (
    <div className="fixed inset-0 z-20 flex items-center justify-center p-4 bg-[#030712]/72">
      <div
        className={`w-full max-w-lg rounded-2xl border p-6 sm:p-8 text-center shadow-2xl ${
          isVictory
            ? 'border-sky-300/50 bg-[#061328]/96'
            : 'border-red-400/45 bg-[#120810]/96'
        }`}
      >
        <div
          className={`font-display text-xs font-semibold tracking-widest uppercase ${
            isVictory ? 'text-sky-300' : 'text-red-300'
          }`}
        >
          {isVictory ? 'All 10 Levels Cleared' : 'Out of Metal Balls'}
        </div>

        <h2 className="mt-1 font-display text-3xl sm:text-4xl font-extrabold text-white">
          {isVictory ? 'LEVEL COMPLETED' : 'GAME OVER'}
        </h2>

        {/* Metrics Grid */}
        <div className="mt-5 grid grid-cols-2 sm:grid-cols-3 gap-3 border-t border-b border-white/10 py-4">
          <div>
            <div className="text-xs text-slate-400">Final Score</div>
            <div className="font-mono-num mt-0.5 text-lg font-bold text-white">
              {hud.score.toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Highest Score</div>
            <div className="font-mono-num mt-0.5 text-lg font-bold text-amber-300">
              {hud.bestScore.toLocaleString()}
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Distance</div>
            <div className="font-mono-num mt-0.5 text-lg font-bold text-sky-300">
              {hud.distance}m
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Accuracy</div>
            <div className="font-mono-num mt-0.5 text-lg font-bold text-emerald-300">
              {hud.accuracyPercent}%
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Levels Completed</div>
            <div className="font-mono-num mt-0.5 text-lg font-bold text-white">
              {hud.levelsCompleted} / 10
            </div>
          </div>
          <div>
            <div className="text-xs text-slate-400">Balls Left</div>
            <div className="font-mono-num mt-0.5 text-lg font-bold text-sky-200">
              {hud.balls}
            </div>
          </div>
        </div>

        {/* Rewards Summary */}
        <div className="mt-4 flex items-center justify-center gap-2 text-xs sm:text-sm text-amber-200">
          <Award className="h-4 w-4 shrink-0 text-amber-300" />
          <span>Rewards: {rewards.join(' · ')}</span>
        </div>

        {/* Required End Screen Actions: Play Again, Restart Level, Main Menu */}
        <div className="mt-6 flex flex-col gap-2.5">
          <button
            type="button"
            onClick={onStartFresh}
            className="flex min-h-[48px] items-center justify-center gap-2 rounded-xl bg-sky-400 px-6 font-display text-base font-bold text-slate-950 hover:bg-sky-300 cursor-pointer"
          >
            <RotateCcw className="h-4 w-4" />
            <span>Play Again</span>
          </button>

          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={onRestartLevel}
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-sky-300/35 bg-[#0d1c38] px-4 text-sm font-semibold text-sky-100 hover:border-sky-300/65 cursor-pointer"
            >
              <Play className="h-4 w-4" />
              <span>Restart Level</span>
            </button>

            <button
              type="button"
              onClick={onMainMenu}
              className="flex min-h-[44px] items-center justify-center gap-1.5 rounded-xl border border-slate-700 bg-[#0a1326] px-4 text-sm font-semibold text-slate-200 hover:border-slate-500 cursor-pointer"
            >
              <Home className="h-4 w-4" />
              <span>Main Menu</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
