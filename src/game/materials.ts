import * as THREE from 'three';

export interface GameMaterialSet {
  floorMat: THREE.MeshStandardMaterial;
  wallMat: THREE.MeshStandardMaterial;
  ribMat: THREE.MeshStandardMaterial;
  silverFrameMat: THREE.MeshStandardMaterial;
  glassMat: THREE.MeshPhysicalMaterial;
  glassEdgeMat: THREE.LineBasicMaterial;
  reinforcedMat: THREE.MeshPhysicalMaterial;
  reinforcedCrackedMat: THREE.MeshPhysicalMaterial;
  reinforcedEdgeMat: THREE.LineBasicMaterial;
  glassLatchMat: THREE.MeshPhysicalMaterial;
  glassLatchEdgeMat: THREE.LineBasicMaterial;
  metalBallMat: THREE.MeshStandardMaterial;
  crystalMat: THREE.MeshPhysicalMaterial;
  crystalCoreMat: THREE.MeshStandardMaterial;
  goldenCrystalMat: THREE.MeshPhysicalMaterial;
  goldenCoreMat: THREE.MeshStandardMaterial;
  barrierDarkMat: THREE.MeshStandardMaterial;
  barrierRedTrimMat: THREE.MeshStandardMaterial;
  barrierHazardMat: THREE.MeshStandardMaterial;
  laserBeamMat: THREE.MeshStandardMaterial;
  laserCoreMat: THREE.MeshBasicMaterial;
  bossArmorMat: THREE.MeshStandardMaterial;
  bossGlassMat: THREE.MeshPhysicalMaterial;
  weakPointActiveMat: THREE.MeshStandardMaterial;
  weakPointLockedMat: THREE.MeshStandardMaterial;
  pedestalMat: THREE.MeshStandardMaterial;
  shardMat: THREE.MeshPhysicalMaterial;
  reinforcedShardMat: THREE.MeshStandardMaterial;
  crystalShardMat: THREE.MeshStandardMaterial;
  goldenShardMat: THREE.MeshStandardMaterial;
  portalRingMat: THREE.MeshStandardMaterial;
  portalFieldMat: THREE.MeshBasicMaterial;
  tunnelGlassMat: THREE.MeshPhysicalMaterial;
  dispose: () => void;
}

function createFloorGridTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#071022';
  ctx.fillRect(0, 0, 512, 512);

  const grad = ctx.createLinearGradient(0, 0, 512, 0);
  grad.addColorStop(0, 'rgba(56, 189, 248, 0.16)');
  grad.addColorStop(0.16, 'rgba(15, 23, 42, 0)');
  grad.addColorStop(0.5, 'rgba(148, 197, 255, 0.06)');
  grad.addColorStop(0.84, 'rgba(15, 23, 42, 0)');
  grad.addColorStop(1, 'rgba(56, 189, 248, 0.16)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = 'rgba(125, 211, 252, 0.18)';
  ctx.lineWidth = 2;
  for (let i = 0; i <= 512; i += 64) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, 512);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(512, i);
    ctx.stroke();
  }

  // Safe center guide rails
  ctx.fillStyle = 'rgba(56, 189, 248, 0.35)';
  ctx.fillRect(252, 0, 8, 512);
  ctx.fillStyle = 'rgba(224, 242, 254, 0.45)';
  ctx.fillRect(32, 0, 4, 512);
  ctx.fillRect(476, 0, 4, 512);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAniso;
  return tex;
}

function createHazardStripeTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#0c0d14';
  ctx.fillRect(0, 0, 256, 256);

  ctx.fillStyle = '#dc2626';
  const stripeW = 32;
  for (let x = -256; x < 512; x += stripeW * 2) {
    ctx.beginPath();
    ctx.moveTo(x, 0);
    ctx.lineTo(x + stripeW, 0);
    ctx.lineTo(x + stripeW - 256, 256);
    ctx.lineTo(x - 256, 256);
    ctx.closePath();
    ctx.fill();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  tex.anisotropy = maxAniso;
  return tex;
}

function createWallPanelTexture(maxAniso: number): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext('2d')!;

  ctx.fillStyle = '#060d1c';
  ctx.fillRect(0, 0, 512, 512);

  ctx.strokeStyle = 'rgba(148, 197, 255, 0.14)';
  ctx.lineWidth = 3;
  ctx.strokeRect(12, 12, 488, 488);
  ctx.strokeRect(12, 256, 488, 244);

  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, 'rgba(56, 189, 248, 0.08)');
  g.addColorStop(0.5, 'rgba(255, 255, 255, 0.03)');
  g.addColorStop(1, 'rgba(14, 165, 233, 0.1)');
  ctx.fillStyle = g;
  ctx.fillRect(14, 14, 484, 484);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = maxAniso;
  return tex;
}

export function createGameMaterials(
  renderer: THREE.WebGLRenderer,
  isSoftwareGl: boolean,
): GameMaterialSet {
  const maxAniso = renderer.capabilities.getMaxAnisotropy();
  const floorTex = createFloorGridTexture(maxAniso);
  const hazardTex = createHazardStripeTexture(maxAniso);
  const wallTex = createWallPanelTexture(maxAniso);

  const floorMat = new THREE.MeshStandardMaterial({
    map: floorTex,
    color: 0xdbeafe,
    roughness: 0.22,
    metalness: 0.72,
    envMapIntensity: 1.15,
  });

  const wallMat = new THREE.MeshStandardMaterial({
    map: wallTex,
    color: 0xcbe4ff,
    roughness: 0.3,
    metalness: 0.65,
    envMapIntensity: 1.0,
  });

  const ribMat = new THREE.MeshStandardMaterial({
    color: 0x24344d,
    roughness: 0.3,
    metalness: 0.88,
    envMapIntensity: 1.25,
  });

  const silverFrameMat = new THREE.MeshStandardMaterial({
    color: 0xe2ecfa,
    roughness: 0.16,
    metalness: 0.94,
    envMapIntensity: 1.45,
  });

  // Normal glass: transparent blue and white
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xd6f2ff,
    roughness: 0.04,
    metalness: 0.05,
    transmission: isSoftwareGl ? 0 : 0.86,
    transparent: true,
    opacity: isSoftwareGl ? 0.42 : 0.96,
    ior: 1.52,
    thickness: 0.35,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04,
    envMapIntensity: 1.85,
    depthWrite: false,
  });

  const glassEdgeMat = new THREE.LineBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.78,
  });

  // Reinforced glass: thick purple transparent blocks (2 hits)
  const reinforcedMat = new THREE.MeshPhysicalMaterial({
    color: 0xa855f7,
    emissive: 0x581c87,
    emissiveIntensity: 0.45,
    roughness: 0.08,
    metalness: 0.15,
    transmission: isSoftwareGl ? 0 : 0.7,
    transparent: true,
    opacity: isSoftwareGl ? 0.68 : 0.94,
    ior: 1.65,
    thickness: 0.6,
    clearcoat: 1.0,
    envMapIntensity: 1.8,
  });

  const reinforcedCrackedMat = new THREE.MeshPhysicalMaterial({
    color: 0xe9d5ff,
    emissive: 0xc026d3,
    emissiveIntensity: 1.15,
    roughness: 0.28,
    metalness: 0.2,
    transparent: true,
    opacity: 0.82,
    clearcoat: 1.0,
    envMapIntensity: 1.6,
  });

  const reinforcedEdgeMat = new THREE.LineBasicMaterial({
    color: 0xe9d5ff,
    transparent: true,
    opacity: 0.92,
  });

  const glassLatchMat = new THREE.MeshPhysicalMaterial({
    color: 0x38bdf8,
    emissive: 0x0284c7,
    emissiveIntensity: 0.95,
    roughness: 0.05,
    metalness: 0.12,
    transmission: isSoftwareGl ? 0 : 0.62,
    transparent: true,
    opacity: isSoftwareGl ? 0.8 : 0.96,
    clearcoat: 1.0,
    envMapIntensity: 1.7,
  });

  const glassLatchEdgeMat = new THREE.LineBasicMaterial({
    color: 0x7dd3fc,
    transparent: true,
    opacity: 0.95,
  });

  const metalBallMat = new THREE.MeshStandardMaterial({
    color: 0xf1f5f9,
    roughness: 0.09,
    metalness: 0.96,
    envMapIntensity: 1.75,
  });

  // Bright blue glowing diamond crystals (+3)
  const crystalMat = new THREE.MeshPhysicalMaterial({
    color: 0x38d9ff,
    emissive: 0x0284c7,
    emissiveIntensity: 0.72,
    roughness: 0.04,
    metalness: 0.12,
    transmission: isSoftwareGl ? 0 : 0.72,
    transparent: true,
    opacity: isSoftwareGl ? 0.75 : 0.96,
    ior: 1.9,
    clearcoat: 1.0,
    envMapIntensity: 2.0,
  });

  const crystalCoreMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.6,
    roughness: 0.12,
    metalness: 0.25,
  });

  // Rare glowing gold diamond crystals (+8)
  const goldenCrystalMat = new THREE.MeshPhysicalMaterial({
    color: 0xfbbf24,
    emissive: 0xd97706,
    emissiveIntensity: 0.88,
    roughness: 0.04,
    metalness: 0.28,
    transmission: isSoftwareGl ? 0 : 0.65,
    transparent: true,
    opacity: isSoftwareGl ? 0.82 : 0.98,
    ior: 2.2,
    clearcoat: 1.0,
    envMapIntensity: 2.2,
  });

  const goldenCoreMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.85,
    roughness: 0.1,
    metalness: 0.5,
  });

  // Dangerous barriers: dark metallic red and black structures
  const barrierDarkMat = new THREE.MeshStandardMaterial({
    color: 0x0d0f17,
    roughness: 0.55,
    metalness: 0.85,
    envMapIntensity: 0.95,
  });

  const barrierRedTrimMat = new THREE.MeshStandardMaterial({
    color: 0x991b1b,
    emissive: 0xef4444,
    emissiveIntensity: 0.65,
    roughness: 0.25,
    metalness: 0.82,
    envMapIntensity: 1.35,
  });

  const barrierHazardMat = new THREE.MeshStandardMaterial({
    map: hazardTex,
    color: 0xffffff,
    emissive: 0x991b1b,
    emissiveIntensity: 0.55,
    roughness: 0.35,
    metalness: 0.45,
  });

  // Laser obstacles: bright red and orange beams
  const laserBeamMat = new THREE.MeshStandardMaterial({
    color: 0xff4500,
    emissive: 0xef4444,
    emissiveIntensity: 2.1,
    roughness: 0.15,
    metalness: 0.1,
    transparent: true,
    opacity: 0.88,
  });

  const laserCoreMat = new THREE.MeshBasicMaterial({
    color: 0xfdba74,
  });

  // Boss tower materials
  const bossArmorMat = new THREE.MeshStandardMaterial({
    color: 0x1e293b,
    roughness: 0.28,
    metalness: 0.92,
    envMapIntensity: 1.45,
  });

  const bossGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x93c5fd,
    emissive: 0x1e3a8a,
    emissiveIntensity: 0.35,
    roughness: 0.06,
    metalness: 0.15,
    transparent: true,
    opacity: 0.68,
    clearcoat: 1.0,
    envMapIntensity: 1.8,
  });

  const weakPointActiveMat = new THREE.MeshStandardMaterial({
    color: 0xfef08a,
    emissive: 0xf97316,
    emissiveIntensity: 2.1,
    roughness: 0.1,
    metalness: 0.4,
  });

  const weakPointLockedMat = new THREE.MeshStandardMaterial({
    color: 0x475569,
    emissive: 0x334155,
    emissiveIntensity: 0.35,
    roughness: 0.45,
    metalness: 0.75,
  });

  const pedestalMat = new THREE.MeshStandardMaterial({
    color: 0x162033,
    roughness: 0.45,
    metalness: 0.82,
    envMapIntensity: 1.1,
  });

  const shardMat = new THREE.MeshPhysicalMaterial({
    color: 0xdbeafe,
    roughness: 0.06,
    metalness: 0.12,
    transparent: true,
    opacity: 0.75,
    clearcoat: 1.0,
    side: THREE.DoubleSide,
    envMapIntensity: 1.8,
  });

  const reinforcedShardMat = new THREE.MeshStandardMaterial({
    color: 0xc084fc,
    emissive: 0x9333ea,
    emissiveIntensity: 1.0,
    roughness: 0.15,
    metalness: 0.25,
    transparent: true,
    opacity: 0.88,
    side: THREE.DoubleSide,
  });

  const crystalShardMat = new THREE.MeshStandardMaterial({
    color: 0x7dd3fc,
    emissive: 0x0ea5e9,
    emissiveIntensity: 1.2,
    roughness: 0.1,
    metalness: 0.25,
    transparent: true,
    opacity: 0.9,
    side: THREE.DoubleSide,
  });

  const goldenShardMat = new THREE.MeshStandardMaterial({
    color: 0xfde047,
    emissive: 0xf59e0b,
    emissiveIntensity: 1.35,
    roughness: 0.1,
    metalness: 0.35,
    transparent: true,
    opacity: 0.92,
    side: THREE.DoubleSide,
  });

  const portalRingMat = new THREE.MeshStandardMaterial({
    color: 0xe2e8f0,
    emissive: 0x38bdf8,
    emissiveIntensity: 0.75,
    roughness: 0.14,
    metalness: 0.92,
    envMapIntensity: 1.65,
  });

  const portalFieldMat = new THREE.MeshBasicMaterial({
    color: 0x38bdf8,
    transparent: true,
    opacity: 0.3,
    side: THREE.DoubleSide,
    depthWrite: false,
  });

  const tunnelGlassMat = new THREE.MeshPhysicalMaterial({
    color: 0x7dd3fc,
    roughness: 0.08,
    metalness: 0.08,
    transparent: true,
    opacity: 0.22,
    clearcoat: 1.0,
    depthWrite: false,
    envMapIntensity: 1.5,
  });

  const allMaterials = [
    floorMat,
    wallMat,
    ribMat,
    silverFrameMat,
    glassMat,
    glassEdgeMat,
    reinforcedMat,
    reinforcedCrackedMat,
    reinforcedEdgeMat,
    glassLatchMat,
    glassLatchEdgeMat,
    metalBallMat,
    crystalMat,
    crystalCoreMat,
    goldenCrystalMat,
    goldenCoreMat,
    barrierDarkMat,
    barrierRedTrimMat,
    barrierHazardMat,
    laserBeamMat,
    laserCoreMat,
    bossArmorMat,
    bossGlassMat,
    weakPointActiveMat,
    weakPointLockedMat,
    pedestalMat,
    shardMat,
    reinforcedShardMat,
    crystalShardMat,
    goldenShardMat,
    portalRingMat,
    portalFieldMat,
    tunnelGlassMat,
  ];

  return {
    floorMat,
    wallMat,
    ribMat,
    silverFrameMat,
    glassMat,
    glassEdgeMat,
    reinforcedMat,
    reinforcedCrackedMat,
    reinforcedEdgeMat,
    glassLatchMat,
    glassLatchEdgeMat,
    metalBallMat,
    crystalMat,
    crystalCoreMat,
    goldenCrystalMat,
    goldenCoreMat,
    barrierDarkMat,
    barrierRedTrimMat,
    barrierHazardMat,
    laserBeamMat,
    laserCoreMat,
    bossArmorMat,
    bossGlassMat,
    weakPointActiveMat,
    weakPointLockedMat,
    pedestalMat,
    shardMat,
    reinforcedShardMat,
    crystalShardMat,
    goldenShardMat,
    portalRingMat,
    portalFieldMat,
    tunnelGlassMat,
    dispose: () => {
      floorTex.dispose();
      hazardTex.dispose();
      wallTex.dispose();
      allMaterials.forEach((m) => m.dispose());
    },
  };
}
