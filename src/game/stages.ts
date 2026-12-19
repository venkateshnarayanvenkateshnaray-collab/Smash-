import { LEVELS } from './types';

export type EntityKind =
  | 'glass_panel'
  | 'glass_cube'
  | 'glass_pyramid'
  | 'glass_rotor'
  | 'reinforced_glass'
  | 'crystal'
  | 'golden_crystal'
  | 'metal_barrier'
  | 'laser_barrier'
  | 'glass_latch'
  | 'boss_tower'
  | 'boss_shield'
  | 'boss_weakpoint'
  | 'level_portal'
  | 'final_portal';

export interface MotionSpec {
  axis: 'x' | 'y' | 'spinZ';
  amplitude: number;
  speed: number;
  phase: number;
}

export interface StageEntityDef {
  id: string;
  level: number;
  kind: EntityKind;
  x: number;
  y: number;
  distance: number;
  width: number;
  height: number;
  depth: number;
  hp: number;
  points: number;
  ballReward?: number;
  motion?: MotionSpec;
  linkedBarrierId?: string;
  unlockedByLatch?: boolean;
  retractDir?: { x: number; y: number };
  warningLabel?: string;
  safePathHint?: string;
  bossOrder?: number; // 1..4 for Level 10 Boss weak points
}

export function buildAllLevelEntities(): StageEntityDef[] {
  const entities: StageEntityDef[] = [];
  let uid = 1;
  const nextId = (prefix: string) => `${prefix}_${uid++}`;

  const addCrystal = (
    level: number,
    distance: number,
    x: number,
    y: number,
    isGolden = false,
    motion?: MotionSpec,
    scale = 1,
  ) => {
    entities.push({
      id: nextId(isGolden ? 'gold' : 'crys'),
      level,
      kind: isGolden ? 'golden_crystal' : 'crystal',
      x,
      y,
      distance,
      width: (isGolden ? 1.05 : 0.9) * scale,
      height: (isGolden ? 1.9 : 1.65) * scale,
      depth: (isGolden ? 1.05 : 0.9) * scale,
      hp: 1,
      points: isGolden ? 500 : 150,
      ballReward: isGolden ? 8 : 3,
      motion,
    });
  };

  const addGlassPanel = (
    level: number,
    distance: number,
    x: number,
    y: number,
    width: number,
    height: number,
    motion?: MotionSpec,
  ) => {
    entities.push({
      id: nextId('panel'),
      level,
      kind: 'glass_panel',
      x,
      y,
      distance,
      width,
      height,
      depth: 0.24,
      hp: 1,
      points: 100,
      motion,
    });
  };

  const addGlassCube = (
    level: number,
    distance: number,
    x: number,
    y: number,
    size = 1.25,
    motion?: MotionSpec,
  ) => {
    entities.push({
      id: nextId('cube'),
      level,
      kind: 'glass_cube',
      x,
      y,
      distance,
      width: size,
      height: size,
      depth: size,
      hp: 1,
      points: 120,
      motion,
    });
  };

  const addGlassPyramid = (
    level: number,
    distance: number,
    x: number,
    y: number,
    width = 1.35,
    height = 1.75,
  ) => {
    entities.push({
      id: nextId('pyr'),
      level,
      kind: 'glass_pyramid',
      x,
      y,
      distance,
      width,
      height,
      depth: width,
      hp: 1,
      points: 130,
    });
  };

  const addGlassRotor = (
    level: number,
    distance: number,
    x: number,
    y: number,
    span = 3.5,
    spinSpeed = 1.4,
  ) => {
    entities.push({
      id: nextId('rotor'),
      level,
      kind: 'glass_rotor',
      x,
      y,
      distance,
      width: span,
      height: span,
      depth: 0.35,
      hp: 1,
      points: 200,
      motion: { axis: 'spinZ', amplitude: spinSpeed, speed: 1, phase: distance * 0.1 },
    });
  };

  const addReinforcedGlass = (
    level: number,
    distance: number,
    x: number,
    y: number,
    width = 1.6,
    height = 1.6,
    motion?: MotionSpec,
  ) => {
    entities.push({
      id: nextId('reinf'),
      level,
      kind: 'reinforced_glass',
      x,
      y,
      distance,
      width,
      height,
      depth: 0.55,
      hp: 2,
      points: 260,
      motion,
    });
  };

  const addMetalBarrier = (
    level: number,
    distance: number,
    x: number,
    y: number,
    width: number,
    height: number,
    motion?: MotionSpec,
    warningLabel?: string,
    safePathHint?: string,
  ) => {
    entities.push({
      id: nextId('mbar'),
      level,
      kind: 'metal_barrier',
      x,
      y,
      distance,
      width,
      height,
      depth: 0.72,
      hp: 999,
      points: 0,
      motion,
      warningLabel,
      safePathHint,
    });
  };

  const addLatchedBarrier = (
    level: number,
    distance: number,
    kind: 'metal_barrier' | 'laser_barrier',
    bx: number,
    by: number,
    bw: number,
    bh: number,
    lx: number,
    ly: number,
    retractDir: { x: number; y: number },
    warningLabel: string,
    safePathHint: string,
  ) => {
    const barrierId = nextId(kind === 'laser_barrier' ? 'laser' : 'lbar');
    entities.push({
      id: barrierId,
      level,
      kind,
      x: bx,
      y: by,
      distance,
      width: bw,
      height: bh,
      depth: kind === 'laser_barrier' ? 0.35 : 0.72,
      hp: 999,
      points: 0,
      unlockedByLatch: true,
      retractDir,
      warningLabel,
      safePathHint,
    });

    entities.push({
      id: nextId('latch'),
      level,
      kind: 'glass_latch',
      x: lx,
      y: ly,
      distance: distance - 0.75,
      width: 1.05,
      height: 1.05,
      depth: 0.65,
      hp: 1,
      points: 240,
      linkedBarrierId: barrierId,
    });
  };

  const addLaserBarrier = (
    level: number,
    distance: number,
    x: number,
    y: number,
    width: number,
    height: number,
    motion?: MotionSpec,
    warningLabel?: string,
    safePathHint?: string,
  ) => {
    entities.push({
      id: nextId('laser'),
      level,
      kind: 'laser_barrier',
      x,
      y,
      distance,
      width,
      height,
      depth: 0.35,
      hp: 999,
      points: 0,
      motion,
      warningLabel,
      safePathHint,
    });
  };

  const addLevelPortal = (level: number, distance: number) => {
    entities.push({
      id: `portal_${level}`,
      level,
      kind: level === 10 ? 'final_portal' : 'level_portal',
      x: 0,
      y: 2.25,
      distance,
      width: 6.8,
      height: 4.5,
      depth: 1.0,
      hp: 999,
      points: level * 350,
    });
  };

  // =========================================================================
  // LEVEL 1 – Glass Training (0 -> 160, 7 u/s)
  // Basic glass cubes, simple panels, easy +3 crystals (doing nothing loses 30->0!)
  // =========================================================================
  addCrystal(1, 24, -2.2, 1.45);
  addGlassPanel(1, 34, 0, 1.85, 2.5, 2.7);
  addCrystal(1, 46, 2.2, 1.45);
  addGlassCube(1, 58, 0, 1.85, 1.35);
  addGlassPanel(1, 76, 0, 1.85, 2.5, 2.7);
  addCrystal(1, 88, -2.4, 1.9);
  addGlassPyramid(1, 98, 0, 1.4, 1.4, 1.9);
  addGlassPanel(1, 114, 0, 1.85, 2.6, 2.7);
  addCrystal(1, 126, 2.3, 1.5);
  addGlassCube(1, 136, 0, 1.85, 1.35);
  addGlassPanel(1, 148, 0, 1.85, 2.6, 2.7);
  addLevelPortal(1, LEVELS[0].endDistance);

  // =========================================================================
  // LEVEL 2 – Crystal Corridor (160 -> 350, 8 u/s)
  // Multiple glass structures, smaller targets, moving crystals, first +8 golden crystal
  // =========================================================================
  addCrystal(2, 182, -2.3, 1.5);
  addGlassCube(2, 198, -1.3, 1.65, 1.15);
  addGlassCube(2, 198, 1.3, 1.65, 1.15);
  addCrystal(2, 214, 0, 1.8, false, { axis: 'x', amplitude: 2.2, speed: 1.5, phase: 0 }, 0.85);
  addGlassPanel(2, 232, 0, 1.85, 2.6, 2.8);
  // Risk/Reward Golden Crystal (+8) tucked behind flanking metal pillar
  addMetalBarrier(2, 248, 2.5, 1.8, 1.35, 3.4, undefined, 'RIGHT ARMOR PILLAR', 'CENTER LANE CLEAR');
  addCrystal(2, 258, 3.4, 2.45, true, undefined, 0.85);
  addGlassPyramid(2, 274, -1.5, 1.25, 1.2, 1.6);
  addGlassPyramid(2, 274, 1.5, 1.25, 1.2, 1.6);
  addCrystal(2, 294, 0, 1.75, false, { axis: 'y', amplitude: 0.9, speed: 1.8, phase: 1 }, 0.85);
  addGlassPanel(2, 314, -1.25, 1.85, 2.2, 2.7);
  addGlassPanel(2, 314, 1.25, 1.85, 2.2, 2.7);
  addCrystal(2, 332, -2.4, 1.55);
  addLevelPortal(2, LEVELS[1].endDistance);

  // =========================================================================
  // LEVEL 3 – Moving Madness (350 -> 570, 9 u/s) [CHECKPOINT AFTER]
  // Horizontally moving barriers, rotating glass objects, timed targets
  // =========================================================================
  addCrystal(3, 372, 2.3, 1.5);
  addGlassRotor(3, 394, 0, 1.95, 3.7, 1.35);
  addMetalBarrier(
    3,
    420,
    0,
    1.9,
    2.6,
    3.2,
    { axis: 'x', amplitude: 2.8, speed: 1.6, phase: 0.5 },
    'MOVING BARRIER AHEAD',
    'CENTER OPENS ON SWEEP',
  );
  addCrystal(3, 440, -2.5, 1.6);
  addGlassPanel(3, 458, 0, 1.9, 2.5, 2.7, { axis: 'x', amplitude: 2.1, speed: 1.9, phase: 0 });
  addCrystal(3, 476, 2.8, 2.4, true);
  addLatchedBarrier(
    3,
    502,
    'metal_barrier',
    0,
    1.9,
    3.0,
    3.2,
    0,
    3.8,
    { x: 0, y: 4.5 },
    'BARRIER GATE · SHOOT TOP LOCK',
    'AIM TOP CENTER LOCK',
  );
  addGlassRotor(3, 530, 0, 1.95, 3.8, -1.55);
  addCrystal(3, 548, -2.2, 1.5);
  addLevelPortal(3, LEVELS[2].endDistance);

  // =========================================================================
  // LEVEL 4 – The Glass Maze (570 -> 820, 10 u/s)
  // Narrow pathways, staggered multi-depth glass walls, dangerous barriers
  // =========================================================================
  addCrystal(4, 594, -2.2, 1.5);
  addMetalBarrier(4, 616, -2.6, 1.9, 1.85, 3.8, undefined, 'NARROW CORRIDOR', 'CENTER PATH OPEN');
  addMetalBarrier(4, 616, 2.6, 1.9, 1.85, 3.8);
  addGlassPanel(4, 618, 0, 1.85, 2.3, 2.8);
  addGlassPanel(4, 636, 0, 1.85, 2.3, 2.8);
  addCrystal(4, 654, 2.6, 2.2);

  addGlassCube(4, 676, -1.4, 1.55, 1.25);
  addGlassCube(4, 686, 1.4, 2.1, 1.25);
  addGlassPanel(4, 698, 0, 1.85, 2.4, 2.8);
  addCrystal(4, 718, -3.2, 2.5, true);

  addLatchedBarrier(
    4,
    746,
    'metal_barrier',
    0,
    1.9,
    3.1,
    3.2,
    -2.25,
    2.15,
    { x: 4.5, y: 0 },
    'MAZE LOCK · SHOOT LEFT CRYSTAL',
    'SHOOT LEFT BLUE LOCK',
  );
  addGlassPyramid(4, 774, 0, 1.35, 1.5, 2.0);
  addGlassPanel(4, 792, 0, 1.85, 2.6, 2.8);
  addCrystal(4, 804, 2.3, 1.5);
  addLevelPortal(4, LEVELS[3].endDistance);

  // =========================================================================
  // LEVEL 5 – Double Trouble (820 -> 1100, 11 u/s)
  // Introduces Reinforced Purple Glass (2 hits!) + simultaneous obstacles
  // =========================================================================
  addCrystal(5, 846, -2.3, 1.55);
  addReinforcedGlass(5, 870, 0, 1.85, 2.1, 2.3); // First 2-hit purple block!
  addCrystal(5, 892, 2.4, 1.55);

  addReinforcedGlass(5, 918, -1.4, 1.85, 1.65, 2.0);
  addReinforcedGlass(5, 918, 1.4, 1.85, 1.65, 2.0);
  addCrystal(5, 940, 0, 1.8, false, { axis: 'x', amplitude: 2.3, speed: 2.0, phase: 0 });

  addGlassRotor(5, 968, 0, 1.95, 3.8, 1.65);
  addReinforcedGlass(5, 994, 0, 1.9, 2.0, 2.1, { axis: 'x', amplitude: 1.9, speed: 1.8, phase: 1.2 });
  addCrystal(5, 1018, -3.1, 2.55, true);

  addLatchedBarrier(
    5,
    1048,
    'metal_barrier',
    0,
    1.9,
    3.2,
    3.2,
    2.25,
    2.1,
    { x: -4.6, y: 0 },
    'REINFORCED GATE · SHOOT RIGHT LOCK',
    'SHOOT RIGHT BLUE LOCK',
  );
  addReinforcedGlass(5, 1074, 0, 1.85, 2.1, 2.3);
  addCrystal(5, 1086, 2.2, 1.5);
  addLevelPortal(5, LEVELS[4].endDistance);

  // =========================================================================
  // LEVEL 6 – Laser Tunnel (1100 -> 1410, 12 u/s) [CHECKPOINT AFTER]
  // Bright red/orange laser barriers, timed openings, emitter locks
  // =========================================================================
  addCrystal(6, 1126, -2.4, 1.55);
  addLatchedBarrier(
    6,
    1156,
    'laser_barrier',
    0,
    1.9,
    3.8,
    2.7,
    -2.35,
    2.45,
    { x: 0, y: 4.5 },
    'LASER GRID · SHOOT LEFT EMITTER',
    'DISABLE LEFT BLUE EMITTER',
  );
  addCrystal(6, 1178, 2.4, 1.55);

  // Sweeping horizontal laser beam
  addLaserBarrier(
    6,
    1208,
    0,
    1.9,
    2.2,
    3.2,
    { axis: 'x', amplitude: 2.9, speed: 2.0, phase: 0 },
    'SWEEPING LASER BEAM',
    'CENTER OPENS ON SWEEP',
  );
  addGlassRotor(6, 1236, 0, 1.95, 3.8, -1.75);
  addCrystal(6, 1258, 3.2, 2.45, true);

  addLatchedBarrier(
    6,
    1290,
    'laser_barrier',
    0,
    1.9,
    3.8,
    2.8,
    2.35,
    2.45,
    { x: 0, y: 4.5 },
    'LASER WALL · SHOOT RIGHT EMITTER',
    'DISABLE RIGHT BLUE EMITTER',
  );
  addReinforcedGlass(6, 1320, 0, 1.85, 2.0, 2.2);
  addCrystal(6, 1344, -2.3, 1.5);
  addLaserBarrier(
    6,
    1372,
    0,
    1.9,
    2.3,
    3.0,
    { axis: 'y', amplitude: 1.8, speed: 2.2, phase: 0.7 },
    'VERTICAL LASER GATE',
    'LASER RISES & FALLS',
  );
  addCrystal(6, 1392, 2.2, 1.55);
  addLevelPortal(6, LEVELS[5].endDistance);

  // =========================================================================
  // LEVEL 7 – Crystal Storm (1410 -> 1750, 13 u/s)
  // Rapid obstacle combos, small collectible targets, dense crystal clusters
  // =========================================================================
  addCrystal(7, 1436, -2.6, 1.5, false, undefined, 0.8);
  addCrystal(7, 1440, 2.6, 2.2, false, undefined, 0.8);
  addGlassPanel(7, 1460, 0, 1.85, 2.6, 2.8);
  addGlassCube(7, 1476, -1.5, 1.6, 1.15);
  addGlassCube(7, 1476, 1.5, 2.1, 1.15);

  addCrystal(7, 1502, 0, 1.85, true, { axis: 'x', amplitude: 2.5, speed: 2.2, phase: 0 }, 0.82);
  addGlassRotor(7, 1528, -1.5, 1.9, 3.0, 1.85);
  addGlassRotor(7, 1528, 1.5, 1.9, 3.0, -1.85);

  addReinforcedGlass(7, 1560, 0, 1.85, 2.1, 2.2);
  addCrystal(7, 1582, -2.8, 2.4, false, undefined, 0.8);
  addCrystal(7, 1586, 2.8, 1.4, false, undefined, 0.8);

  addLatchedBarrier(
    7,
    1620,
    'laser_barrier',
    0,
    1.9,
    3.8,
    2.9,
    0,
    3.85,
    { x: 0, y: 4.5 },
    'STORM LASER · SHOOT TOP LOCK',
    'SHOOT TOP BLUE LOCK',
  );
  addGlassPyramid(7, 1650, -1.5, 1.25, 1.25, 1.8);
  addGlassPyramid(7, 1650, 1.5, 1.25, 1.25, 1.8);
  addCrystal(7, 1674, 3.2, 2.55, true, undefined, 0.8);
  addGlassPanel(7, 1700, 0, 1.85, 2.7, 2.8, { axis: 'x', amplitude: 2.2, speed: 2.3, phase: 0.4 });
  addCrystal(7, 1724, -2.3, 1.55);
  addLevelPortal(7, LEVELS[6].endDistance);

  // =========================================================================
  // LEVEL 8 – Mechanical Nightmare (1750 -> 2120, 14 u/s)
  // Rotating barriers, reinforced glass, moving vertical/horizontal obstacles, narrow passages
  // =========================================================================
  addCrystal(8, 1778, -2.4, 1.55);
  addMetalBarrier(8, 1806, -2.65, 1.9, 1.9, 3.8, undefined, 'ARMORED PASSAGE', 'CENTER LANE OPEN');
  addMetalBarrier(8, 1806, 2.65, 1.9, 1.9, 3.8);
  addReinforcedGlass(8, 1810, 0, 1.85, 2.1, 2.4);

  addCrystal(8, 1838, 2.6, 2.1);
  addLaserBarrier(
    8,
    1870,
    0,
    1.9,
    2.4,
    3.2,
    { axis: 'x', amplitude: 2.8, speed: 2.35, phase: 1.0 },
    'HIGH-SPEED LASER',
    'CENTER OPENS ON SWEEP',
  );
  addCrystal(8, 1894, -3.1, 2.45, true);

  addLatchedBarrier(
    8,
    1928,
    'metal_barrier',
    0,
    1.9,
    3.2,
    3.3,
    -2.3,
    2.6,
    { x: 4.8, y: 0 },
    'TITANIUM GATE · SHOOT LEFT LOCK',
    'SHOOT LEFT BLUE LOCK',
  );
  addGlassRotor(8, 1958, 0, 1.95, 4.0, 2.05);
  addCrystal(8, 1982, 2.4, 1.55);

  addReinforcedGlass(8, 2012, -1.35, 1.85, 1.75, 2.1);
  addReinforcedGlass(8, 2012, 1.35, 1.85, 1.75, 2.1);
  addCrystal(8, 2036, 0, 1.6, false, { axis: 'x', amplitude: 2.4, speed: 2.3, phase: 0 });

  addLatchedBarrier(
    8,
    2070,
    'laser_barrier',
    0,
    1.9,
    3.8,
    2.9,
    2.35,
    2.2,
    { x: 0, y: 4.6 },
    'MECHANICAL LOCK · SHOOT RIGHT',
    'SHOOT RIGHT BLUE LOCK',
  );
  addCrystal(8, 2096, -2.2, 1.55);
  addLevelPortal(8, LEVELS[7].endDistance);

  // =========================================================================
  // LEVEL 9 – Ultimate Survival (2120 -> 2520, 15 u/s) [CHECKPOINT AFTER]
  // Rapid sequences, tight ammo, distant golden crystals (+8)
  // =========================================================================
  addCrystal(9, 2150, 2.4, 1.55);
  addReinforcedGlass(9, 2178, 0, 1.85, 2.2, 2.3);
  addGlassRotor(9, 2206, 0, 1.95, 4.0, -2.15);
  addCrystal(9, 2232, -3.2, 2.5, true, undefined, 0.85);

  addLatchedBarrier(
    9,
    2268,
    'laser_barrier',
    0,
    1.9,
    3.9,
    3.0,
    0,
    3.85,
    { x: 0, y: 4.6 },
    'LASER LOCKDOWN · SHOOT TOP',
    'SHOOT TOP BLUE EMITTER',
  );
  addCrystal(9, 2296, 2.5, 1.55);

  addMetalBarrier(9, 2328, -2.65, 1.9, 1.9, 3.8, undefined, 'GAUNTLET WALLS', 'CENTER LANE OPEN');
  addMetalBarrier(9, 2328, 2.65, 1.9, 1.9, 3.8);
  addReinforcedGlass(9, 2332, 0, 1.85, 2.1, 2.4);
  addCrystal(9, 2360, -2.4, 1.55);

  addLaserBarrier(
    9,
    2394,
    0,
    1.9,
    2.4,
    3.2,
    { axis: 'x', amplitude: 2.9, speed: 2.5, phase: 0.4 },
    'FAST SWEEPING LASER',
    'TIME CENTER PASSAGE',
  );
  addCrystal(9, 2420, 3.2, 2.5, true, undefined, 0.85);
  addLatchedBarrier(
    9,
    2456,
    'metal_barrier',
    0,
    1.9,
    3.2,
    3.3,
    -2.35,
    2.1,
    { x: 4.8, y: 0 },
    'SURVIVAL GATE · SHOOT LEFT LOCK',
    'SHOOT LEFT BLUE LOCK',
  );
  addGlassPanel(9, 2484, 0, 1.85, 2.6, 2.8);
  addCrystal(9, 2498, 2.2, 1.55);
  addLevelPortal(9, LEVELS[8].endDistance);

  // =========================================================================
  // LEVEL 10 – Final Smash Boss (2520 -> 2900, 16 u/s)
  // High-speed approach + Giant Mechanical Glass Tower with moving shields
  // and 4 sequential glowing weak points (1 -> 2 -> 3 -> 4) before Final Portal!
  // =========================================================================
  addCrystal(10, 2554, -2.4, 1.55);
  addCrystal(10, 2558, 2.4, 1.55);
  addGlassRotor(10, 2592, 0, 1.95, 4.0, 2.2);
  addReinforcedGlass(10, 2628, 0, 1.85, 2.2, 2.3);
  addCrystal(10, 2658, -3.2, 2.5, true);

  addLatchedBarrier(
    10,
    2700,
    'laser_barrier',
    0,
    1.9,
    3.8,
    3.0,
    2.35,
    2.6,
    { x: 0, y: 4.6 },
    'BOSS APPROACH LASER · SHOOT RIGHT',
    'SHOOT RIGHT BLUE EMITTER',
  );
  addCrystal(10, 2734, -2.4, 1.55);
  addReinforcedGlass(10, 2766, 0, 1.85, 2.2, 2.3);
  addCrystal(10, 2798, 2.6, 1.55);
  addCrystal(10, 2816, -2.6, 2.1, true);

  // BOSS ARENA AT distance = 2866 (Player engages at ~2848)
  const bossDist = 2868;
  entities.push({
    id: 'boss_tower_main',
    level: 10,
    kind: 'boss_tower',
    x: 0,
    y: 2.6,
    distance: bossDist,
    width: 6.4,
    height: 4.8,
    depth: 2.4,
    hp: 999,
    points: 2500,
  });

  // Moving protective armor shields sweeping in front of the Boss Tower
  entities.push({
    id: 'boss_shield_1',
    level: 10,
    kind: 'boss_shield',
    x: 0,
    y: 1.95,
    distance: bossDist - 1.9,
    width: 1.75,
    height: 2.4,
    depth: 0.45,
    hp: 999,
    points: 0,
    motion: { axis: 'x', amplitude: 2.5, speed: 1.65, phase: 0 },
  });

  entities.push({
    id: 'boss_shield_2',
    level: 10,
    kind: 'boss_shield',
    x: 0,
    y: 2.95,
    distance: bossDist - 1.6,
    width: 1.65,
    height: 1.3,
    depth: 0.45,
    hp: 999,
    points: 0,
    motion: { axis: 'x', amplitude: 2.6, speed: 1.9, phase: Math.PI },
  });

  // 4 Sequential Boss Weak Points (must be destroyed in order 1 -> 2 -> 3 -> 4)
  entities.push({
    id: 'boss_wp_1',
    level: 10,
    kind: 'boss_weakpoint',
    x: 0,
    y: 1.4,
    distance: bossDist - 1.25,
    width: 1.15,
    height: 1.15,
    depth: 0.7,
    hp: 1,
    points: 500,
    ballReward: 3,
    bossOrder: 1,
  });

  entities.push({
    id: 'boss_wp_2',
    level: 10,
    kind: 'boss_weakpoint',
    x: -2.15,
    y: 2.4,
    distance: bossDist - 1.25,
    width: 1.15,
    height: 1.15,
    depth: 0.7,
    hp: 1,
    points: 600,
    ballReward: 3,
    bossOrder: 2,
  });

  entities.push({
    id: 'boss_wp_3',
    level: 10,
    kind: 'boss_weakpoint',
    x: 2.15,
    y: 2.4,
    distance: bossDist - 1.25,
    width: 1.15,
    height: 1.15,
    depth: 0.7,
    hp: 1,
    points: 700,
    ballReward: 3,
    bossOrder: 3,
  });

  entities.push({
    id: 'boss_wp_4',
    level: 10,
    kind: 'boss_weakpoint',
    x: 0,
    y: 3.45,
    distance: bossDist - 1.25,
    width: 1.25,
    height: 1.25,
    depth: 0.75,
    hp: 1,
    points: 1000,
    ballReward: 4,
    bossOrder: 4,
  });

  // Flanking bonus crystal during Boss battle
  addCrystal(10, bossDist - 3.0, -3.5, 1.5, false);
  addCrystal(10, bossDist - 3.0, 3.5, 1.5, false);

  addLevelPortal(10, LEVELS[9].endDistance);

  return entities;
}
