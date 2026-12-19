import * as THREE from 'three';
import { GameMaterialSet } from './materials';
import { EntityKind, StageEntityDef } from './stages';

export const TUNNEL_BAY_LENGTH = 16;
export const TUNNEL_WIDTH = 11.4;
export const TUNNEL_HEIGHT = 6.2;

export function createTunnelBay(mats: GameMaterialSet): {
  group: THREE.Group;
  stripMat: THREE.MeshStandardMaterial;
} {
  const group = new THREE.Group();

  const floorGeo = new THREE.PlaneGeometry(TUNNEL_WIDTH, TUNNEL_BAY_LENGTH);
  const floor = new THREE.Mesh(floorGeo, mats.floorMat);
  floor.rotation.x = -Math.PI / 2;
  floor.receiveShadow = true;
  group.add(floor);

  const wallGeo = new THREE.PlaneGeometry(TUNNEL_BAY_LENGTH, TUNNEL_HEIGHT);
  const leftWall = new THREE.Mesh(wallGeo, mats.wallMat);
  leftWall.position.set(-TUNNEL_WIDTH / 2, TUNNEL_HEIGHT / 2, 0);
  leftWall.rotation.y = Math.PI / 2;
  group.add(leftWall);

  const rightWall = new THREE.Mesh(wallGeo, mats.wallMat);
  rightWall.position.set(TUNNEL_WIDTH / 2, TUNNEL_HEIGHT / 2, 0);
  rightWall.rotation.y = -Math.PI / 2;
  group.add(rightWall);

  const ceil = new THREE.Mesh(floorGeo, mats.wallMat);
  ceil.rotation.x = Math.PI / 2;
  ceil.position.y = TUNNEL_HEIGHT;
  group.add(ceil);

  // Structural ribs
  const pillarGeo = new THREE.BoxGeometry(0.45, TUNNEL_HEIGHT, 0.55);
  const beamGeo = new THREE.BoxGeometry(TUNNEL_WIDTH, 0.42, 0.55);
  for (const zOff of [-TUNNEL_BAY_LENGTH * 0.25, TUNNEL_BAY_LENGTH * 0.25]) {
    const pL = new THREE.Mesh(pillarGeo, mats.ribMat);
    pL.position.set(-TUNNEL_WIDTH / 2 + 0.2, TUNNEL_HEIGHT / 2, zOff);
    group.add(pL);

    const pR = new THREE.Mesh(pillarGeo, mats.ribMat);
    pR.position.set(TUNNEL_WIDTH / 2 - 0.2, TUNNEL_HEIGHT / 2, zOff);
    group.add(pR);

    const beam = new THREE.Mesh(beamGeo, mats.ribMat);
    beam.position.set(0, TUNNEL_HEIGHT - 0.2, zOff);
    group.add(beam);
  }

  // Side transparent glass gallery fins
  const finGeo = new THREE.BoxGeometry(0.08, 2.8, 3.4);
  for (const fx of [-TUNNEL_WIDTH / 2 + 0.6, TUNNEL_WIDTH / 2 - 0.6]) {
    const fin = new THREE.Mesh(finGeo, mats.tunnelGlassMat);
    fin.position.set(fx, 2.2, 0);
    group.add(fin);
  }

  const stripMat = new THREE.MeshStandardMaterial({
    color: 0xe0f2fe,
    emissive: 0x38bdf8,
    emissiveIntensity: 1.45,
    roughness: 0.2,
    metalness: 0.1,
  });

  const stripGeo = new THREE.BoxGeometry(0.12, 0.08, TUNNEL_BAY_LENGTH - 0.4);
  for (const [sx, sy] of [
    [-TUNNEL_WIDTH / 2 + 0.42, 0.08],
    [TUNNEL_WIDTH / 2 - 0.42, 0.08],
    [-TUNNEL_WIDTH / 2 + 1.4, TUNNEL_HEIGHT - 0.42],
    [TUNNEL_WIDTH / 2 - 1.4, TUNNEL_HEIGHT - 0.42],
  ]) {
    const s = new THREE.Mesh(stripGeo, stripMat);
    s.position.set(sx, sy, 0);
    group.add(s);
  }

  return { group, stripMat };
}

export function buildEntityMesh(
  def: StageEntityDef,
  mats: GameMaterialSet,
): THREE.Group {
  const group = new THREE.Group();
  group.position.set(def.x, def.y, -def.distance);

  switch (def.kind as EntityKind) {
    case 'glass_panel': {
      const { width: w, height: h, depth: d } = def;
      const paneGeo = new THREE.BoxGeometry(w, h, d);
      const pane = new THREE.Mesh(paneGeo, mats.glassMat);
      pane.renderOrder = 2;
      group.add(pane);
      group.add(new THREE.LineSegments(new THREE.EdgesGeometry(paneGeo), mats.glassEdgeMat));

      const railT = 0.09;
      const topRail = new THREE.Mesh(new THREE.BoxGeometry(w + railT, railT, d + 0.04), mats.silverFrameMat);
      topRail.position.y = h / 2;
      group.add(topRail);

      const botRail = new THREE.Mesh(new THREE.BoxGeometry(w + railT, railT, d + 0.04), mats.silverFrameMat);
      botRail.position.y = -h / 2;
      group.add(botRail);

      const sideRailGeo = new THREE.BoxGeometry(railT, h, d + 0.04);
      const leftRail = new THREE.Mesh(sideRailGeo, mats.silverFrameMat);
      leftRail.position.x = -w / 2;
      group.add(leftRail);

      const rightRail = new THREE.Mesh(sideRailGeo, mats.silverFrameMat);
      rightRail.position.x = w / 2;
      group.add(rightRail);
      break;
    }

    case 'glass_cube': {
      const s = def.width;
      const cubeGeo = new THREE.BoxGeometry(s, s, s);
      const cube = new THREE.Mesh(cubeGeo, mats.glassMat);
      cube.renderOrder = 2;
      group.add(cube);
      group.add(new THREE.LineSegments(new THREE.EdgesGeometry(cubeGeo), mats.glassEdgeMat));

      const inner = new THREE.Mesh(new THREE.OctahedronGeometry(s * 0.28, 0), mats.silverFrameMat);
      group.add(inner);

      const capGeo = new THREE.BoxGeometry(s * 1.04, s * 0.1, s * 1.04);
      const topCap = new THREE.Mesh(capGeo, mats.silverFrameMat);
      topCap.position.y = s * 0.48;
      group.add(topCap);

      const botCap = new THREE.Mesh(capGeo, mats.pedestalMat);
      botCap.position.y = -s * 0.48;
      group.add(botCap);
      break;
    }

    case 'glass_pyramid': {
      const { width: w, height: h } = def;
      const pyrGeo = new THREE.ConeGeometry(w * 0.65, h, 4);
      const pyr = new THREE.Mesh(pyrGeo, mats.glassMat);
      pyr.rotation.y = Math.PI / 4;
      pyr.renderOrder = 2;
      group.add(pyr);

      const edges = new THREE.LineSegments(new THREE.EdgesGeometry(pyrGeo), mats.glassEdgeMat);
      edges.rotation.y = Math.PI / 4;
      group.add(edges);

      const plinth = new THREE.Mesh(new THREE.BoxGeometry(w * 1.05, 0.22, w * 1.05), mats.pedestalMat);
      plinth.position.y = -h / 2 - 0.11;
      group.add(plinth);
      break;
    }

    case 'glass_rotor': {
      const span = def.width;
      const bladeH = 0.56;
      const bladeD = 0.2;

      const hub = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.45, 16), mats.silverFrameMat);
      hub.rotation.x = Math.PI / 2;
      group.add(hub);

      const core = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.52, 12), mats.crystalCoreMat);
      core.rotation.x = Math.PI / 2;
      group.add(core);

      const bladeGeo = new THREE.BoxGeometry(span, bladeH, bladeD);
      const b1 = new THREE.Mesh(bladeGeo, mats.glassMat);
      b1.renderOrder = 2;
      group.add(b1);
      group.add(new THREE.LineSegments(new THREE.EdgesGeometry(bladeGeo), mats.glassEdgeMat));

      const b2 = new THREE.Mesh(bladeGeo, mats.glassMat);
      b2.rotation.z = Math.PI / 2;
      b2.renderOrder = 2;
      group.add(b2);
      const e2 = new THREE.LineSegments(new THREE.EdgesGeometry(bladeGeo), mats.glassEdgeMat);
      e2.rotation.z = Math.PI / 2;
      group.add(e2);
      break;
    }

    case 'reinforced_glass': {
      const { width: w, height: h, depth: d } = def;
      const blockGeo = new THREE.BoxGeometry(w, h, d);
      const block = new THREE.Mesh(blockGeo, mats.reinforcedMat);
      block.name = 'reinforcedMain';
      block.renderOrder = 2;
      group.add(block);

      group.add(new THREE.LineSegments(new THREE.EdgesGeometry(blockGeo), mats.reinforcedEdgeMat));

      // Diagonal armored corner braces
      const braceGeo = new THREE.BoxGeometry(w * 1.04, 0.14, d + 0.06);
      const braceTop = new THREE.Mesh(braceGeo, mats.bossArmorMat);
      braceTop.position.y = h / 2 - 0.07;
      group.add(braceTop);

      const braceBot = new THREE.Mesh(braceGeo, mats.bossArmorMat);
      braceBot.position.y = -h / 2 + 0.07;
      group.add(braceBot);

      // Inner core crystal fracture indicator (brightens on hit 1)
      const innerCrack = new THREE.Mesh(
        new THREE.OctahedronGeometry(Math.min(w, h) * 0.24, 0),
        mats.reinforcedCrackedMat,
      );
      innerCrack.name = 'crackIndicator';
      innerCrack.visible = false;
      group.add(innerCrack);
      break;
    }

    case 'crystal':
    case 'golden_crystal': {
      const isGold = def.kind === 'golden_crystal';
      const rad = def.width * 0.44;
      const hScale = def.height / 1.65;

      const base = new THREE.Mesh(
        new THREE.CylinderGeometry(rad * 1.1, rad * 1.35, 0.26, 8),
        mats.pedestalMat,
      );
      base.position.y = -0.78 * hScale;
      group.add(base);

      const spireGeo = new THREE.OctahedronGeometry(rad, 0);
      spireGeo.scale(1, 2.0 * hScale, 1);
      const spire = new THREE.Mesh(spireGeo, isGold ? mats.goldenCrystalMat : mats.crystalMat);
      spire.renderOrder = 2;
      group.add(spire);

      const coreGeo = new THREE.OctahedronGeometry(rad * 0.46, 0);
      coreGeo.scale(1, 1.75 * hScale, 1);
      const core = new THREE.Mesh(coreGeo, isGold ? mats.goldenCoreMat : mats.crystalCoreMat);
      core.name = 'spinCore';
      group.add(core);

      if (isGold) {
        const halo = new THREE.Mesh(
          new THREE.TorusGeometry(rad * 1.48, 0.045, 8, 28),
          mats.goldenCoreMat,
        );
        halo.name = 'orbitHalo';
        group.add(halo);
      }
      break;
    }

    case 'metal_barrier': {
      const { width: w, height: h, depth: d } = def;
      const slab = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats.barrierDarkMat);
      slab.castShadow = true;
      slab.receiveShadow = true;
      group.add(slab);

      const ribGeo = new THREE.BoxGeometry(0.16, h + 0.08, d + 0.12);
      const rL = new THREE.Mesh(ribGeo, mats.barrierRedTrimMat);
      rL.position.x = -w / 2 + 0.12;
      group.add(rL);

      const rR = new THREE.Mesh(ribGeo, mats.barrierRedTrimMat);
      rR.position.x = w / 2 - 0.12;
      group.add(rR);

      const hazGeo = new THREE.BoxGeometry(w - 0.1, 0.28, d + 0.08);
      const hTop = new THREE.Mesh(hazGeo, mats.barrierHazardMat);
      hTop.position.y = h / 2 - 0.18;
      group.add(hTop);

      const hBot = new THREE.Mesh(hazGeo, mats.barrierHazardMat);
      hBot.position.y = -h / 2 + 0.18;
      group.add(hBot);
      break;
    }

    case 'laser_barrier': {
      const { width: w, height: h } = def;
      // Top & bottom emitter housings
      const housingGeo = new THREE.BoxGeometry(w + 0.25, 0.26, 0.45);
      const topH = new THREE.Mesh(housingGeo, mats.barrierDarkMat);
      topH.position.y = h / 2;
      group.add(topH);

      const botH = new THREE.Mesh(housingGeo, mats.barrierDarkMat);
      botH.position.y = -h / 2;
      group.add(botH);

      // Horizontal red/orange laser beams
      const beamCount = 4;
      const beamGeo = new THREE.CylinderGeometry(0.065, 0.065, w, 10);
      beamGeo.rotateZ(Math.PI / 2);
      const coreGeo = new THREE.CylinderGeometry(0.025, 0.025, w, 8);
      coreGeo.rotateZ(Math.PI / 2);

      for (let i = 0; i < beamCount; i++) {
        const yOff = -h * 0.34 + (i / (beamCount - 1)) * (h * 0.68);
        const beam = new THREE.Mesh(beamGeo, mats.laserBeamMat);
        beam.position.y = yOff;
        group.add(beam);

        const core = new THREE.Mesh(coreGeo, mats.laserCoreMat);
        core.position.y = yOff;
        group.add(core);
      }

      // Red side emitter rails
      const sideGeo = new THREE.BoxGeometry(0.22, h, 0.4);
      const sL = new THREE.Mesh(sideGeo, mats.barrierRedTrimMat);
      sL.position.x = -w / 2 - 0.08;
      group.add(sL);

      const sR = new THREE.Mesh(sideGeo, mats.barrierRedTrimMat);
      sR.position.x = w / 2 + 0.08;
      group.add(sR);
      break;
    }

    case 'glass_latch': {
      const s = def.width;
      const boxGeo = new THREE.BoxGeometry(s, s, def.depth);
      const box = new THREE.Mesh(boxGeo, mats.glassLatchMat);
      box.renderOrder = 2;
      group.add(box);
      group.add(new THREE.LineSegments(new THREE.EdgesGeometry(boxGeo), mats.glassLatchEdgeMat));

      const ring = new THREE.Mesh(new THREE.TorusGeometry(s * 0.62, 0.055, 8, 24), mats.crystalCoreMat);
      ring.position.z = def.depth * 0.55;
      ring.name = 'orbitHalo';
      group.add(ring);
      break;
    }

    case 'boss_tower': {
      // Giant geometric mechanical glass tower
      const towerFrame = new THREE.Mesh(
        new THREE.BoxGeometry(def.width, def.height, def.depth),
        mats.bossArmorMat,
      );
      group.add(towerFrame);

      const glassShellGeo = new THREE.BoxGeometry(def.width * 0.86, def.height * 0.88, def.depth + 0.12);
      const glassShell = new THREE.Mesh(glassShellGeo, mats.bossGlassMat);
      glassShell.renderOrder = 2;
      group.add(glassShell);
      group.add(new THREE.LineSegments(new THREE.EdgesGeometry(glassShellGeo), mats.glassEdgeMat));

      // Mechanical side buttresses & crown spire
      const wingGeo = new THREE.BoxGeometry(0.65, def.height * 0.92, def.depth * 0.7);
      const wL = new THREE.Mesh(wingGeo, mats.silverFrameMat);
      wL.position.x = -def.width * 0.54;
      group.add(wL);

      const wR = new THREE.Mesh(wingGeo, mats.silverFrameMat);
      wR.position.x = def.width * 0.54;
      group.add(wR);

      const crown = new THREE.Mesh(new THREE.OctahedronGeometry(1.1, 0), mats.crystalCoreMat);
      crown.position.y = def.height * 0.58;
      crown.name = 'spinCore';
      group.add(crown);
      break;
    }

    case 'boss_shield': {
      const { width: w, height: h, depth: d } = def;
      const plate = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mats.barrierDarkMat);
      group.add(plate);
      const trim = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, 0.2, d + 0.08), mats.barrierRedTrimMat);
      trim.position.y = h / 2 - 0.1;
      group.add(trim);
      const trimB = new THREE.Mesh(new THREE.BoxGeometry(w + 0.1, 0.2, d + 0.08), mats.barrierRedTrimMat);
      trimB.position.y = -h / 2 + 0.1;
      group.add(trimB);
      break;
    }

    case 'boss_weakpoint': {
      const isInitialActive = def.bossOrder === 1;
      const coreMat = isInitialActive ? mats.weakPointActiveMat : mats.weakPointLockedMat;
      const core = new THREE.Mesh(new THREE.OctahedronGeometry(0.45, 0), coreMat);
      core.name = 'wpCore';
      group.add(core);

      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.62, 0.06, 8, 24),
        isInitialActive ? mats.goldenCoreMat : mats.bossArmorMat,
      );
      ring.name = 'orbitHalo';
      group.add(ring);
      break;
    }

    case 'level_portal':
    case 'final_portal': {
      const isFinal = def.kind === 'final_portal';
      const radius = isFinal ? 3.2 : 2.85;
      const outer = new THREE.Mesh(new THREE.TorusGeometry(radius, 0.22, 12, 48), mats.portalRingMat);
      group.add(outer);

      const inner = new THREE.Mesh(
        new THREE.TorusGeometry(radius * 0.84, 0.09, 10, 40),
        isFinal ? mats.goldenCoreMat : mats.crystalCoreMat,
      );
      inner.name = 'orbitHalo';
      group.add(inner);

      const field = new THREE.Mesh(new THREE.CircleGeometry(radius * 0.82, 40), mats.portalFieldMat);
      field.renderOrder = 3;
      group.add(field);
      break;
    }
  }

  return group;
}
