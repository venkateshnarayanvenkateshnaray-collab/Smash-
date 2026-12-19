export type GameScreen = 'start' | 'playing' | 'paused' | 'victory' | 'gameover';

export type LossReason = 'balls' | 'obstacle' | null;

export interface LevelConfig {
  id: number;
  name: string;
  subtitle: string;
  mechanicNote: string;
  speed: number;
  length: number;
  startDistance: number;
  endDistance: number;
  tunnelColor: number;
  accentColor: number;
  fogColor: number;
  checkpointAfter?: boolean;
}

export const LEVELS: LevelConfig[] = [
  {
    id: 1,
    name: 'Glass Training',
    subtitle: '7 u/s · Basic cubes, panels & crystals',
    mechanicNote: 'Aim, shoot glass obstacles, and collect +3 blue crystals.',
    speed: 7,
    length: 160,
    startDistance: 0,
    endDistance: 160,
    tunnelColor: 0x0a1628,
    accentColor: 0x38bdf8,
    fogColor: 0x050c1a,
  },
  {
    id: 2,
    name: 'Crystal Corridor',
    subtitle: '8 u/s · Smaller targets & moving crystals',
    mechanicNote: 'Moving crystals and rare +8 Golden Crystals appear.',
    speed: 8,
    length: 190,
    startDistance: 160,
    endDistance: 350,
    tunnelColor: 0x0b1930,
    accentColor: 0x60a5fa,
    fogColor: 0x050e20,
  },
  {
    id: 3,
    name: 'Moving Madness',
    subtitle: '9 u/s · Sliding barriers & rotating glass',
    mechanicNote: 'Horizontally moving barriers & spinning glass rotors.',
    speed: 9,
    length: 220,
    startDistance: 350,
    endDistance: 570,
    tunnelColor: 0x081529,
    accentColor: 0x22d3ee,
    fogColor: 0x040b18,
    checkpointAfter: true,
  },
  {
    id: 4,
    name: 'The Glass Maze',
    subtitle: '10 u/s · Narrow paths & staggered depths',
    mechanicNote: 'Thread narrow armored passages and multi-depth glass walls.',
    speed: 10,
    length: 250,
    startDistance: 570,
    endDistance: 820,
    tunnelColor: 0x0c172b,
    accentColor: 0x3b82f6,
    fogColor: 0x060c1b,
  },
  {
    id: 5,
    name: 'Double Trouble',
    subtitle: '11 u/s · Reinforced purple glass (2 hits)',
    mechanicNote: 'Thick purple reinforced blocks require two accurate hits.',
    speed: 11,
    length: 280,
    startDistance: 820,
    endDistance: 1100,
    tunnelColor: 0x11152c,
    accentColor: 0xa855f7,
    fogColor: 0x080a1c,
  },
  {
    id: 6,
    name: 'Laser Tunnel',
    subtitle: '12 u/s · Moving laser beams & timed gaps',
    mechanicNote: 'Shoot cyan emitter locks or time shots through laser sweeps.',
    speed: 12,
    length: 310,
    startDistance: 1100,
    endDistance: 1410,
    tunnelColor: 0x141024,
    accentColor: 0xf97316,
    fogColor: 0x0a0714,
    checkpointAfter: true,
  },
  {
    id: 7,
    name: 'Crystal Storm',
    subtitle: '13 u/s · Rapid formations & small crystals',
    mechanicNote: 'High-speed crystal clusters & tight angled targets.',
    speed: 13,
    length: 340,
    startDistance: 1410,
    endDistance: 1750,
    tunnelColor: 0x0a182d,
    accentColor: 0x06b6d4,
    fogColor: 0x040c1a,
  },
  {
    id: 8,
    name: 'Mechanical Nightmare',
    subtitle: '14 u/s · Rotating barriers & reinforced vaults',
    mechanicNote: 'Armored rotating arms paired with purple reinforced glass.',
    speed: 14,
    length: 370,
    startDistance: 1750,
    endDistance: 2120,
    tunnelColor: 0x121624,
    accentColor: 0x94a3b8,
    fogColor: 0x070912,
  },
  {
    id: 9,
    name: 'Ultimate Survival',
    subtitle: '15 u/s · Rapid sequences & golden risk shots',
    mechanicNote: 'Combine every skill to conserve balls before the Boss.',
    speed: 15,
    length: 400,
    startDistance: 2120,
    endDistance: 2520,
    tunnelColor: 0x140e24,
    accentColor: 0xf59e0b,
    fogColor: 0x080614,
    checkpointAfter: true,
  },
  {
    id: 10,
    name: 'Final Smash Boss',
    subtitle: '16 u/s · Giant Mechanical Glass Tower',
    mechanicNote: 'Destroy the 4 glowing weak points in numbered order!',
    speed: 16,
    length: 380,
    startDistance: 2520,
    endDistance: 2900,
    tunnelColor: 0x0f1224,
    accentColor: 0xef4444,
    fogColor: 0x060712,
  },
];

export const TOTAL_GAME_DISTANCE = LEVELS[LEVELS.length - 1].endDistance;
export const STARTING_BALLS = 30;
export const BALL_SPEED = 35;
export const BALL_RADIUS = 0.12;
export const HAZARD_PENALTY_BALLS = 5;

export interface SoundSettings {
  muted: boolean;
  masterVolume: number; // 0..1
  musicEnabled: boolean;
  sfxEnabled: boolean;
}

export interface ScorePopup {
  id: number;
  x: number;
  y: number;
  text: string;
  subtext?: string;
  tone: 'glass' | 'reinforced' | 'crystal' | 'golden' | 'boss' | 'danger';
}

export interface BossHudState {
  active: boolean;
  currentStep: number; // 1..4
  totalSteps: number;
  hpRemaining: number;
}

export interface GameHudSnapshot {
  balls: number;
  score: number;
  bestScore: number;
  distance: number;
  totalDistance: number;
  level: number;
  levelName: string;
  levelProgress: number;
  comboCount: number;
  comboMultiplier: number;
  ballsThrown: number;
  ballsHit: number;
  accuracyPercent: number;
  goldenCollected: number;
  crystalsCollected: number;
  levelsCompleted: number;
  unlockedLevel: number;
  checkpointLevel: number;
  warningText: string | null;
  warningSeconds: number;
  safePathHint: string | null;
  levelBanner: string | null;
  levelSubBanner: string | null;
  bossState: BossHudState | null;
  lossReason: LossReason;
  screenFlash: 'none' | 'damage' | 'crystal' | 'golden' | 'portal';
}

export interface CheckpointData {
  level: number;
  balls: number;
  score: number;
}
