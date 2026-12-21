import * as THREE from 'three';
import { SeededRng } from '../core/rng';
import { GameMode, ObstacleCollider, SPRINT_DISTANCE_M } from '../core/types';
import {
  createAlpinePeaksMaterial,
  createAlpinePropMaterial,
  createAlpineRockMaterial,
  createContactAoMaterial,
  createSpruceMaterial,
} from '../shaders/foliage';
import { AtmosphereUniforms } from './atmosphere';
import { AlpineTrack } from './track';

const ENV_CHUNK_LEN = 48; // meters per instanced environment chunk
const CHUNKS_BEHIND = 1;
const CHUNKS_AHEAD = 6; // ~290m visible instanced forest & props

const MAX_SPRUCES = 820;
const MAX_ROCKS = 140;
const MAX_AO = 1020;
const MAX_POLES = 180;
const MAX_PYLONS = 16;
const MAX_KICKERS = 6;

/**
 * Procedurally built northern spruce geometry:
 * Tapered bark trunk + 5 asymmetric drooping tiers of jagged conifer boughs
 * (never 1-2 primitive cones!) with per-vertex aPartMask for snow-cap & bark shading.
 */
function buildSpruceGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const partMasks: number[] = [];
  const indices: number[] = [];

  const pushVert = (x: number, y: number, z: number, mask: number): number => {
    const idx = positions.length / 3;
    positions.push(x, y, z);
    partMasks.push(mask);
    return idx;
  };

  // 1. Tapered dark bark trunk (extends down to -0.9m so slopes never expose floating roots)
  const trunkSegs = 6;
  const trunkBaseR = 0.27;
  const trunkTopR = 0.05;
  const trunkBaseY = -0.9;
  const trunkTopY = 8.4;

  const trunkBaseStart = positions.length / 3;
  for (let i = 0; i < trunkSegs; i++) {
    const a = (i / trunkSegs) * Math.PI * 2;
    pushVert(Math.cos(a) * trunkBaseR, trunkBaseY, Math.sin(a) * trunkBaseR, 0);
  }
  const trunkTopStart = positions.length / 3;
  for (let i = 0; i < trunkSegs; i++) {
    const a = (i / trunkSegs) * Math.PI * 2;
    pushVert(Math.cos(a) * trunkTopR, trunkTopY, Math.sin(a) * trunkTopR, 0);
  }
  for (let i = 0; i < trunkSegs; i++) {
    const n = (i + 1) % trunkSegs;
    const b0 = trunkBaseStart + i;
    const b1 = trunkBaseStart + n;
    const t0 = trunkTopStart + i;
    const t1 = trunkTopStart + n;
    indices.push(b0, b1, t1, b0, t1, t0);
  }

  // 2. Five asymmetric drooping conifer bough tiers + spire crown
  const tiers = [
    { baseY: 1.5, crownY: 4.3, radius: 2.35, droop: 0.72, lobes: 9, twist: 0.1 },
    { baseY: 3.1, crownY: 5.9, radius: 1.98, droop: 0.62, lobes: 8, twist: 0.65 },
    { baseY: 4.8, crownY: 7.4, radius: 1.56, droop: 0.50, lobes: 8, twist: 1.28 },
    { baseY: 6.4, crownY: 8.8, radius: 1.12, droop: 0.38, lobes: 7, twist: 2.05 },
    { baseY: 7.9, crownY: 10.6, radius: 0.66, droop: 0.24, lobes: 6, twist: 2.8 },
  ];

  const rng = new SeededRng(91337);

  for (let t = 0; t < tiers.length; t++) {
    const tier = tiers[t];
    const ringCount = tier.lobes * 2; // Alternating outer branch tips and deep inner notches
    const crownIdx = pushVert(
      (rng.next() - 0.5) * 0.08,
      tier.crownY,
      (rng.next() - 0.5) * 0.08,
      1
    );
    const midY = tier.baseY + (tier.crownY - tier.baseY) * 0.42;

    const midRingStart = positions.length / 3;
    const outerRingStart = midRingStart + ringCount;

    // Mid-shoulder ring gives convex snow-laden pillowed branch curvature
    for (let i = 0; i < ringCount; i++) {
      const a = tier.twist + (i / ringCount) * Math.PI * 2;
      const isTip = i % 2 === 0;
      const rMid = tier.radius * (isTip ? 0.58 : 0.34) * rng.range(0.88, 1.12);
      const yMid = midY + (isTip ? 0.12 : -0.08) + rng.range(-0.08, 0.08);
      pushVert(Math.cos(a) * rMid, yMid, Math.sin(a) * rMid, 1);
    }

    // Outer drooping bough tips (sweeping downward under snow weight, jagged silhouette)
    for (let i = 0; i < ringCount; i++) {
      const a = tier.twist + (i / ringCount) * Math.PI * 2 + rng.range(-0.06, 0.06);
      const isTip = i % 2 === 0;
      const rOut = tier.radius * (isTip ? rng.range(0.88, 1.18) : rng.range(0.48, 0.64));
      const yOut =
        tier.baseY - (isTip ? tier.droop * rng.range(0.8, 1.25) : tier.droop * 0.25);
      pushVert(Math.cos(a) * rOut, yOut, Math.sin(a) * rOut, 1);
    }

    // Underside shadow anchor so looking upward doesn't see hollow cones
    const underIdx = pushVert(0, tier.baseY - tier.droop * 0.15, 0, 1);

    for (let i = 0; i < ringCount; i++) {
      const n = (i + 1) % ringCount;
      const m0 = midRingStart + i;
      const m1 = midRingStart + n;
      const o0 = outerRingStart + i;
      const o1 = outerRingStart + n;

      // Upper crown to mid-shoulder (CCW outward)
      indices.push(crownIdx, m1, m0);
      // Mid-shoulder to drooping branch tips
      indices.push(m0, m1, o1, m0, o1, o0);
      // Underside cap
      indices.push(underIdx, o0, o1);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('aPartMask', new THREE.Float32BufferAttribute(partMasks, 1));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Faceted craggy alpine granite rock outcrop geometry.
 */
function buildAlpineRockGeometry(): THREE.BufferGeometry {
  const base = new THREE.IcosahedronGeometry(1.0, 1);
  const pos = base.attributes.position;
  const rng = new SeededRng(4419);

  // Build vertex perturbation map keyed by quantized position so shared seams stay welded before unindexing
  const offsets = new Map<string, [number, number, number]>();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const key = `${Math.round(x * 100)},${Math.round(y * 100)},${Math.round(z * 100)}`;
    let off = offsets.get(key);
    if (!off) {
      const scale = rng.range(0.76, 1.24);
      const flatTop = y > 0.35 ? 0.78 : 1.0; // Flatter snow-catching ledges on top
      const broadBase = y < -0.1 ? 1.25 : 1.0;
      off = [x * scale * broadBase, y * scale * flatTop * 0.78 + 0.32, z * scale * broadBase];
      offsets.set(key, off);
    }
    pos.setXYZ(i, off[0], off[1], off[2]);
  }

  const faceted = base.toNonIndexed();
  faceted.computeVertexNormals();
  base.dispose();
  return faceted;
}

/**
 * Wooden alpine ski-jump kicker ramp with bright red/white safety markings on the deck.
 * Unit normalized: width=1 (-0.5..0.5), length=1 (+0.5 entry to -0.5 lip), height=1 (0..1).
 */
function buildKickerGeometry(): THREE.BufferGeometry {
  const segsZ = 10;
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  const pushV = (x: number, y: number, z: number, r: number, g: number, b: number): number => {
    const idx = positions.length / 3;
    positions.push(x, y, z);
    colors.push(r, g, b);
    return idx;
  };

  // Top deck + timber side walls
  const rowStarts: number[] = [];
  for (let i = 0; i <= segsZ; i++) {
    const u = i / segsZ; // 0 = uphill entry (+0.5), 1 = downhill lip (-0.5)
    const z = 0.5 - u;
    const yTop = u * u * (1.35 - 0.35 * u);
    const yBot = -0.45; // Sunk into slope to avoid floating edges

    // Color: weathered warm alpine pine planks with crisp red safety bars near takeoff lip
    const isLipRed = u > 0.76;
    const isStripe = i % 2 === 0 && u > 0.55 && u <= 0.76;
    const deckR = isLipRed ? 0.92 : isStripe ? 0.95 : 0.42;
    const deckG = isLipRed ? 0.16 : isStripe ? 0.95 : 0.29;
    const deckB = isLipRed ? 0.10 : isStripe ? 0.95 : 0.19;

    const sideR = 0.28;
    const sideG = 0.19;
    const sideB = 0.12;

    rowStarts.push(positions.length / 3);
    // 0: left bottom, 1: left top, 2: right top, 3: right bottom
    pushV(-0.52, yBot, z, sideR, sideG, sideB);
    pushV(-0.5, yTop, z, deckR, deckG, deckB);
    pushV(0.5, yTop, z, deckR, deckG, deckB);
    pushV(0.52, yBot, z, sideR, sideG, sideB);
  }

  for (let i = 0; i < segsZ; i++) {
    const a = rowStarts[i];
    const b = rowStarts[i + 1];
    // Left wall
    indices.push(a + 0, a + 1, b + 1, a + 0, b + 1, b + 0);
    // Top deck (faces +Y)
    indices.push(a + 1, a + 2, b + 2, a + 1, b + 2, b + 1);
    // Right wall
    indices.push(a + 2, a + 3, b + 3, a + 2, b + 3, b + 2);
  }

  // Front vertical drop face at takeoff lip (red/timber backing)
  const last = rowStarts[segsZ];
  indices.push(last + 0, last + 3, last + 2, last + 0, last + 2, last + 1);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Steel alpine ski-lift T-pylon silhouette (tall steel tower + crossarm + sheave housings).
 */
function buildLiftPylonGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];

  const tower = new THREE.CylinderGeometry(0.32, 0.56, 17.0, 8);
  tower.translate(0, 7.5, 0);
  parts.push(tower);

  const crossArm = new THREE.BoxGeometry(7.2, 0.45, 0.55);
  crossArm.translate(0, 15.6, 0);
  parts.push(crossArm);

  const leftSheave = new THREE.BoxGeometry(0.55, 0.5, 2.2);
  leftSheave.translate(-3.4, 15.2, 0);
  parts.push(leftSheave);

  const rightSheave = new THREE.BoxGeometry(0.55, 0.5, 2.2);
  rightSheave.translate(3.4, 15.2, 0);
  parts.push(rightSheave);

  return mergeSimpleGeometries(parts);
}

/**
 * Piste boundary marker pole (вешка) with contrasting international orange shaft.
 */
function buildMarkerPoleGeometry(): THREE.BufferGeometry {
  const pole = new THREE.CylinderGeometry(0.042, 0.048, 2.6, 6);
  pole.translate(0, 1.15, 0);
  return pole;
}

/**
 * Simple zero-dependency BufferGeometry merger for static procedural props.
 */
function mergeSimpleGeometries(geos: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];

  for (const g of geos) {
    const nonIdx = g.index ? g.toNonIndexed() : g;
    const p = nonIdx.attributes.position;
    const n = nonIdx.attributes.normal;
    const u = nonIdx.attributes.uv;
    for (let i = 0; i < p.count; i++) {
      positions.push(p.getX(i), p.getY(i), p.getZ(i));
      normals.push(n ? n.getX(i) : 0, n ? n.getY(i) : 1, n ? n.getZ(i) : 0);
      uvs.push(u ? u.getX(i) : 0, u ? u.getY(i) : 0);
    }
    if (nonIdx !== g) nonIdx.dispose();
    g.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  merged.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  return merged;
}

/**
 * Distant 360-degree jagged alpine mountain range horizon silhouette.
 */
function buildDistantPeaksGeometry(): THREE.BufferGeometry {
  const ringSegs = 128;
  const rows = 5;
  const positions: number[] = [];
  const indices: number[] = [];

  const innerR = 640;
  const outerR = 1120;

  for (let r = 0; r < rows; r++) {
    const rt = r / (rows - 1);
    const radius = innerR + rt * (outerR - innerR);
    for (let i = 0; i <= ringSegs; i++) {
      const a = (i / ringSegs) * Math.PI * 2;
      const cosA = Math.cos(a);
      const sinA = Math.sin(a);

      // Multi-harmonic jagged alpine peaks silhouette
      const ridge1 = Math.abs(Math.sin(a * 5.0 + 0.4)) * 210;
      const ridge2 = Math.abs(Math.sin(a * 11.0 - 1.2)) * 105;
      const ridge3 = Math.sin(a * 23.0 + 2.1) * 44;
      const peakHeight = 45 + ridge1 + ridge2 + ridge3;

      // Cross-section profile: skirts low in front, rises steeply to sharp alpine crest, drops behind
      let y = -180;
      if (r === 1) y = peakHeight * 0.45 - 60;
      else if (r === 2) y = peakHeight;
      else if (r === 3) y = peakHeight * 0.65 - 30;
      else if (r === 4) y = -220;

      // Slight radial jaggedness for realistic faceted alpine ridges
      const rJitter = radius + Math.sin(a * 17.0 + r * 2.1) * 35;
      positions.push(cosA * rJitter, y, sinA * rJitter);
    }
  }

  const stride = ringSegs + 1;
  for (let r = 0; r < rows - 1; r++) {
    for (let i = 0; i < ringSegs; i++) {
      const a = r * stride + i;
      const b = a + 1;
      const c = (r + 1) * stride + i;
      const d = c + 1;
      indices.push(a, c, b, b, c, d);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setIndex(indices);
  const faceted = geo.toNonIndexed();
  faceted.computeVertexNormals();
  geo.dispose();
  return faceted;
}

/**
 * Manages all instanced world props (spruces, faceted rocks, contact AO decals,
 * wooden jump kickers, piste poles, ski-lift pylons & cable, distant peaks, and finish arch).
 */
export class AlpineEnvironment {
  public readonly group = new THREE.Group();
  public readonly activeObstacles: ObstacleCollider[] = [];

  private readonly spruceMesh: THREE.InstancedMesh;
  private readonly rockMesh: THREE.InstancedMesh;
  private readonly aoMesh: THREE.InstancedMesh;
  private readonly poleMesh: THREE.InstancedMesh;
  private readonly pylonMesh: THREE.InstancedMesh;
  private readonly kickerMesh: THREE.InstancedMesh;
  private readonly peaksMesh: THREE.Mesh;
  private readonly liftCableLine: THREE.Line;
  private readonly liftCableAttr: THREE.BufferAttribute;
  private readonly finishArchGroup: THREE.Group;

  private lastCenterChunk = Number.NaN;
  private currentMode: GameMode = 'sprint';

  // Reusable scratch objects (zero allocations in update)
  private readonly dummy = new THREE.Object3D();
  private readonly tmpNormal = new THREE.Vector3();
  private readonly tmpUp = new THREE.Vector3(0, 1, 0);
  private readonly tmpQuat = new THREE.Quaternion();
  private readonly tmpColor = new THREE.Color();

  constructor(atmo: AtmosphereUniforms) {
    // 1. Instanced Northern Spruces
    const spruceGeo = buildSpruceGeometry();
    const spruceMat = createSpruceMaterial(atmo);
    this.spruceMesh = new THREE.InstancedMesh(spruceGeo, spruceMat, MAX_SPRUCES);
    this.spruceMesh.frustumCulled = false;
    // Initialize instanceColor buffer up front so USE_INSTANCING_COLOR is active
    this.spruceMesh.setColorAt(0, this.tmpColor.setHex(0xffffff));

    // 2. Instanced Faceted Alpine Rocks
    const rockGeo = buildAlpineRockGeometry();
    const rockMat = createAlpineRockMaterial(atmo);
    this.rockMesh = new THREE.InstancedMesh(rockGeo, rockMat, MAX_ROCKS);
    this.rockMesh.frustumCulled = false;
    this.rockMesh.setColorAt(0, this.tmpColor.setHex(0xffffff));

    // 3. Instanced Contact Shadow / Ground AO Discs
    const aoGeo = new THREE.PlaneGeometry(1, 1);
    aoGeo.rotateX(-Math.PI * 0.5);
    const aoMat = createContactAoMaterial(atmo);
    this.aoMesh = new THREE.InstancedMesh(aoGeo, aoMat, MAX_AO);
    this.aoMesh.frustumCulled = false;

    // 4. International-Orange Piste Marker Poles (вешки)
    const poleGeo = buildMarkerPoleGeometry();
    const poleMat = createAlpinePropMaterial(atmo, {
      baseColor: new THREE.Color(0xff4a14),
      snowTop: 0.15,
      emissive: 0.08,
    });
    this.poleMesh = new THREE.InstancedMesh(poleGeo, poleMat, MAX_POLES);
    this.poleMesh.frustumCulled = false;

    // 5. Steel Ski-Lift T-Pylons
    const pylonGeo = buildLiftPylonGeometry();
    const pylonMat = createAlpinePropMaterial(atmo, {
      baseColor: new THREE.Color(0x28323e),
      snowTop: 0.35,
    });
    this.pylonMesh = new THREE.InstancedMesh(pylonGeo, pylonMat, MAX_PYLONS);
    this.pylonMesh.frustumCulled = false;

    // 6. Overhead Steel Ski-Lift Cable connecting pylons
    const cableGeo = new THREE.BufferGeometry();
    const cablePositions = new Float32Array(MAX_PYLONS * 3);
    this.liftCableAttr = new THREE.BufferAttribute(cablePositions, 3);
    cableGeo.setAttribute('position', this.liftCableAttr);
    const cableMat = new THREE.LineBasicMaterial({ color: 0x1e2836, transparent: true, opacity: 0.72 });
    this.liftCableLine = new THREE.Line(cableGeo, cableMat);
    this.liftCableLine.frustumCulled = false;

    // 7. Wooden Ski Jump Kickers
    const kickerGeo = buildKickerGeometry();
    const kickerMat = createAlpinePropMaterial(atmo, {
      baseColor: new THREE.Color(0xffffff),
      snowTop: 0.12,
      vertexColors: true,
    });
    this.kickerMesh = new THREE.InstancedMesh(kickerGeo, kickerMat, MAX_KICKERS);
    this.kickerMesh.frustumCulled = false;

    // 8. Distant Alpine Mountain Peaks Ring
    const peaksGeo = buildDistantPeaksGeometry();
    const peaksMat = createAlpinePeaksMaterial(atmo);
    this.peaksMesh = new THREE.Mesh(peaksGeo, peaksMat);
    this.peaksMesh.frustumCulled = false;

    // 9. Sprint 2500m Finish Gantry Arch
    this.finishArchGroup = this.buildFinishArch(atmo);

    this.group.add(
      this.peaksMesh,
      this.aoMesh,
      this.spruceMesh,
      this.rockMesh,
      this.poleMesh,
      this.pylonMesh,
      this.liftCableLine,
      this.kickerMesh,
      this.finishArchGroup
    );
  }

  private buildFinishArch(atmo: AtmosphereUniforms): THREE.Group {
    const g = new THREE.Group();
    const towerMat = createAlpinePropMaterial(atmo, {
      baseColor: new THREE.Color(0x161d28),
      snowTop: 0.25,
    });
    const bannerMat = createAlpinePropMaterial(atmo, {
      baseColor: new THREE.Color(0xff4a14),
      snowTop: 0.1,
      emissive: 0.32,
    });
    const beaconMat = createAlpinePropMaterial(atmo, {
      baseColor: new THREE.Color(0xffb454),
      snowTop: 0.0,
      emissive: 2.2, // HDR glow caught by selective bloom!
    });

    const leftTower = new THREE.Mesh(new THREE.BoxGeometry(0.95, 11.0, 0.95), towerMat);
    leftTower.position.set(-14.0, 4.8, 0);
    const rightTower = new THREE.Mesh(new THREE.BoxGeometry(0.95, 11.0, 0.95), towerMat);
    rightTower.position.set(14.0, 4.8, 0);
    const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(29.2, 1.9, 0.8), bannerMat);
    crossBeam.position.set(0, 9.6, 0);

    const leftBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.38, 10, 8), beaconMat);
    leftBeacon.position.set(-14.0, 10.6, 0);
    const rightBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.38, 10, 8), beaconMat);
    rightBeacon.position.set(14.0, 10.6, 0);

    g.add(leftTower, rightTower, crossBeam, leftBeacon, rightBeacon);
    return g;
  }

  public reset(track: AlpineTrack, mode: GameMode, skierZ: number): void {
    this.currentMode = mode;
    this.lastCenterChunk = Number.NaN;

    // Position Finish Gantry at 2500m in Sprint mode
    this.finishArchGroup.visible = mode === 'sprint';
    if (mode === 'sprint') {
      const fz = -SPRINT_DISTANCE_M;
      const fx = track.getCenterX(fz);
      const fy = track.getBaseHeight(fx, fz);
      const slope = track.getCenterSlope(fz);
      this.finishArchGroup.position.set(fx, fy, fz);
      this.finishArchGroup.rotation.set(0, Math.atan2(-slope, 1), 0);
    }

    this.update(track, 0, 0, skierZ);
  }

  public update(track: AlpineTrack, camX: number, camY: number, camZ: number): void {
    // Keep massive distant alpine peaks anchored around the viewer's horizon
    this.peaksMesh.position.set(camX, camY - 22.0, camZ);

    const centerChunk = Math.floor(-camZ / ENV_CHUNK_LEN);
    if (centerChunk === this.lastCenterChunk) return;
    this.lastCenterChunk = centerChunk;

    this.rebuildWindow(track, centerChunk);
  }

  private rebuildWindow(track: AlpineTrack, centerChunk: number): void {
    let spruceCount = 0;
    let rockCount = 0;
    let aoCount = 0;
    let poleCount = 0;
    let pylonCount = 0;
    let kickerCount = 0;

    // Preserve nearMissed flags for obstacles still in range
    const prevNearMissed = new Set<number>();
    for (let i = 0; i < this.activeObstacles.length; i++) {
      if (this.activeObstacles[i].nearMissed) {
        prevNearMissed.add(this.activeObstacles[i].id);
      }
    }
    this.activeObstacles.length = 0;

    const startChunk = Math.max(-1, centerChunk - CHUNKS_BEHIND);
    const endChunk = centerChunk + CHUNKS_AHEAD;

    // 1. Place Wooden Ski Kickers (using track's 110m kicker chunk system)
    const minKickerChunk = Math.max(1, Math.floor((startChunk * ENV_CHUNK_LEN) / 110) - 1);
    const maxKickerChunk = Math.ceil(((endChunk + 1) * ENV_CHUNK_LEN) / 110) + 1;
    for (let kc = minKickerChunk; kc <= maxKickerChunk && kickerCount < MAX_KICKERS; kc++) {
      const k = track.getKickerForChunk(kc);
      if (!k) continue;
      if (k.z > -startChunk * ENV_CHUNK_LEN + 30 || k.z < -(endChunk + 1) * ENV_CHUNK_LEN - 30) {
        continue;
      }

      const ky = track.getBaseHeight(k.x, k.z);
      track.getBaseNormal(k.x, k.z, this.tmpNormal);
      this.tmpQuat.setFromUnitVectors(this.tmpUp, this.tmpNormal);

      this.dummy.position.set(k.x, ky - 0.05, k.z);
      this.dummy.quaternion.copy(this.tmpQuat);
      this.dummy.scale.set(k.width, k.height, k.length);
      this.dummy.updateMatrix();
      this.kickerMesh.setMatrixAt(kickerCount++, this.dummy.matrix);
    }

    // 2. Populate forest, rocks, piste poles, lift pylons, and contact AO per 48m chunk
    const cableArr = this.liftCableAttr.array as Float32Array;
    let cablePts = 0;

    for (let c = startChunk; c <= endChunk; c++) {
      const zStart = -c * ENV_CHUNK_LEN;
      const chunkSeed = (track.seed ^ Math.imul(c + 97, 1597334677)) >>> 0;
      const rng = new SeededRng(chunkSeed);

      // Piste orange boundary marker poles every ~16m on both flanks
      for (let m = 0; m < 3 && poleCount + 1 < MAX_POLES; m++) {
        const pz = zStart - m * (ENV_CHUNK_LEN / 3) - 6;
        if (pz > 10) continue;
        const cx = track.getCenterX(pz);
        const hw = track.getGroomHalfWidth(pz);
        for (const side of [-1, 1]) {
          const px = cx + side * (hw + 0.55);
          const py = track.getBaseHeight(px, pz);
          this.dummy.position.set(px, py, pz);
          this.dummy.rotation.set(0, 0, -side * 0.08);
          this.dummy.scale.set(1, 1, 1);
          this.dummy.updateMatrix();
          this.poleMesh.setMatrixAt(poleCount++, this.dummy.matrix);
        }
      }

      // Dramatic ski-lift pylon every 2 chunks (~96m) on the left ridge
      if (c >= 0 && c % 2 === 0 && pylonCount < MAX_PYLONS) {
        const lz = zStart - ENV_CHUNK_LEN * 0.5;
        const cx = track.getCenterX(lz);
        const hw = track.getGroomHalfWidth(lz);
        const lx = cx - (hw + 12.5);
        const ly = track.getBaseHeight(lx, lz);
        const slope = track.getCenterSlope(lz);

        this.dummy.position.set(lx, ly - 0.3, lz);
        this.dummy.rotation.set(0, Math.atan2(-slope, 1), 0);
        this.dummy.scale.set(1, 1, 1);
        this.dummy.updateMatrix();
        this.pylonMesh.setMatrixAt(pylonCount++, this.dummy.matrix);

        // Add contact AO under lift pylon
        if (aoCount < MAX_AO) {
          this.placeContactAo(track, lx, ly, lz, 4.4, aoCount++);
        }

        // Cable vertex at right sheave height (hovering dramatically above the forest flank)
        const cablePtr = cablePts * 3;
        cableArr[cablePtr] = lx + 3.2;
        cableArr[cablePtr + 1] = ly + 15.1;
        cableArr[cablePtr + 2] = lz;
        cablePts++;

        this.activeObstacles.push({
          id: c * 10000 + 999,
          kind: 'pylon',
          x: lx,
          y: ly,
          z: lz,
          radius: 0.72,
          height: 15.0,
          nearMissed: prevNearMissed.has(c * 10000 + 999),
        });
      }

      // Dense Boreal Spruce Forest lining both valley flanks + thrilling trackside glade trees
      const treesPerChunk = 88;
      for (let i = 0; i < treesPerChunk && spruceCount < MAX_SPRUCES; i++) {
        const tz = zStart - rng.range(0, ENV_CHUNK_LEN);
        if (tz > 14) continue;
        // Keep finish arch corridor clear in Sprint mode
        if (this.currentMode === 'sprint' && Math.abs(tz + SPRINT_DISTANCE_M) < 28) continue;

        const cx = track.getCenterX(tz);
        const hw = track.getGroomHalfWidth(tz);

        let lateral: number;
        let isHazardTree = false;

        if (i < 6 && c >= 1) {
          // Exciting slalom/glade spruce trees right near the groomed/powder transition
          // (leaving generous navigable room & creating awesome Near-Miss thrills!)
          const side = rng.next() < 0.5 ? -1 : 1;
          lateral = side * rng.range(hw * 0.72, hw + 5.0);
          isHazardTree = true;
        } else if (i < 24) {
          // Dense primary forest edge framing the ski run (just off piste)
          const side = rng.next() < 0.5 ? -1 : 1;
          lateral = side * rng.range(hw + 2.2, hw + 17.5);
          isHazardTree = true;
        } else {
          // Deep alpine forest climbing both valley walls
          const side = rng.next() < 0.5 ? -1 : 1;
          lateral = side * rng.range(hw + 16.0, hw + 78.0);
        }

        const tx = cx + lateral;

        // Avoid blocking jump kickers!
        if (track.getKickerElevation(tx, tz) > 0.05) continue;

        const ty = track.getBaseHeight(tx, tz);
        const scale = rng.range(0.76, 1.52);
        const scaleXZ = scale * rng.range(0.86, 1.16);
        const tiltX = rng.range(-0.06, 0.06);
        const tiltZ = rng.range(-0.06, 0.06);
        const rotY = rng.range(0, Math.PI * 2);

        this.dummy.position.set(tx, ty - 0.15, tz);
        this.dummy.rotation.set(tiltX, rotY, tiltZ);
        this.dummy.scale.set(scaleXZ, scale, scaleXZ);
        this.dummy.updateMatrix();
        this.spruceMesh.setMatrixAt(spruceCount, this.dummy.matrix);

        // Subtle organic evergreen color variation per spruce
        const shade = rng.range(0.74, 1.24);
        const blueShift = rng.range(0.92, 1.15);
        this.tmpColor.setRGB(shade * 0.92, shade * 1.04, shade * blueShift);
        this.spruceMesh.setColorAt(spruceCount, this.tmpColor);
        spruceCount++;

        // Ground Contact Shadow (AO) directly on snow under tree
        if (aoCount < MAX_AO && Math.abs(lateral) < hw + 38) {
          this.placeContactAo(track, tx, ty, tz, 4.9 * scaleXZ, aoCount++);
        }

        // Register colliders for reachable trees
        if (isHazardTree && Math.abs(lateral) < hw + 26) {
          const obsId = c * 10000 + i;
          this.activeObstacles.push({
            id: obsId,
            kind: 'tree',
            x: tx,
            y: ty,
            z: tz,
            radius: 0.48 * scaleXZ, // Solid trunk + dense inner bough core
            height: 9.5 * scale,
            nearMissed: prevNearMissed.has(obsId),
          });
        }
      }

      // Faceted Alpine Granite Rock Outcrops along shoulders & occasional piste hazards
      const rocksPerChunk = 12;
      for (let i = 0; i < rocksPerChunk && rockCount < MAX_ROCKS; i++) {
        const rz = zStart - rng.range(0, ENV_CHUNK_LEN);
        if (rz > 8) continue;
        if (this.currentMode === 'sprint' && Math.abs(rz + SPRINT_DISTANCE_M) < 28) continue;

        const cx = track.getCenterX(rz);
        const hw = track.getGroomHalfWidth(rz);
        const side = rng.next() < 0.5 ? -1 : 1;
        const onShoulder = i < 3 && c >= 1;
        const lateral = onShoulder
          ? side * rng.range(hw * 0.68, hw + 4.5)
          : side * rng.range(hw + 5.0, hw + 42.0);
        const rx = cx + lateral;

        if (track.getKickerElevation(rx, rz) > 0.05) continue;

        const ry = track.getBaseHeight(rx, rz);
        const sX = rng.range(0.95, 2.35);
        const sY = rng.range(0.75, 1.85);
        const sZ = rng.range(0.95, 2.25);

        this.dummy.position.set(rx, ry - 0.12, rz);
        this.dummy.rotation.set(rng.range(-0.18, 0.18), rng.range(0, Math.PI * 2), rng.range(-0.18, 0.18));
        this.dummy.scale.set(sX, sY, sZ);
        this.dummy.updateMatrix();
        this.rockMesh.setMatrixAt(rockCount, this.dummy.matrix);

        const grey = rng.range(0.78, 1.22);
        this.tmpColor.setRGB(grey * 0.96, grey, grey * 1.06);
        this.rockMesh.setColorAt(rockCount, this.tmpColor);
        rockCount++;

        if (aoCount < MAX_AO) {
          this.placeContactAo(track, rx, ry, rz, Math.max(sX, sZ) * 2.4, aoCount++);
        }

        if (Math.abs(lateral) < hw + 22) {
          const obsId = c * 10000 + 5000 + i;
          this.activeObstacles.push({
            id: obsId,
            kind: 'rock',
            x: rx,
            y: ry,
            z: rz,
            radius: Math.max(sX, sZ) * 0.72,
            height: sY * 1.15,
            nearMissed: prevNearMissed.has(obsId),
          });
        }
      }
    }

    // Finalize instanced draw counts & GPU buffer uploads
    this.spruceMesh.count = spruceCount;
    this.spruceMesh.instanceMatrix.needsUpdate = true;
    if (this.spruceMesh.instanceColor) this.spruceMesh.instanceColor.needsUpdate = true;

    this.rockMesh.count = rockCount;
    this.rockMesh.instanceMatrix.needsUpdate = true;
    if (this.rockMesh.instanceColor) this.rockMesh.instanceColor.needsUpdate = true;

    this.aoMesh.count = aoCount;
    this.aoMesh.instanceMatrix.needsUpdate = true;

    this.poleMesh.count = poleCount;
    this.poleMesh.instanceMatrix.needsUpdate = true;

    this.pylonMesh.count = pylonCount;
    this.pylonMesh.instanceMatrix.needsUpdate = true;

    this.kickerMesh.count = kickerCount;
    this.kickerMesh.instanceMatrix.needsUpdate = true;

    this.liftCableLine.geometry.setDrawRange(0, cablePts);
    this.liftCableAttr.needsUpdate = true;
  }

  private placeContactAo(
    track: AlpineTrack,
    x: number,
    y: number,
    z: number,
    diameter: number,
    index: number
  ): void {
    track.getBaseNormal(x, z, this.tmpNormal);
    this.tmpQuat.setFromUnitVectors(this.tmpUp, this.tmpNormal);

    this.dummy.position.set(
      x + this.tmpNormal.x * 0.06,
      y + this.tmpNormal.y * 0.06,
      z + this.tmpNormal.z * 0.06
    );
    this.dummy.quaternion.copy(this.tmpQuat);
    this.dummy.scale.set(diameter, 1, diameter);
    this.dummy.updateMatrix();
    this.aoMesh.setMatrixAt(index, this.dummy.matrix);
  }
}
