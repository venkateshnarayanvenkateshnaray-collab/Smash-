import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  buildEntityMesh,
  createTunnelBay,
  TUNNEL_BAY_LENGTH,
} from './builders';
import { createGameMaterials, GameMaterialSet } from './materials';
import { soundEngine } from './sound';
import { buildAllLevelEntities, StageEntityDef } from './stages';
import {
  BALL_RADIUS,
  BALL_SPEED,
  CheckpointData,
  GameHudSnapshot,
  GameScreen,
  HAZARD_PENALTY_BALLS,
  LEVELS,
  LossReason,
  ScorePopup,
  STARTING_BALLS,
  TOTAL_GAME_DISTANCE,
} from './types';

const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _vec3C = new THREE.Vector3();
const _aimNdc = new THREE.Vector2();
const _raycaster = new THREE.Raycaster();
const _fogColorTarget = new THREE.Color();
const _accentColorTarget = new THREE.Color();

interface LiveEntity {
  def: StageEntityDef;
  mesh: THREE.Group;
  active: boolean;
  hp: number;
  retracting: boolean;
  retractProgress: number;
  baseX: number;
  baseY: number;
  currX: number;
  currY: number;
  rotZ: number;
  spinCore?: THREE.Object3D;
  orbitHalo?: THREE.Object3D;
  wpCore?: THREE.Mesh;
  reinforcedMain?: THREE.Mesh;
  crackIndicator?: THREE.Object3D;
}

interface ActiveBall {
  mesh: THREE.Mesh;
  pos: THREE.Vector3;
  prevPos: THREE.Vector3;
  vel: THREE.Vector3;
  life: number;
  active: boolean;
  didHit: boolean;
}

interface ActiveShard {
  mesh: THREE.Mesh;
  vel: THREE.Vector3;
  rotVel: THREE.Vector3;
  life: number;
  active: boolean;
}

interface TunnelBayItem {
  group: THREE.Group;
  stripMat: THREE.MeshStandardMaterial;
  zCenter: number;
}

export interface EngineCallbacks {
  onHudUpdate: (snapshot: GameHudSnapshot) => void;
  onScreenChange: (screen: GameScreen) => void;
  onScorePopup: (popup: ScorePopup) => void;
}

const BEST_SCORE_KEY = 'smash_hit_extreme_best_v1';
const UNLOCKED_LEVEL_KEY = 'smash_hit_extreme_unlocked_v1';
const CHECKPOINT_KEY = 'smash_hit_extreme_checkpoint_v1';

export class SmashHitEngine {
  private container: HTMLElement;
  private callbacks: EngineCallbacks;

  private renderer!: THREE.WebGLRenderer;
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private mats!: GameMaterialSet;
  private isSoftwareGl = false;

  private keyLight!: THREE.DirectionalLight;
  private rimLight!: THREE.DirectionalLight;
  private hemiLight!: THREE.HemisphereLight;
  private fog!: THREE.FogExp2;

  private tunnelBays: TunnelBayItem[] = [];
  private entities: LiveEntity[] = [];
  private entityMap = new Map<string, LiveEntity>();

  private ballPool: ActiveBall[] = [];
  private shardPool: ActiveShard[] = [];
  private ballGeo!: THREE.SphereGeometry;
  private shardGeo!: THREE.BufferGeometry;

  private frameId = 0;
  private lastTimestamp = 0;
  private disposed = false;

  // Game state
  private screen: GameScreen = 'start';
  private balls = STARTING_BALLS;
  private score = 0;
  private bestScore = 0;
  private distance = 0;
  private currentLevelIdx = 0; // 0..9
  private runStartLevel = 1;
  private unlockedLevel = 1;
  private checkpoint: CheckpointData = { level: 1, balls: STARTING_BALLS, score: 0 };
  private lossReason: LossReason = null;

  private ballsThrown = 0;
  private ballsHit = 0;
  private goldenCollected = 0;
  private crystalsCollected = 0;
  private levelsCompleted = 0;

  private bossEngaged = false;
  private bossCurrentStep = 1; // 1..4
  private bossDefeated = false;

  private aimNormX = 0;
  private aimNormY = 0;
  private camYaw = 0;
  private camPitch = 0;
  private throwSide = 1;

  private elapsedPlayTime = 0;
  private previewDistance = 0;
  private shakeIntensity = 0;
  private momentSlowTimer = 0;
  private timeScale = 1.0;
  private levelBanner: string | null = null;
  private levelSubBanner: string | null = null;
  private levelBannerTimer = 0;
  private screenFlash: GameHudSnapshot['screenFlash'] = 'none';
  private screenFlashTimer = 0;
  private comboCount = 0;
  private comboMultiplier = 1;
  private emptyGraceTimer = 0;
  private popupCounter = 1;
  private hudEmitAccum = 0;

  constructor(container: HTMLElement, callbacks: EngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;

    this.loadStoredMeta();
    this.initRendererAndScene();
    this.initPools();
    this.buildTunnelBays();
    this.populateEntities();
    this.bindResize();

    this.lastTimestamp = performance.now();
    this.scheduleNextFrame();
    this.emitHud();
  }

  private loadStoredMeta(): void {
    try {
      const savedBest = localStorage.getItem(BEST_SCORE_KEY);
      if (savedBest) {
        const n = Number(savedBest);
        if (Number.isFinite(n) && n >= 0) this.bestScore = n;
      }
      const savedUnlock = localStorage.getItem(UNLOCKED_LEVEL_KEY);
      if (savedUnlock) {
        const n = Number(savedUnlock);
        if (Number.isFinite(n) && n >= 1 && n <= 10) this.unlockedLevel = n;
      }
      const savedCp = localStorage.getItem(CHECKPOINT_KEY);
      if (savedCp) {
        const parsed = JSON.parse(savedCp) as CheckpointData;
        if (parsed && parsed.level >= 1 && parsed.level <= 10) {
          this.checkpoint = parsed;
        }
      }
    } catch {
      // ignore storage errors
    }
  }

  private saveBestScore(): void {
    if (this.score > this.bestScore) {
      this.bestScore = this.score;
      try {
        localStorage.setItem(BEST_SCORE_KEY, String(this.bestScore));
      } catch {
        // ignore
      }
    }
  }

  private unlockLevel(levelNum: number): void {
    if (levelNum > this.unlockedLevel) {
      this.unlockedLevel = Math.min(10, levelNum);
      try {
        localStorage.setItem(UNLOCKED_LEVEL_KEY, String(this.unlockedLevel));
      } catch {
        // ignore
      }
    }
  }

  private saveCheckpoint(cp: CheckpointData): void {
    this.checkpoint = cp;
    try {
      localStorage.setItem(CHECKPOINT_KEY, JSON.stringify(cp));
    } catch {
      // ignore
    }
  }

  private detectSoftwareWebGL(): boolean {
    try {
      const probeCanvas = document.createElement('canvas');
      const gl = probeCanvas.getContext('webgl2');
      if (!gl) return true;
      const ext = gl.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    } catch {
      return true;
    }
  }

  private initRendererAndScene(): void {
    this.isSoftwareGl = this.detectSoftwareWebGL();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.15;
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
    );
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h);
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.width = '100%';
    this.renderer.domElement.style.height = '100%';
    this.container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    const l1 = LEVELS[0];
    this.scene.background = new THREE.Color(l1.fogColor);
    this.fog = new THREE.FogExp2(l1.fogColor, 0.015);
    this.scene.fog = this.fog;

    this.camera = new THREE.PerspectiveCamera(64, w / h, 0.1, 180);
    this.camera.position.set(0, 1.85, 0);

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    this.hemiLight = new THREE.HemisphereLight(0xbbe6ff, 0x091326, 0.95);
    this.scene.add(this.hemiLight);

    this.keyLight = new THREE.DirectionalLight(0xfff5e8, 1.45);
    this.keyLight.position.set(6, 12, 8);
    if (!this.isSoftwareGl) {
      this.keyLight.castShadow = true;
      this.keyLight.shadow.mapSize.set(1024, 1024);
      this.keyLight.shadow.camera.near = 1;
      this.keyLight.shadow.camera.far = 60;
      const d = 14;
      this.keyLight.shadow.camera.left = -d;
      this.keyLight.shadow.camera.right = d;
      this.keyLight.shadow.camera.top = d;
      this.keyLight.shadow.camera.bottom = -d;
      this.keyLight.shadow.bias = -0.0005;
      this.keyLight.shadow.normalBias = 0.02;
    }
    this.scene.add(this.keyLight);
    this.scene.add(this.keyLight.target);

    this.rimLight = new THREE.DirectionalLight(0x38bdf8, 0.95);
    this.rimLight.position.set(-8, 6, -24);
    this.scene.add(this.rimLight);
    this.scene.add(this.rimLight.target);

    this.mats = createGameMaterials(this.renderer, this.isSoftwareGl);

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }
  }

  private initPools(): void {
    // Metal balls: shiny silver spheres, 0.12 game units radius
    this.ballGeo = new THREE.SphereGeometry(BALL_RADIUS, 20, 16);
    for (let i = 0; i < 36; i++) {
      const mesh = new THREE.Mesh(this.ballGeo, this.mats.metalBallMat);
      mesh.visible = false;
      mesh.castShadow = !this.isSoftwareGl;
      this.scene.add(mesh);
      this.ballPool.push({
        mesh,
        pos: new THREE.Vector3(),
        prevPos: new THREE.Vector3(),
        vel: new THREE.Vector3(),
        life: 0,
        active: false,
        didHit: false,
      });
    }

    const shardShape = new THREE.BufferGeometry();
    const verts = new Float32Array([
      0, 0.22, 0,
      -0.14, -0.13, 0.03,
      0.13, -0.1, -0.03,
      0, 0.22, -0.04,
      0.13, -0.1, -0.03,
      -0.14, -0.13, 0.03,
    ]);
    shardShape.setAttribute('position', new THREE.BufferAttribute(verts, 3));
    shardShape.computeVertexNormals();
    this.shardGeo = shardShape;

    for (let i = 0; i < 200; i++) {
      const mesh = new THREE.Mesh(this.shardGeo, this.mats.shardMat);
      mesh.visible = false;
      this.scene.add(mesh);
      this.shardPool.push({
        mesh,
        vel: new THREE.Vector3(),
        rotVel: new THREE.Vector3(),
        life: 0,
        active: false,
      });
    }
  }

  private buildTunnelBays(): void {
    for (let i = -1; i < 9; i++) {
      const { group, stripMat } = createTunnelBay(this.mats);
      const zCenter = -i * TUNNEL_BAY_LENGTH;
      group.position.z = zCenter;
      this.scene.add(group);
      this.tunnelBays.push({ group, stripMat, zCenter });
    }
  }

  private populateEntities(): void {
    for (const ent of this.entities) {
      this.scene.remove(ent.mesh);
    }
    this.entities = [];
    this.entityMap.clear();

    const defs = buildAllLevelEntities();
    for (const def of defs) {
      const mesh = buildEntityMesh(def, this.mats);
      mesh.visible = false;
      this.scene.add(mesh);

      const spinCore = mesh.getObjectByName('spinCore');
      const orbitHalo = mesh.getObjectByName('orbitHalo');
      const wpCore = mesh.getObjectByName('wpCore') as THREE.Mesh | undefined;
      const reinforcedMain = mesh.getObjectByName('reinforcedMain') as THREE.Mesh | undefined;
      const crackIndicator = mesh.getObjectByName('crackIndicator');

      const live: LiveEntity = {
        def,
        mesh,
        active: true,
        hp: def.hp,
        retracting: false,
        retractProgress: 0,
        baseX: def.x,
        baseY: def.y,
        currX: def.x,
        currY: def.y,
        rotZ: 0,
        spinCore,
        orbitHalo,
        wpCore,
        reinforcedMain,
        crackIndicator,
      };
      this.entities.push(live);
      this.entityMap.set(def.id, live);
    }
  }

  private resetWorldToLevel(levelNum: number, balls: number, score: number): void {
    const idx = Math.max(0, Math.min(LEVELS.length - 1, levelNum - 1));
    const lvl = LEVELS[idx];

    this.currentLevelIdx = idx;
    this.runStartLevel = lvl.id;
    this.distance = lvl.startDistance;
    this.balls = balls;
    this.score = score;
    this.lossReason = null;
    this.ballsThrown = 0;
    this.ballsHit = 0;
    this.goldenCollected = 0;
    this.crystalsCollected = 0;
    this.levelsCompleted = idx;

    this.bossEngaged = false;
    this.bossCurrentStep = 1;
    this.bossDefeated = false;

    this.elapsedPlayTime = 0;
    this.shakeIntensity = 0;
    this.momentSlowTimer = 0;
    this.timeScale = 1.0;
    this.comboCount = 0;
    this.comboMultiplier = 1;
    this.emptyGraceTimer = 0;
    this.screenFlash = 'none';
    this.screenFlashTimer = 0;

    for (const b of this.ballPool) {
      b.active = false;
      b.mesh.visible = false;
    }
    for (const s of this.shardPool) {
      s.active = false;
      s.mesh.visible = false;
    }

    for (const ent of this.entities) {
      ent.active = ent.def.distance > this.distance + 4;
      ent.hp = ent.def.hp;
      ent.retracting = false;
      ent.retractProgress = 0;
      ent.currX = ent.baseX;
      ent.currY = ent.baseY;
      ent.rotZ = 0;
      ent.mesh.position.set(ent.baseX, ent.baseY, -ent.def.distance);
      ent.mesh.rotation.set(0, 0, 0);
      ent.mesh.visible = false;

      if (ent.reinforcedMain) {
        ent.reinforcedMain.material = this.mats.reinforcedMat;
      }
      if (ent.crackIndicator) {
        ent.crackIndicator.visible = false;
      }
      if (ent.def.kind === 'boss_weakpoint') {
        const isFirst = ent.def.bossOrder === 1;
        if (ent.wpCore) {
          ent.wpCore.material = isFirst
            ? this.mats.weakPointActiveMat
            : this.mats.weakPointLockedMat;
        }
        if (ent.orbitHalo && (ent.orbitHalo as THREE.Mesh).isMesh) {
          (ent.orbitHalo as THREE.Mesh).material = isFirst
            ? this.mats.goldenCoreMat
            : this.mats.bossArmorMat;
        }
      }
    }

    const camZ = -this.distance;
    const baseBayIndex = Math.floor(-camZ / TUNNEL_BAY_LENGTH) - 1;
    this.tunnelBays.forEach((bay, i) => {
      const zCenter = -(baseBayIndex + i) * TUNNEL_BAY_LENGTH;
      bay.zCenter = zCenter;
      bay.group.position.z = zCenter;
    });

    this.camera.position.set(0, 1.85, camZ);
    this.showBanner(`LEVEL ${lvl.id} · ${lvl.name.toUpperCase()}`, lvl.mechanicNote, 2.8);
    soundEngine.setLevel(lvl.id);
    this.emitHud();
  }

  public startFreshGame(): void {
    soundEngine.initAndStartMusic();
    soundEngine.setPaused(false);
    this.saveCheckpoint({ level: 1, balls: STARTING_BALLS, score: 0 });
    this.resetWorldToLevel(1, STARTING_BALLS, 0);
    this.screen = 'playing';
    this.callbacks.onScreenChange('playing');
  }

  public startLevel(levelNum: number): void {
    const safeLevel = Math.max(1, Math.min(this.unlockedLevel, levelNum));
    soundEngine.initAndStartMusic();
    soundEngine.setPaused(false);
    this.resetWorldToLevel(safeLevel, STARTING_BALLS, 0);
    this.screen = 'playing';
    this.callbacks.onScreenChange('playing');
  }

  public restartCurrentLevel(): void {
    soundEngine.initAndStartMusic();
    soundEngine.setPaused(false);
    const cpLevel =
      this.checkpoint.level > 1 && this.currentLevelIdx + 1 >= this.checkpoint.level
        ? this.checkpoint.level
        : this.runStartLevel;
    this.resetWorldToLevel(cpLevel, STARTING_BALLS, 0);
    this.screen = 'playing';
    this.callbacks.onScreenChange('playing');
  }

  public returnToMainMenu(): void {
    this.screen = 'start';
    soundEngine.setPaused(true);
    this.callbacks.onScreenChange('start');
    this.emitHud();
  }

  public togglePause(): void {
    if (this.screen === 'playing') {
      this.screen = 'paused';
      soundEngine.setPaused(true);
      this.callbacks.onScreenChange('paused');
    } else if (this.screen === 'paused') {
      this.screen = 'playing';
      soundEngine.setPaused(false);
      this.lastTimestamp = performance.now();
      this.callbacks.onScreenChange('playing');
    }
  }

  public restartRun(): void {
    soundEngine.initAndStartMusic();
    soundEngine.setPaused(false);
    this.resetWorldToLevel(1, STARTING_BALLS, 0);
    this.screen = 'playing';
    this.callbacks.onScreenChange('playing');
  }

  public setAimFromClientCoords(clientX: number, clientY: number): void {
    const rect = this.renderer.domElement.getBoundingClientRect();
    if (rect.width <= 0 || rect.height <= 0) return;
    this.aimNormX = THREE.MathUtils.clamp(((clientX - rect.left) / rect.width) * 2 - 1, -0.96, 0.96);
    this.aimNormY = THREE.MathUtils.clamp(-((clientY - rect.top) / rect.height) * 2 + 1, -0.92, 0.92);
  }

  public throwBall(clientX?: number, clientY?: number): void {
    if (this.screen !== 'playing') return;
    if (typeof clientX === 'number' && typeof clientY === 'number') {
      this.setAimFromClientCoords(clientX, clientY);
    }

    if (this.balls <= 0) return;

    this.balls -= 1;
    this.ballsThrown += 1;
    soundEngine.playThrow();

    this.camera.updateMatrixWorld();
    _aimNdc.set(this.aimNormX, this.aimNormY);
    _raycaster.setFromCamera(_aimNdc, this.camera);

    let aimDist = 30;
    for (const ent of this.entities) {
      if (!ent.active) continue;
      if (ent.def.kind === 'level_portal' || ent.def.kind === 'final_portal' || ent.def.kind === 'boss_tower') {
        continue;
      }
      const dz = ent.def.distance - this.distance;
      if (dz < 1.2 || dz > 62) continue;
      _vec3A.set(ent.currX, ent.currY, -ent.def.distance);
      const distToRay = _raycaster.ray.distanceSqToPoint(_vec3A);
      const r = Math.max(ent.def.width, ent.def.height) * 0.65;
      if (distToRay < r * r && dz < aimDist) {
        aimDist = dz;
      }
    }

    _vec3B.copy(_raycaster.ray.origin).addScaledVector(_raycaster.ray.direction, aimDist);
    this.spawnBallToward(_vec3B, aimDist);

    if (this.balls === 0) {
      this.emptyGraceTimer = 0.78;
    }

    this.emitHud();
  }

  private spawnBallToward(targetPoint: THREE.Vector3, aimDist: number): void {
    const slot = this.ballPool.find((b) => !b.active);
    if (!slot) return;

    this.throwSide *= -1;
    const spawnX = this.camera.position.x + this.throwSide * 0.25;
    const spawnY = this.camera.position.y - 0.28;
    const spawnZ = this.camera.position.z - 0.42;

    slot.pos.set(spawnX, spawnY, spawnZ);
    slot.prevPos.copy(slot.pos);

    _vec3A.copy(targetPoint).sub(slot.pos).normalize();

    const flightTime = aimDist / BALL_SPEED;
    slot.vel.copy(_vec3A).multiplyScalar(BALL_SPEED);
    slot.vel.y += 0.5 * 4.2 * flightTime;

    slot.life = 2.4;
    slot.active = true;
    slot.didHit = false;
    slot.mesh.position.copy(slot.pos);
    slot.mesh.visible = true;
  }

  private spawnShatterBurst(
    pos: THREE.Vector3,
    count: number,
    mat: THREE.Material,
    speedScale = 1,
  ): void {
    let spawned = 0;
    for (const s of this.shardPool) {
      if (s.active) continue;
      s.active = true;
      s.mesh.material = mat;
      s.mesh.visible = true;
      s.mesh.position.set(
        pos.x + (Math.random() - 0.5) * 0.8,
        pos.y + (Math.random() - 0.5) * 0.8,
        pos.z + (Math.random() - 0.5) * 0.3,
      );
      const sc = 0.65 + Math.random() * 1.15;
      s.mesh.scale.set(sc, sc * (0.8 + Math.random() * 0.7), sc);
      s.mesh.rotation.set(
        Math.random() * Math.PI * 2,
        Math.random() * Math.PI * 2,
        Math.random() * Math.PI * 2,
      );

      s.vel.set(
        (Math.random() - 0.5) * 9.5 * speedScale,
        (Math.random() * 6.5 + 1.5) * speedScale,
        (Math.random() - 0.85) * 8.0 * speedScale,
      );
      s.rotVel.set(
        (Math.random() - 0.5) * 14,
        (Math.random() - 0.5) * 14,
        (Math.random() - 0.5) * 14,
      );
      s.life = 0.75 + Math.random() * 0.55;
      spawned++;
      if (spawned >= count) break;
    }
  }

  private emitPopupAtWorld(
    worldPos: THREE.Vector3,
    text: string,
    tone: ScorePopup['tone'],
    subtext?: string,
  ): void {
    _vec3C.copy(worldPos).project(this.camera);
    if (_vec3C.z > 1) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    const x = ((_vec3C.x + 1) * 0.5) * w;
    const y = ((-_vec3C.y + 1) * 0.5) * h;

    this.callbacks.onScorePopup({
      id: this.popupCounter++,
      x: THREE.MathUtils.clamp(x, 64, w - 64),
      y: THREE.MathUtils.clamp(y, 70, h - 70),
      text,
      subtext,
      tone,
    });
  }

  private showBanner(title: string, sub: string | null, duration = 2.5): void {
    this.levelBanner = title;
    this.levelSubBanner = sub;
    this.levelBannerTimer = duration;
  }

  private triggerFlash(kind: GameHudSnapshot['screenFlash'], duration = 0.25): void {
    this.screenFlash = kind;
    this.screenFlashTimer = duration;
  }

  private endGame(victory: boolean, reason: LossReason): void {
    this.screen = victory ? 'victory' : 'gameover';
    this.lossReason = reason;
    if (victory) {
      this.levelsCompleted = 10;
      this.unlockLevel(10);
    }
    this.saveBestScore();
    soundEngine.setPaused(true);
    if (victory) {
      soundEngine.playLevelComplete(true);
      this.triggerFlash('portal', 0.55);
    } else {
      soundEngine.playGameOver();
      this.triggerFlash('damage', 0.45);
    }
    this.emitHud();
    this.callbacks.onScreenChange(this.screen);
  }

  private segmentIntersectsBox(
    p0: THREE.Vector3,
    p1: THREE.Vector3,
    boxCenter: THREE.Vector3,
    halfW: number,
    halfH: number,
    halfD: number,
  ): boolean {
    const minX = boxCenter.x - halfW;
    const maxX = boxCenter.x + halfW;
    const minY = boxCenter.y - halfH;
    const maxY = boxCenter.y + halfH;
    const minZ = boxCenter.z - halfD;
    const maxZ = boxCenter.z + halfD;

    let tmin = 0;
    let tmax = 1;

    const dx = p1.x - p0.x;
    if (Math.abs(dx) < 1e-6) {
      if (p0.x < minX || p0.x > maxX) return false;
    } else {
      let t1 = (minX - p0.x) / dx;
      let t2 = (maxX - p0.x) / dx;
      if (t1 > t2) [t1, t2] = [t2, t1];
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) return false;
    }

    const dy = p1.y - p0.y;
    if (Math.abs(dy) < 1e-6) {
      if (p0.y < minY || p0.y > maxY) return false;
    } else {
      let t1 = (minY - p0.y) / dy;
      let t2 = (maxY - p0.y) / dy;
      if (t1 > t2) [t1, t2] = [t2, t1];
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) return false;
    }

    const dz = p1.z - p0.z;
    if (Math.abs(dz) < 1e-6) {
      if (p0.z < minZ || p0.z > maxZ) return false;
    } else {
      let t1 = (minZ - p0.z) / dz;
      let t2 = (maxZ - p0.z) / dz;
      if (t1 > t2) [t1, t2] = [t2, t1];
      tmin = Math.max(tmin, t1);
      tmax = Math.min(tmax, t2);
      if (tmin > tmax) return false;
    }

    return true;
  }

  private testBallAgainstEntity(ball: ActiveBall, ent: LiveEntity): boolean {
    const r = BALL_RADIUS + 0.08;
    const entZ = -ent.def.distance;

    if (ent.def.kind === 'glass_rotor') {
      const cosR = Math.cos(-ent.rotZ);
      const sinR = Math.sin(-ent.rotZ);

      const lx0 = (ball.prevPos.x - ent.currX) * cosR - (ball.prevPos.y - ent.currY) * sinR;
      const ly0 = (ball.prevPos.x - ent.currX) * sinR + (ball.prevPos.y - ent.currY) * cosR;
      const lz0 = ball.prevPos.z - entZ;

      const lx1 = (ball.pos.x - ent.currX) * cosR - (ball.pos.y - ent.currY) * sinR;
      const ly1 = (ball.pos.x - ent.currX) * sinR + (ball.pos.y - ent.currY) * cosR;
      const lz1 = ball.pos.z - entZ;

      _vec3A.set(lx0, ly0, lz0);
      _vec3B.set(lx1, ly1, lz1);
      _vec3C.set(0, 0, 0);

      const halfSpan = ent.def.width * 0.5 + r;
      const halfBlade = 0.28 + r;
      const halfD = 0.16 + r;

      return (
        this.segmentIntersectsBox(_vec3A, _vec3B, _vec3C, halfSpan, halfBlade, halfD) ||
        this.segmentIntersectsBox(_vec3A, _vec3B, _vec3C, halfBlade, halfSpan, halfD)
      );
    }

    _vec3C.set(ent.currX, ent.currY, entZ);
    return this.segmentIntersectsBox(
      ball.prevPos,
      ball.pos,
      _vec3C,
      ent.def.width * 0.5 + r,
      ent.def.height * 0.5 + r,
      ent.def.depth * 0.5 + r,
    );
  }

  private registerComboHit(): void {
    const prevMult = this.comboMultiplier;
    this.comboCount += 1;
    this.comboMultiplier = Math.min(5, 1 + Math.floor(this.comboCount / 3));
    if (this.comboMultiplier > prevMult) {
      soundEngine.playComboTick(this.comboMultiplier);
    }
  }

  private handleBallHitEntity(ball: ActiveBall, ent: LiveEntity): void {
    const pos = _vec3C.set(ent.currX, ent.currY, -ent.def.distance);
    const kind = ent.def.kind;

    // Unbreakable obstacles & Boss shields deflect balls
    if (kind === 'metal_barrier' || kind === 'laser_barrier' || kind === 'boss_shield') {
      soundEngine.playMetalClang();
      ball.vel.z = Math.abs(ball.vel.z) * 0.5;
      ball.vel.x = (Math.random() - 0.5) * 12;
      ball.vel.y = 4 + Math.random() * 4;
      ball.life = Math.min(ball.life, 0.4);
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.04);
      return;
    }

    // Boss ordered weak points
    if (kind === 'boss_weakpoint') {
      if (ent.def.bossOrder !== this.bossCurrentStep) {
        soundEngine.playMetalClang();
        ball.vel.z = Math.abs(ball.vel.z) * 0.45;
        ball.life = Math.min(ball.life, 0.35);
        this.emitPopupAtWorld(pos, `HIT TARGET #${this.bossCurrentStep}`, 'danger');
        return;
      }

      if (!ball.didHit) {
        ball.didHit = true;
        this.ballsHit += 1;
      }
      ent.active = false;
      ent.mesh.visible = false;
      ball.vel.multiplyScalar(0.75);
      ball.life = Math.min(ball.life, 0.35);

      this.registerComboHit();
      const reward = ent.def.ballReward ?? 3;
      this.balls += reward;
      this.emptyGraceTimer = 0;

      const pts = ent.def.points * this.comboMultiplier;
      this.score += pts;
      this.saveBestScore();

      this.bossCurrentStep += 1;
      const isFinalHit = this.bossCurrentStep > 4;

      soundEngine.playBossImpact(isFinalHit);
      this.spawnShatterBurst(pos, 26, this.mats.goldenShardMat, 1.3);
      this.shakeIntensity = Math.max(this.shakeIntensity, isFinalHit ? 0.45 : 0.22);
      this.momentSlowTimer = isFinalHit ? 0.75 : 0.38;
      this.triggerFlash(isFinalHit ? 'portal' : 'golden', 0.35);

      if (isFinalHit) {
        this.bossDefeated = true;
        this.bossEngaged = false;
        const tower = this.entityMap.get('boss_tower_main');
        if (tower && tower.active) {
          tower.active = false;
          tower.mesh.visible = false;
          this.score += tower.def.points;
          this.spawnShatterBurst(
            new THREE.Vector3(tower.currX, tower.currY, -tower.def.distance),
            48,
            this.mats.crystalShardMat,
            1.6,
          );
        }
        ['boss_shield_1', 'boss_shield_2'].forEach((sid) => {
          const sh = this.entityMap.get(sid);
          if (sh) {
            sh.active = false;
            sh.mesh.visible = false;
          }
        });
        this.emitPopupAtWorld(pos, 'BOSS DESTROYED!', 'boss', '+2,500 pts');
      } else {
        // Activate next ordered weak point visually
        const nextWp = this.entityMap.get(`boss_wp_${this.bossCurrentStep}`);
        if (nextWp) {
          if (nextWp.wpCore) nextWp.wpCore.material = this.mats.weakPointActiveMat;
          if (nextWp.orbitHalo && (nextWp.orbitHalo as THREE.Mesh).isMesh) {
            (nextWp.orbitHalo as THREE.Mesh).material = this.mats.goldenCoreMat;
          }
        }
        this.emitPopupAtWorld(pos, `CORE ${this.bossCurrentStep - 1}/4 DOWN`, 'boss', `+${reward} balls · +${pts}`);
      }
      return;
    }

    if (!ball.didHit) {
      ball.didHit = true;
      this.ballsHit += 1;
    }

    // Reinforced purple glass: 2 hits!
    if (kind === 'reinforced_glass' && ent.hp > 1) {
      ent.hp -= 1;
      ball.vel.z = Math.abs(ball.vel.z) * 0.35;
      ball.vel.x = (Math.random() - 0.5) * 6;
      ball.life = Math.min(ball.life, 0.3);

      if (ent.reinforcedMain) {
        ent.reinforcedMain.material = this.mats.reinforcedCrackedMat;
      }
      if (ent.crackIndicator) {
        ent.crackIndicator.visible = true;
      }

      soundEngine.playReinforcedCrack();
      this.spawnShatterBurst(pos, 8, this.mats.reinforcedShardMat, 0.75);
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.08);
      this.registerComboHit();
      const chipPts = 90 * this.comboMultiplier;
      this.score += chipPts;
      this.saveBestScore();
      this.emitPopupAtWorld(pos, 'CRACKED (1/2)', 'reinforced', `+${chipPts}`);
      return;
    }

    // Destroy entity
    ent.active = false;
    ent.mesh.visible = false;

    ball.vel.multiplyScalar(0.85);
    ball.life = Math.min(ball.life, 0.5);

    this.registerComboHit();
    const pts = ent.def.points * this.comboMultiplier;
    this.score += pts;
    this.saveBestScore();

    if (kind === 'crystal' || kind === 'golden_crystal') {
      const isGold = kind === 'golden_crystal';
      const reward = ent.def.ballReward ?? (isGold ? 8 : 3);
      this.balls += reward;
      this.emptyGraceTimer = 0;

      if (isGold) this.goldenCollected += 1;
      else this.crystalsCollected += 1;

      soundEngine.playCrystalCollect(isGold);
      this.spawnShatterBurst(
        pos,
        isGold ? 24 : 16,
        isGold ? this.mats.goldenShardMat : this.mats.crystalShardMat,
        isGold ? 1.25 : 1.0,
      );
      this.triggerFlash(isGold ? 'golden' : 'crystal', isGold ? 0.3 : 0.16);
      this.shakeIntensity = Math.max(this.shakeIntensity, isGold ? 0.14 : 0.06);
      if (isGold) this.momentSlowTimer = 0.45;

      this.emitPopupAtWorld(
        pos,
        `+${reward} BALLS`,
        isGold ? 'golden' : 'crystal',
        `+${pts}${this.comboMultiplier > 1 ? ` · x${this.comboMultiplier}` : ''}`,
      );
    } else if (kind === 'glass_latch') {
      soundEngine.playGlassShatter(1.2);
      this.spawnShatterBurst(pos, 18, this.mats.crystalShardMat, 1.1);
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.1);
      this.momentSlowTimer = 0.3;

      if (ent.def.linkedBarrierId) {
        const linked = this.entityMap.get(ent.def.linkedBarrierId);
        if (linked && linked.active) {
          linked.retracting = true;
        }
      }
      this.emitPopupAtWorld(pos, 'PATH CLEARED', 'crystal', `+${pts}`);
    } else {
      const isReinf = kind === 'reinforced_glass';
      soundEngine.playGlassShatter(isReinf || kind === 'glass_rotor' ? 1.25 : 1.0);
      this.spawnShatterBurst(
        pos,
        isReinf || kind === 'glass_rotor' ? 22 : 16,
        isReinf ? this.mats.reinforcedShardMat : this.mats.shardMat,
        1.0,
      );
      this.shakeIntensity = Math.max(this.shakeIntensity, 0.075);
      if (kind === 'glass_rotor' || isReinf) {
        this.momentSlowTimer = 0.28;
      }
      this.emitPopupAtWorld(
        pos,
        `+${pts}`,
        isReinf ? 'reinforced' : 'glass',
        this.comboMultiplier > 1 ? `Combo x${this.comboMultiplier}` : undefined,
      );
    }
  }

  private updateSimulation(realDt: number): void {
    if (this.screenFlashTimer > 0) {
      this.screenFlashTimer = Math.max(0, this.screenFlashTimer - realDt);
      if (this.screenFlashTimer === 0) this.screenFlash = 'none';
    }
    if (this.levelBannerTimer > 0) {
      this.levelBannerTimer = Math.max(0, this.levelBannerTimer - realDt);
      if (this.levelBannerTimer === 0) {
        this.levelBanner = null;
        this.levelSubBanner = null;
      }
    }

    if (this.screen === 'start') {
      this.previewDistance = (this.previewDistance + 4.5 * realDt) % 145;
      const previewZ = -this.previewDistance;
      this.camera.position.set(
        Math.sin(this.previewDistance * 0.06) * 0.45,
        1.85 + Math.cos(this.previewDistance * 0.09) * 0.1,
        previewZ,
      );
      this.camera.rotation.set(0.015, Math.sin(this.previewDistance * 0.04) * 0.05, 0);
      this.updateTunnelRecycling(previewZ, LEVELS[0].accentColor);
      this.updatePreviewLights(previewZ);

      for (const ent of this.entities) {
        const dz = ent.def.distance - this.previewDistance;
        const inView = ent.def.level === 1 && dz > 2 && dz < 110;
        ent.mesh.visible = inView;
        if (inView) {
          if (ent.spinCore) ent.spinCore.rotation.y += 1.5 * realDt;
          if (ent.orbitHalo) ent.orbitHalo.rotation.z += 1.8 * realDt;
        }
      }
      return;
    }

    if (this.screen !== 'playing') return;

    if (this.momentSlowTimer > 0) {
      this.momentSlowTimer = Math.max(0, this.momentSlowTimer - realDt);
    }

    const targetScale = this.momentSlowTimer > 0 ? 0.42 : 1.0;
    this.timeScale = THREE.MathUtils.damp(this.timeScale, targetScale, 12, realDt);
    const dt = realDt * this.timeScale;
    this.elapsedPlayTime += dt;

    const lvl = LEVELS[this.currentLevelIdx];

    // Boss engagement hold at distance = 2849 until all 4 ordered weak points are shattered
    if (lvl.id === 10 && !this.bossDefeated && this.distance >= 2849) {
      if (!this.bossEngaged) {
        this.bossEngaged = true;
        this.showBanner('FINAL BOSS · MECHANICAL TOWER', 'Destroy weak points in order 1 -> 2 -> 3 -> 4', 3.4);
      }
      this.distance = 2849;
    } else {
      this.distance += lvl.speed * dt;
    }

    const camZ = -this.distance;

    const targetYaw = -this.aimNormX * 0.09;
    const targetPitch = this.aimNormY * 0.065;
    this.camYaw = THREE.MathUtils.damp(this.camYaw, targetYaw, 10, realDt);
    this.camPitch = THREE.MathUtils.damp(this.camPitch, targetPitch, 10, realDt);
    this.shakeIntensity = THREE.MathUtils.damp(this.shakeIntensity, 0, 10, realDt);

    const shakeX = (Math.random() - 0.5) * this.shakeIntensity;
    const shakeY = (Math.random() - 0.5) * this.shakeIntensity;
    const bobY = this.bossEngaged ? 0 : Math.sin(this.elapsedPlayTime * lvl.speed * 0.5) * 0.025;

    this.camera.position.set(shakeX, 1.85 + bobY + shakeY, camZ);
    this.camera.rotation.set(this.camPitch, this.camYaw, shakeX * 0.05);

    _fogColorTarget.setHex(lvl.fogColor);
    this.fog.color.lerp(_fogColorTarget, 1 - Math.exp(-3 * realDt));
    (this.scene.background as THREE.Color).copy(this.fog.color);

    _accentColorTarget.setHex(lvl.accentColor);
    this.rimLight.color.lerp(_accentColorTarget, 1 - Math.exp(-3 * realDt));

    this.updateTunnelRecycling(camZ, lvl.accentColor);
    this.updatePreviewLights(camZ);

    for (const ent of this.entities) {
      const dz = ent.def.distance - this.distance;
      const inView = dz > -12 && dz < 118;

      if (!ent.active) {
        ent.mesh.visible = false;
        continue;
      }

      ent.mesh.visible = inView;
      if (!inView) continue;

      if (ent.retracting && ent.def.retractDir) {
        ent.retractProgress = Math.min(1, ent.retractProgress + dt * 2.8);
        const ease = 1 - Math.pow(1 - ent.retractProgress, 3);
        ent.currX = ent.baseX + ent.def.retractDir.x * ease;
        ent.currY = ent.baseY + ent.def.retractDir.y * ease;
        ent.mesh.position.x = ent.currX;
        ent.mesh.position.y = ent.currY;
        if (ent.retractProgress >= 1) {
          ent.active = false;
        }
      } else if (ent.def.motion) {
        const m = ent.def.motion;
        if (m.axis === 'x') {
          ent.currX = ent.baseX + Math.sin(this.elapsedPlayTime * m.speed + m.phase) * m.amplitude;
          ent.mesh.position.x = ent.currX;
        } else if (m.axis === 'y') {
          ent.currY = ent.baseY + Math.sin(this.elapsedPlayTime * m.speed + m.phase) * m.amplitude;
          ent.mesh.position.y = ent.currY;
        } else if (m.axis === 'spinZ') {
          ent.rotZ += m.amplitude * dt;
          ent.mesh.rotation.z = ent.rotZ;
        }
      }

      if (ent.spinCore) ent.spinCore.rotation.y += 1.8 * dt;
      if (ent.orbitHalo) {
        ent.orbitHalo.rotation.z += 2.2 * dt;
        ent.orbitHalo.rotation.x += 1.0 * dt;
      }

      // Player collision checks
      if (dz <= 0.72 && dz >= -0.6) {
        if (ent.def.kind === 'level_portal') {
          ent.active = false;
          this.score += ent.def.points;
          this.levelsCompleted = Math.max(this.levelsCompleted, ent.def.level);
          this.balls += 3;
          this.emptyGraceTimer = 0;

          soundEngine.playLevelComplete(false);
          this.triggerFlash('portal', 0.35);
          this.momentSlowTimer = 0.35;

          if (this.currentLevelIdx < LEVELS.length - 1) {
            this.currentLevelIdx += 1;
            const nextLvl = LEVELS[this.currentLevelIdx];
            this.unlockLevel(nextLvl.id);
            soundEngine.setLevel(nextLvl.id);

            // Checkpoints after Levels 3, 6, and 9
            if (LEVELS[this.currentLevelIdx - 1].checkpointAfter) {
              this.saveCheckpoint({
                level: nextLvl.id,
                balls: this.balls,
                score: this.score,
              });
              this.showBanner(
                `LEVEL ${nextLvl.id} · ${nextLvl.name.toUpperCase()}`,
                `Checkpoint saved · ${nextLvl.mechanicNote}`,
                3.0,
              );
            } else {
              this.showBanner(
                `LEVEL ${nextLvl.id} · ${nextLvl.name.toUpperCase()}`,
                nextLvl.mechanicNote,
                2.6,
              );
            }
          }
          continue;
        }

        if (ent.def.kind === 'final_portal') {
          ent.active = false;
          if (this.balls >= 1) {
            // Bonus rewards for remaining balls & accuracy
            const accBonus = Math.round(
              (this.ballsThrown > 0 ? this.ballsHit / this.ballsThrown : 0) * 1000,
            );
            this.score += ent.def.points + this.balls * 75 + accBonus;
            this.endGame(true, null);
          } else {
            this.endGame(false, 'balls');
          }
          return;
        }

        const overlapX = Math.abs(ent.currX) < ent.def.width * 0.5 + 0.72;
        const overlapY = Math.abs(ent.currY - 1.85) < ent.def.height * 0.5 + 0.72;

        if (overlapX && overlapY) {
          const isDangerous =
            (ent.def.kind === 'metal_barrier' || ent.def.kind === 'laser_barrier') &&
            !ent.retracting;
          const isGlass =
            ent.def.kind === 'glass_panel' ||
            ent.def.kind === 'glass_cube' ||
            ent.def.kind === 'glass_pyramid' ||
            ent.def.kind === 'glass_rotor' ||
            ent.def.kind === 'reinforced_glass';

          if (isDangerous || isGlass) {
            ent.active = false;
            ent.mesh.visible = false;

            // Hitting a dangerous obstacle or un-smashed glass costs 5 metal balls!
            this.balls = Math.max(0, this.balls - HAZARD_PENALTY_BALLS);
            this.comboCount = 0;
            this.comboMultiplier = 1;

            soundEngine.playCollision();
            if (isGlass) {
              this.spawnShatterBurst(
                _vec3C.set(ent.currX, ent.currY, -ent.def.distance),
                20,
                ent.def.kind === 'reinforced_glass'
                  ? this.mats.reinforcedShardMat
                  : this.mats.shardMat,
                1.3,
              );
            }
            this.shakeIntensity = 0.48;
            this.triggerFlash('damage', 0.4);
            this.emitPopupAtWorld(
              _vec3C.set(0, 2.05, camZ - 2.4),
              `-${HAZARD_PENALTY_BALLS} BALLS`,
              'danger',
              isDangerous ? 'Obstacle warning!' : 'Glass impact!',
            );

            if (this.balls <= 0) {
              this.endGame(false, 'balls');
              return;
            }
          }
        }
      }
    }

    // Update flying metal balls
    let anyBallFlying = false;
    for (const b of this.ballPool) {
      if (!b.active) continue;
      anyBallFlying = true;
      b.life -= dt;
      if (b.life <= 0) {
        if (!b.didHit) {
          this.comboCount = 0;
          this.comboMultiplier = 1;
        }
        b.active = false;
        b.mesh.visible = false;
        continue;
      }

      b.prevPos.copy(b.pos);
      b.vel.y -= 4.2 * dt;
      b.pos.addScaledVector(b.vel, dt);

      if (b.pos.y < BALL_RADIUS) {
        b.pos.y = BALL_RADIUS;
        b.vel.y = Math.abs(b.vel.y) * 0.48;
      }
      if (Math.abs(b.pos.x) > 5.3) {
        b.pos.x = Math.sign(b.pos.x) * 5.3;
        b.vel.x *= -0.55;
      }

      b.mesh.position.copy(b.pos);

      for (const ent of this.entities) {
        if (!ent.active) continue;
        if (
          ent.def.kind === 'level_portal' ||
          ent.def.kind === 'final_portal' ||
          ent.def.kind === 'boss_tower'
        ) {
          continue;
        }
        const dz = ent.def.distance - this.distance;
        if (dz < -2 || dz > 68) continue;

        if (this.testBallAgainstEntity(b, ent)) {
          this.handleBallHitEntity(b, ent);
          break;
        }
      }
    }

    if (this.balls <= 0) {
      if (!anyBallFlying) {
        this.endGame(false, 'balls');
        return;
      }
      this.emptyGraceTimer -= realDt;
      if (this.emptyGraceTimer <= 0) {
        this.endGame(false, 'balls');
        return;
      }
    }

    // Update glass shards
    for (const s of this.shardPool) {
      if (!s.active) continue;
      s.life -= dt;
      if (s.life <= 0) {
        s.active = false;
        s.mesh.visible = false;
        continue;
      }

      s.vel.y -= 18 * dt;
      s.mesh.position.addScaledVector(s.vel, dt);
      if (s.mesh.position.y < 0.08) {
        s.mesh.position.y = 0.08;
        s.vel.y = Math.abs(s.vel.y) * 0.35;
        s.vel.x *= 0.8;
        s.vel.z *= 0.8;
      }
      s.mesh.rotation.x += s.rotVel.x * dt;
      s.mesh.rotation.y += s.rotVel.y * dt;
      s.mesh.rotation.z += s.rotVel.z * dt;
    }

    this.hudEmitAccum += realDt;
    if (this.hudEmitAccum >= 0.05) {
      this.hudEmitAccum = 0;
      this.emitHud();
    }
  }

  private updateTunnelRecycling(camZ: number, accentHex?: number): void {
    const frontLimit = camZ + TUNNEL_BAY_LENGTH * 1.5;
    let minZ = Infinity;
    let maxZ = -Infinity;
    for (const bay of this.tunnelBays) {
      if (bay.zCenter < minZ) minZ = bay.zCenter;
      if (bay.zCenter > maxZ) maxZ = bay.zCenter;
    }

    if (camZ - maxZ > TUNNEL_BAY_LENGTH * 2 || minZ - camZ > TUNNEL_BAY_LENGTH * 2) {
      const baseBayIndex = Math.floor(-camZ / TUNNEL_BAY_LENGTH) - 1;
      this.tunnelBays.forEach((bay, idx) => {
        const zCenter = -(baseBayIndex + idx) * TUNNEL_BAY_LENGTH;
        bay.zCenter = zCenter;
        bay.group.position.z = zCenter;
      });
      return;
    }

    for (const bay of this.tunnelBays) {
      if (bay.zCenter > frontLimit) {
        minZ -= TUNNEL_BAY_LENGTH;
        bay.zCenter = minZ;
        bay.group.position.z = minZ;
      }
      if (accentHex !== undefined) {
        _accentColorTarget.setHex(accentHex);
        bay.stripMat.emissive.lerp(_accentColorTarget, 0.08);
      }
    }
  }

  private updatePreviewLights(camZ: number): void {
    this.keyLight.position.set(6, 12, camZ + 8);
    this.keyLight.target.position.set(0, 1.5, camZ - 14);
    this.rimLight.position.set(-8, 6, camZ - 24);
    this.rimLight.target.position.set(0, 1.8, camZ - 8);
  }

  private computeUpcomingWarning(): {
    text: string | null;
    seconds: number;
    safePath: string | null;
  } {
    if (this.screen !== 'playing') return { text: null, seconds: 0, safePath: null };
    const lvl = LEVELS[this.currentLevelIdx];
    const lookAheadDist = lvl.speed * 3.1; // 3-second warning lead time

    for (const ent of this.entities) {
      if (!ent.active || ent.retracting) continue;
      if (ent.def.kind !== 'metal_barrier' && ent.def.kind !== 'laser_barrier') continue;

      const distAhead = ent.def.distance - this.distance;
      if (distAhead <= 0.5 || distAhead > lookAheadDist) continue;

      const nearCenter =
        Math.abs(ent.currX) < ent.def.width * 0.5 + 1.2 || Boolean(ent.def.warningLabel);

      if (nearCenter) {
        soundEngine.playWarningAlarm();
        return {
          text: ent.def.warningLabel || 'DANGER AHEAD',
          seconds: distAhead / lvl.speed,
          safePath: ent.def.safePathHint || null,
        };
      }
    }
    return { text: null, seconds: 0, safePath: null };
  }

  private emitHud(): void {
    const lvl = LEVELS[this.currentLevelIdx];
    const levelProgress = THREE.MathUtils.clamp(
      (this.distance - lvl.startDistance) / lvl.length,
      0,
      1,
    );
    const warning = this.computeUpcomingWarning();
    const accuracyPercent =
      this.ballsThrown > 0 ? Math.min(100, Math.round((this.ballsHit / this.ballsThrown) * 100)) : 100;

    this.callbacks.onHudUpdate({
      balls: this.balls,
      score: this.score,
      bestScore: this.bestScore,
      distance: Math.floor(this.distance),
      totalDistance: TOTAL_GAME_DISTANCE,
      level: lvl.id,
      levelName: lvl.name,
      levelProgress,
      comboCount: this.comboCount,
      comboMultiplier: this.comboMultiplier,
      ballsThrown: this.ballsThrown,
      ballsHit: this.ballsHit,
      accuracyPercent,
      goldenCollected: this.goldenCollected,
      crystalsCollected: this.crystalsCollected,
      levelsCompleted: this.levelsCompleted,
      unlockedLevel: this.unlockedLevel,
      checkpointLevel: this.checkpoint.level,
      warningText: warning.text,
      warningSeconds: warning.seconds,
      safePathHint: warning.safePath,
      levelBanner: this.levelBanner,
      levelSubBanner: this.levelSubBanner,
      bossState: this.bossEngaged
        ? {
            active: true,
            currentStep: Math.min(4, this.bossCurrentStep),
            totalSteps: 4,
            hpRemaining: Math.max(0, 5 - this.bossCurrentStep),
          }
        : null,
      lossReason: this.lossReason,
      screenFlash: this.screenFlash,
    });
  }

  private afterDraw(cb: () => void): void {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
    if (!sync) {
      this.frameId = window.setTimeout(cb, 80);
      return;
    }
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        gl.deleteSync(sync);
        return;
      }
      const state = gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private scheduleNextFrame(): void {
    if (this.disposed) return;
    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  }

  private tick = (): void => {
    if (this.disposed) return;
    const now = performance.now();
    const rawDt = (now - this.lastTimestamp) / 1000;
    this.lastTimestamp = now;
    const realDt = Math.min(Math.max(rawDt, 0.001), 0.05);

    this.updateSimulation(realDt);
    this.renderer.render(this.scene, this.camera);
    this.scheduleNextFrame();
  };

  private onResize = (): void => {
    if (this.disposed) return;
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    if (w <= 0 || h <= 0) return;

    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
    this.renderer.setPixelRatio(
      this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2),
    );
  };

  private bindResize(): void {
    window.addEventListener('resize', this.onResize);
  }

  public dispose(): void {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    clearTimeout(this.frameId);
    window.removeEventListener('resize', this.onResize);

    this.ballGeo.dispose();
    this.shardGeo.dispose();
    this.mats.dispose();
    this.tunnelBays.forEach((b) => b.stripMat.dispose());
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
