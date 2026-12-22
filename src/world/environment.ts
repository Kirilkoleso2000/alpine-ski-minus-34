import * as THREE from 'three';
import { SeededRng, valueNoise2D } from '../core/rng';
import { GameMode, ObstacleCollider, SPRINT_DISTANCE_M } from '../core/types';
import {
  createAlpinePeaksMaterial,
  createAlpinePropMaterial,
  createAlpineRockMaterial,
  createCastShadowMaterial,
  createContactAoMaterial,
  createSpruceMaterial,
} from '../shaders/foliage';
import { AtmosphereUniforms } from './atmosphere';
import { AlpineTrack } from './track';

const ENV_CHUNK_LEN = 48; // meters per instanced environment chunk
const CHUNKS_BEHIND = 1;
const CHUNKS_AHEAD = 6; // ~290m visible instanced forest & props

const MAX_SPRUCES = 480;
const MAX_CAST_SHADOWS = 340;
const MAX_ROCKS = 110;
const MAX_AO = 680;
const MAX_POLES = 180;
const MAX_PYLONS = 16;
const MAX_KICKERS = 6;

const SIDES: readonly [-1, 1] = [-1, 1];

/**
 * Procedurally built photorealistic Northern Boreal Spruce geometry:
 * - Tapered dark bark trunk anchored -1.2m deep so steep alpine slopes never expose floating roots
 * - 6 asymmetric staggered whorls of INDIVIDUALLY sculpted drooping 3D conifer boughs
 *   with airy sky gaps between branches (zero primitive cone-skirts!)
 * - Jagged snow-draped spire crown leader
 * - Per-vertex aPartMask (0=bark, 1=foliage) and aOcclusion (0.35 inner core .. 1.0 outer tips)
 */
function buildSpruceGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const partMasks: number[] = [];
  const occlusions: number[] = [];
  const indices: number[] = [];

  const pushVert = (x: number, y: number, z: number, mask: number, occ: number): number => {
    const idx = positions.length / 3;
    positions.push(x, y, z);
    partMasks.push(mask);
    occlusions.push(occ);
    return idx;
  };

  const rng = new SeededRng(91337);

  // 1. Tapered bark trunk (slightly organic bend)
  const trunkSegs = 6;
  const trunkBaseR = 0.28;
  const trunkTopR = 0.045;
  const trunkBaseY = -1.2;
  const trunkTopY = 9.4;

  const trunkBaseStart = positions.length / 3;
  for (let i = 0; i < trunkSegs; i++) {
    const a = (i / trunkSegs) * Math.PI * 2;
    pushVert(Math.cos(a) * trunkBaseR, trunkBaseY, Math.sin(a) * trunkBaseR, 0, 0.35);
  }
  const trunkTopStart = positions.length / 3;
  for (let i = 0; i < trunkSegs; i++) {
    const a = (i / trunkSegs) * Math.PI * 2;
    pushVert(Math.cos(a) * trunkTopR, trunkTopY, Math.sin(a) * trunkTopR, 0, 0.65);
  }
  for (let i = 0; i < trunkSegs; i++) {
    const n = (i + 1) % trunkSegs;
    const b0 = trunkBaseStart + i;
    const b1 = trunkBaseStart + n;
    const t0 = trunkTopStart + i;
    const t1 = trunkTopStart + n;
    indices.push(b0, b1, t1, b0, t1, t0);
  }

  // 2. Seven asymmetric staggered whorls of individual drooping snow-laden 3D conifer boughs
  const whorls = [
    { y: 1.95, count: 7, len: 2.55, width: 0.92, droop: 1.05, thick: 0.44, twist: 0.15 },
    { y: 3.30, count: 7, len: 2.24, width: 0.84, droop: 0.92, thick: 0.40, twist: 0.62 },
    { y: 4.65, count: 6, len: 1.88, width: 0.74, droop: 0.78, thick: 0.36, twist: 1.18 },
    { y: 6.00, count: 6, len: 1.50, width: 0.64, droop: 0.62, thick: 0.31, twist: 1.78 },
    { y: 7.25, count: 5, len: 1.12, width: 0.52, droop: 0.46, thick: 0.26, twist: 2.35 },
    { y: 8.35, count: 5, len: 0.78, width: 0.42, droop: 0.30, thick: 0.23, twist: 2.95 },
    { y: 9.20, count: 4, len: 0.50, width: 0.32, droop: 0.18, thick: 0.19, twist: 0.55 },
  ];

  for (let w = 0; w < whorls.length; w++) {
    const wh = whorls[w];
    for (let b = 0; b < wh.count; b++) {
      // Irregular angular spacing so trees look authentically wind-grown
      const angle = wh.twist + (b / wh.count) * Math.PI * 2 + rng.range(-0.18, 0.18);
      const dirX = Math.cos(angle);
      const dirZ = Math.sin(angle);
      const sideX = -dirZ;
      const sideZ = dirX;

      const bLen = wh.len * rng.range(0.84, 1.18);
      const bW = wh.width * rng.range(0.86, 1.14);
      const bDroop = wh.droop * rng.range(0.82, 1.22);
      const yRoot = wh.y + rng.range(-0.18, 0.18);

      // Sculpted 3D bough frond: root -> arched snow-bearing mid-shoulder -> drooping feathery tip
      const rootTop = pushVert(dirX * 0.08, yRoot + wh.thick * 0.85, dirZ * 0.08, 1, 0.38);
      const rootBot = pushVert(dirX * 0.12, yRoot - wh.thick * 0.25, dirZ * 0.12, 1, 0.32);

      const midDist = bLen * 0.54;
      const midY = yRoot - bDroop * 0.34;
      const midRidge = pushVert(
        dirX * midDist,
        midY + wh.thick * 0.58,
        dirZ * midDist,
        1,
        0.84
      );
      const midLeft = pushVert(
        dirX * midDist + sideX * bW,
        midY - wh.thick * 0.12,
        dirZ * midDist + sideZ * bW,
        1,
        0.78
      );
      const midRight = pushVert(
        dirX * midDist - sideX * bW,
        midY - wh.thick * 0.12,
        dirZ * midDist - sideZ * bW,
        1,
        0.78
      );

      // Heavy snow bends the outer tip downward, then slight conifer needle upturn at the very end
      const tipY = yRoot - bDroop;
      const tipIdx = pushVert(dirX * bLen, tipY, dirZ * bLen, 1, 1.0);

      // Top snow-catching surfaces (CCW outward)
      indices.push(rootTop, midLeft, midRidge);
      indices.push(rootTop, midRidge, midRight);
      indices.push(midRidge, midLeft, tipIdx);
      indices.push(midRidge, tipIdx, midRight);

      // Shadowed underside surfaces (prevents hollow gaps when passing underneath)
      indices.push(rootBot, midRight, midLeft);
      indices.push(midLeft, midRight, tipIdx);
    }
  }

  // 3. Narrow tapered snowy spire crown nested seamlessly into whorl 7 (y = 8.95 .. 10.9m)
  const spireApex = pushVert(rng.range(-0.05, 0.05), 10.9, rng.range(-0.05, 0.05), 1, 1.0);
  const spireBase = positions.length / 3;
  const spireSides = 5;
  for (let i = 0; i < spireSides; i++) {
    const a = (i / spireSides) * Math.PI * 2 + 0.3;
    const r = 0.42 * rng.range(0.85, 1.15);
    pushVert(Math.cos(a) * r, 8.95 + rng.range(-0.10, 0.10), Math.sin(a) * r, 1, 0.86);
  }
  for (let i = 0; i < spireSides; i++) {
    const n = (i + 1) % spireSides;
    indices.push(spireApex, spireBase + n, spireBase + i);
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('aPartMask', new THREE.Float32BufferAttribute(partMasks, 1));
  geo.setAttribute('aOcclusion', new THREE.Float32BufferAttribute(occlusions, 1));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Faceted stratified craggy alpine granite rock outcrop with flattened snow-catching shelves.
 */
function buildAlpineRockGeometry(): THREE.BufferGeometry {
  const base = new THREE.IcosahedronGeometry(1.0, 2);
  const pos = base.attributes.position;
  const rng = new SeededRng(4419);

  const offsets = new Map<string, [number, number, number]>();
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const key = `${Math.round(x * 100)},${Math.round(y * 100)},${Math.round(z * 100)}`;
    let off = offsets.get(key);
    if (!off) {
      const crag = rng.range(0.74, 1.24);
      // Angular granite shelf planes
      const shelfY = y > 0.38 ? 0.68 + (y - 0.38) * 0.42 : y;
      const flareBase = y < -0.1 ? 1.32 : 1.0;
      const asymX = 1.0 + Math.sin(z * 3.1 + y * 2.4) * 0.16;
      off = [
        x * crag * flareBase * asymX,
        shelfY * crag * 0.78 + 0.24,
        z * crag * flareBase,
      ];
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
 * Detailed wooden alpine ski-jump kicker with snow-dusted plank deck, crisp alternating red/white
 * takeoff zone stripes, raised international-orange safety edge rails, and timber side structure.
 * Unit normalized: width=1 (-0.5..0.5), length=1 (+0.5 entry to -0.5 lip), height=1 (0..1).
 */
function buildKickerGeometry(): THREE.BufferGeometry {
  const segsZ = 12;
  const positions: number[] = [];
  const colors: number[] = [];
  const indices: number[] = [];

  const pushV = (x: number, y: number, z: number, r: number, g: number, b: number): number => {
    const idx = positions.length / 3;
    positions.push(x, y, z);
    colors.push(r, g, b);
    return idx;
  };

  const rowStarts: number[] = [];
  for (let i = 0; i <= segsZ; i++) {
    const u = i / segsZ; // 0 = uphill entry (+0.5), 1 = downhill lip (-0.5)
    const z = 0.5 - u;
    const yTop = u * u * (1.35 - 0.35 * u);
    const yBot = -0.55; // Anchored deep into snow slope

    // Weathered alpine spruce planks + bold high-visibility red/white takeoff lip stripes
    const isLipRed = u > 0.80;
    const isWarningBand = u > 0.58 && u <= 0.80 && i % 2 === 0;
    const plankTone = 0.92 + 0.12 * Math.sin(i * 2.7);
    const deckR = isLipRed ? 0.94 : isWarningBand ? 0.95 : 0.40 * plankTone;
    const deckG = isLipRed ? 0.15 : isWarningBand ? 0.95 : 0.27 * plankTone;
    const deckB = isLipRed ? 0.08 : isWarningBand ? 0.95 : 0.17 * plankTone;

    const sideR = 0.24;
    const sideG = 0.16;
    const sideB = 0.10;

    // Raised safety guide curbs along left & right edges (vivid international orange-red)
    const railH = 0.085;
    const railR = 0.95;
    const railG = 0.24;
    const railB = 0.09;

    rowStarts.push(positions.length / 3);
    // 0: outer-left bot, 1: outer-left rail top, 2: inner-left deck, 3: inner-right deck, 4: outer-right rail top, 5: outer-right bot
    pushV(-0.54, yBot, z, sideR, sideG, sideB);
    pushV(-0.52, yTop + railH, z, railR, railG, railB);
    pushV(-0.46, yTop, z, deckR, deckG, deckB);
    pushV(0.46, yTop, z, deckR, deckG, deckB);
    pushV(0.52, yTop + railH, z, railR, railG, railB);
    pushV(0.54, yBot, z, sideR, sideG, sideB);
  }

  for (let i = 0; i < segsZ; i++) {
    const a = rowStarts[i];
    const b = rowStarts[i + 1];
    // Left timber wall
    indices.push(a + 0, a + 1, b + 1, a + 0, b + 1, b + 0);
    // Left safety curb bevel
    indices.push(a + 1, a + 2, b + 2, a + 1, b + 2, b + 1);
    // Main wooden ski deck
    indices.push(a + 2, a + 3, b + 3, a + 2, b + 3, b + 2);
    // Right safety curb bevel
    indices.push(a + 3, a + 4, b + 4, a + 3, b + 4, b + 3);
    // Right timber wall
    indices.push(a + 4, a + 5, b + 5, a + 4, b + 5, b + 4);
  }

  // Front vertical takeoff drop face
  const last = rowStarts[segsZ];
  indices.push(last + 0, last + 5, last + 4, last + 0, last + 4, last + 1);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Steel alpine ski-lift T-pylon silhouette (tall tapered steel tower + truss crossarm + dual sheaves).
 */
function buildLiftPylonGeometry(): THREE.BufferGeometry {
  const parts: THREE.BufferGeometry[] = [];

  const tower = new THREE.CylinderGeometry(0.30, 0.56, 17.5, 8);
  tower.translate(0, 7.6, 0);
  parts.push(tower);

  const crossArm = new THREE.BoxGeometry(7.6, 0.44, 0.52);
  crossArm.translate(0, 15.8, 0);
  parts.push(crossArm);

  const strutL = new THREE.BoxGeometry(2.6, 0.24, 0.24);
  strutL.rotateZ(0.45);
  strutL.translate(-1.4, 14.9, 0);
  parts.push(strutL);

  const strutR = new THREE.BoxGeometry(2.6, 0.24, 0.24);
  strutR.rotateZ(-0.45);
  strutR.translate(1.4, 14.9, 0);
  parts.push(strutR);

  const leftSheave = new THREE.BoxGeometry(0.52, 0.48, 2.3);
  leftSheave.translate(-3.5, 15.3, 0);
  parts.push(leftSheave);

  const rightSheave = new THREE.BoxGeometry(0.52, 0.48, 2.3);
  rightSheave.translate(3.5, 15.3, 0);
  parts.push(rightSheave);

  return mergeSimpleGeometries(parts);
}

/**
 * High-visibility international-orange piste boundary marker pole (вешка).
 */
function buildMarkerPoleGeometry(): THREE.BufferGeometry {
  const pole = new THREE.CylinderGeometry(0.04, 0.048, 2.65, 6);
  pole.translate(0, 1.18, 0);
  return pole;
}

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
 * Ridged multi-octave fractal noise for sharp alpine arêtes & glacial peaks.
 */
function ridgedAlpineNoise(x: number, z: number, seed: number): number {
  let sum = 0;
  let amp = 0.56;
  let freq = 1.0;
  let weight = 1.0;
  for (let o = 0; o < 4; o++) {
    const n = valueNoise2D(x * freq, z * freq, seed + o * 37);
    let r = 1.0 - Math.abs(n * 2.0 - 1.0);
    r = r * r * weight;
    weight = Math.min(1.0, Math.max(0.2, r * 1.65));
    sum += r * amp;
    freq *= 2.12;
    amp *= 0.48;
  }
  return sum;
}

/**
 * Builds TWO concentric 360-degree high-resolution fractal Alpine mountain ranges
 * (nearer forested/granite ridge + towering distant snow-capped Alps massif).
 * Eliminates primitive single-triangle silhouettes with realistic jagged skylines & couloirs.
 */
function buildDistantPeaksGeometry(): THREE.BufferGeometry {
  const positions: number[] = [];
  const layers: number[] = [];
  const indices: number[] = [];

  const appendRangeRing = (
    innerR: number,
    outerR: number,
    baseHeight: number,
    peakAmp: number,
    noiseScale: number,
    seed: number,
    layerVal: number,
    ringSegs: number,
    radRows: number
  ): void => {
    const startVert = positions.length / 3;

    for (let r = 0; r < radRows; r++) {
      const rt = r / (radRows - 1); // 0 = front valley skirt .. 1 = back drop
      // Envelope: rises smoothly from valley mist to sharp ridge crest at rt=0.52, falls cleanly behind
      const ridgeEnv = Math.pow(Math.sin(rt * Math.PI), 1.35);
      const radius = innerR + rt * (outerR - innerR);

      for (let i = 0; i <= ringSegs; i++) {
        const a = (i / ringSegs) * Math.PI * 2;
        const cosA = Math.cos(a);
        const sinA = Math.sin(a);

        // Sample seamlessly on 2D circle coordinates (cosA, sinA) -> zero wrap seam!
        const nx = cosA * noiseScale;
        const nz = sinA * noiseScale;
        const ridge = ridgedAlpineNoise(nx + rt * 1.4, nz + rt * 1.4, seed);
        const macroPass = 0.65 + 0.35 * Math.sin(a * 3.0 + layerVal * 1.7) * Math.cos(a * 2.0 - 0.5);

        let y: number;
        if (r === 0 || r === radRows - 1) {
          y = -170;
        } else {
          y = -75 + (baseHeight + ridge * peakAmp * macroPass) * ridgeEnv;
        }

        const rJitter = radius + (ridge - 0.45) * 42.0 * ridgeEnv;
        positions.push(cosA * rJitter, y, sinA * rJitter);
        layers.push(layerVal);
      }
    }

    const stride = ringSegs + 1;
    for (let r = 0; r < radRows - 1; r++) {
      for (let i = 0; i < ringSegs; i++) {
        const a = startVert + r * stride + i;
        const b = a + 1;
        const c = startVert + (r + 1) * stride + i;
        const d = c + 1;
        indices.push(a, c, b, b, c, d);
      }
    }
  };

  // Layer 0: Mid-distance alpine foothills ridge (r = 560..760m, moderate height ~120m)
  appendRangeRing(560, 760, 48, 125, 3.8, 3011, 0.0, 160, 9);
  // Layer 1: Towering distant jagged Alps massif behind (r = 880..1240m, majestic height ~240m)
  appendRangeRing(880, 1240, 88, 225, 4.6, 7741, 1.0, 180, 10);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('aRangeLayer', new THREE.Float32BufferAttribute(layers, 1));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * Manages all instanced world props with zero per-frame allocations:
 * - Multi-bough northern spruces, faceted rocks, Ground Contact AO, long directional cast spruce shadows,
 * - Wooden jump kickers, orange piste boundary poles, steel ski-lift pylons & cable,
 * - Two-layer fractal distant Alps massif, and Sprint 2500m finish arch.
 */
export class AlpineEnvironment {
  public readonly group = new THREE.Group();
  public readonly activeObstacles: ObstacleCollider[] = [];

  private readonly spruceMesh: THREE.InstancedMesh;
  private readonly rockMesh: THREE.InstancedMesh;
  private readonly aoMesh: THREE.InstancedMesh;
  private readonly castShadowMesh: THREE.InstancedMesh;
  private readonly poleMesh: THREE.InstancedMesh;
  private readonly pylonMesh: THREE.InstancedMesh;
  private readonly kickerMesh: THREE.InstancedMesh;
  private readonly peaksMesh: THREE.Mesh;
  private readonly liftCableLine: THREE.Line;
  private readonly liftCableAttr: THREE.BufferAttribute;
  private readonly finishArchGroup: THREE.Group;

  private lastCenterChunk = Number.NaN;
  private currentMode: GameMode = 'sprint';
  private treesPerChunk = 56;
  private castShadowsEnabled = true;

  // Strictly pre-allocated scratch objects (zero GC churn during chunk rebuilds or render loop)
  private readonly dummy = new THREE.Object3D();
  private readonly tmpNormal = new THREE.Vector3();
  private readonly tmpUp = new THREE.Vector3(0, 1, 0);
  private readonly tmpQuat = new THREE.Quaternion();
  private readonly tmpColor = new THREE.Color();
  private readonly tmpMat4 = new THREE.Matrix4();
  private readonly prevNearMissed = new Set<number>();
  private readonly chunkRng = new SeededRng(1);

  constructor(atmo: AtmosphereUniforms) {
    // 1. Instanced Multi-Bough Northern Spruces
    const spruceGeo = buildSpruceGeometry();
    const spruceMat = createSpruceMaterial(atmo);
    this.spruceMesh = new THREE.InstancedMesh(spruceGeo, spruceMat, MAX_SPRUCES);
    this.spruceMesh.frustumCulled = false;
    this.spruceMesh.setColorAt(0, this.tmpColor.setHex(0xffffff));

    // 2. Instanced Stratified Alpine Rocks
    const rockGeo = buildAlpineRockGeometry();
    const rockMat = createAlpineRockMaterial(atmo);
    this.rockMesh = new THREE.InstancedMesh(rockGeo, rockMat, MAX_ROCKS);
    this.rockMesh.frustumCulled = false;
    this.rockMesh.setColorAt(0, this.tmpColor.setHex(0xffffff));

    // 3. Instanced Ground Contact AO Discs
    const aoGeo = new THREE.PlaneGeometry(1, 1);
    aoGeo.rotateX(-Math.PI * 0.5);
    const aoMat = createContactAoMaterial(atmo);
    this.aoMesh = new THREE.InstancedMesh(aoGeo, aoMat, MAX_AO);
    this.aoMesh.frustumCulled = false;
    this.aoMesh.renderOrder = 2;

    // 4. Instanced Long Directional Cast Spruce Shadows (unit quad z in [0..1], x in [-0.5..0.5])
    const shadowGeo = new THREE.PlaneGeometry(1, 1, 1, 1);
    shadowGeo.rotateX(-Math.PI * 0.5);
    // PlaneGeometry after rotateX(-PI/2) spans z in [-0.5..0.5] with uv.y=0 at +0.5, uv.y=1 at -0.5;
    // translate z by +0.5 so z spans [0..1] (trunk at z=0, tip at z=1) and align uv.y = z!
    shadowGeo.translate(0, 0, 0.5);
    const sUv = shadowGeo.attributes.uv;
    const sPos = shadowGeo.attributes.position;
    for (let i = 0; i < sPos.count; i++) {
      sUv.setXY(i, sPos.getX(i) + 0.5, sPos.getZ(i));
    }
    const castShadowMat = createCastShadowMaterial(atmo);
    this.castShadowMesh = new THREE.InstancedMesh(shadowGeo, castShadowMat, MAX_CAST_SHADOWS);
    this.castShadowMesh.frustumCulled = false;
    this.castShadowMesh.renderOrder = 1;

    // 5. International-Orange Piste Marker Poles (вешки)
    const poleGeo = buildMarkerPoleGeometry();
    const poleMat = createAlpinePropMaterial(atmo, {
      baseColor: new THREE.Color(0xff4a14),
      snowTop: 0.14,
      emissive: 0.06,
    });
    this.poleMesh = new THREE.InstancedMesh(poleGeo, poleMat, MAX_POLES);
    this.poleMesh.frustumCulled = false;

    // 6. Steel Ski-Lift T-Pylons
    const pylonGeo = buildLiftPylonGeometry();
    const pylonMat = createAlpinePropMaterial(atmo, {
      baseColor: new THREE.Color(0x28323e),
      snowTop: 0.35,
    });
    this.pylonMesh = new THREE.InstancedMesh(pylonGeo, pylonMat, MAX_PYLONS);
    this.pylonMesh.frustumCulled = false;

    // 7. Overhead Steel Ski-Lift Cable (fades smoothly into atmospheric distance fog!)
    const cableGeo = new THREE.BufferGeometry();
    const cablePositions = new Float32Array(MAX_PYLONS * 3);
    this.liftCableAttr = new THREE.BufferAttribute(cablePositions, 3);
    cableGeo.setAttribute('position', this.liftCableAttr);
    const cableMat = new THREE.ShaderMaterial({
      transparent: true,
      uniforms: {
        uFogColor: atmo.uFogColor,
        uFogDensity: atmo.uFogDensity,
      },
      vertexShader: /* glsl */ `
        varying float vDist;
        void main() {
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
          vDist = length(cameraPosition - worldPos.xyz);
          gl_Position = projectionMatrix * viewMatrix * worldPos;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uFogColor;
        uniform float uFogDensity;
        varying float vDist;
        void main() {
          float fade = exp(-vDist * uFogDensity * 1.65) * (1.0 - smoothstep(140.0, 235.0, vDist));
          if (fade <= 0.01) discard;
          vec3 col = mix(vec3(0.05, 0.07, 0.10), uFogColor, 1.0 - fade);
          gl_FragColor = vec4(col, fade * 0.78);
        }
      `,
    });
    this.liftCableLine = new THREE.Line(cableGeo, cableMat);
    this.liftCableLine.frustumCulled = false;

    // 8. Detailed Wooden Ski Jump Kickers
    const kickerGeo = buildKickerGeometry();
    const kickerMat = createAlpinePropMaterial(atmo, {
      baseColor: new THREE.Color(0xffffff),
      snowTop: 0.14,
      vertexColors: true,
    });
    this.kickerMesh = new THREE.InstancedMesh(kickerGeo, kickerMat, MAX_KICKERS);
    this.kickerMesh.frustumCulled = false;

    // 9. Two-Layer Distant Fractal Alpine Mountain Massif
    const peaksGeo = buildDistantPeaksGeometry();
    const peaksMat = createAlpinePeaksMaterial(atmo);
    this.peaksMesh = new THREE.Mesh(peaksGeo, peaksMat);
    this.peaksMesh.frustumCulled = false;

    // 10. Sprint 2500m Finish Gantry Arch
    this.finishArchGroup = this.buildFinishArch(atmo);

    this.group.add(
      this.peaksMesh,
      this.castShadowMesh,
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

  public setQuality(quality: 'high' | 'medium', track?: AlpineTrack, camZ?: number): void {
    const nextTrees = quality === 'high' ? 56 : 36;
    const nextCast = quality === 'high';
    if (this.treesPerChunk === nextTrees && this.castShadowsEnabled === nextCast) return;
    this.treesPerChunk = nextTrees;
    this.castShadowsEnabled = nextCast;
    this.castShadowMesh.visible = nextCast;
    if (track !== undefined && camZ !== undefined) {
      this.lastCenterChunk = Number.NaN;
      this.rebuildWindow(track, Math.floor(-camZ / ENV_CHUNK_LEN));
    }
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
      emissive: 0.28,
    });
    const beaconMat = createAlpinePropMaterial(atmo, {
      baseColor: new THREE.Color(0xffb454),
      snowTop: 0.0,
      emissive: 2.0,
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
    // Anchor towering Alpine mountain horizon softly below camera elevation
    this.peaksMesh.position.set(camX, camY - 26.0, camZ);

    const centerChunk = Math.floor(-camZ / ENV_CHUNK_LEN);
    if (centerChunk === this.lastCenterChunk) return;
    this.lastCenterChunk = centerChunk;

    this.rebuildWindow(track, centerChunk);
  }

  private rebuildWindow(track: AlpineTrack, centerChunk: number): void {
    let spruceCount = 0;
    let castShadowCount = 0;
    let rockCount = 0;
    let aoCount = 0;
    let poleCount = 0;
    let pylonCount = 0;
    let kickerCount = 0;

    // Zero-allocation preservation of nearMissed flags
    this.prevNearMissed.clear();
    for (let i = 0; i < this.activeObstacles.length; i++) {
      if (this.activeObstacles[i].nearMissed) {
        this.prevNearMissed.add(this.activeObstacles[i].id);
      }
    }
    this.activeObstacles.length = 0;

    const startChunk = Math.max(-1, centerChunk - CHUNKS_BEHIND);
    const endChunk = centerChunk + CHUNKS_AHEAD;

    // 1. Place Wooden Ski Kickers + Ground AO under each kicker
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

      this.dummy.position.set(k.x, ky - 0.04, k.z);
      this.dummy.quaternion.copy(this.tmpQuat);
      this.dummy.scale.set(k.width, k.height, k.length);
      this.dummy.updateMatrix();
      this.kickerMesh.setMatrixAt(kickerCount++, this.dummy.matrix);

      // Ground contact occlusion under the front drop lip & sides of wooden kicker
      if (aoCount < MAX_AO) {
        this.placeContactAo(track, k.x, ky, k.z - k.length * 0.2, Math.max(k.width, k.length) * 1.15, aoCount++);
      }
    }

    // 2. Populate boreal forest, cast shadows, rocks, piste poles, lift pylons, and Ground AO
    const cableArr = this.liftCableAttr.array as Float32Array;
    let cablePts = 0;
    const rng = this.chunkRng;

    for (let c = startChunk; c <= endChunk; c++) {
      const zStart = -c * ENV_CHUNK_LEN;
      const chunkSeed = (track.seed ^ Math.imul(c + 97, 1597334677)) >>> 0;
      rng.reseed(chunkSeed);

      // Piste orange boundary marker poles every ~16m on both flanks
      for (let m = 0; m < 3 && poleCount + 1 < MAX_POLES; m++) {
        const pz = zStart - m * (ENV_CHUNK_LEN / 3) - 6;
        if (pz > 10) continue;
        const cx = track.getCenterX(pz);
        const hw = track.getGroomHalfWidth(pz);
        for (let s = 0; s < 2; s++) {
          const side = SIDES[s];
          const px = cx + side * (hw + 0.55);
          const py = track.getBaseHeight(px, pz);
          this.dummy.position.set(px, py, pz);
          this.dummy.rotation.set(0, 0, -side * 0.08);
          this.dummy.scale.set(1, 1, 1);
          this.dummy.updateMatrix();
          this.poleMesh.setMatrixAt(poleCount++, this.dummy.matrix);
        }
      }

      // Steel ski-lift pylon every 2 chunks (~96m) on the left ridge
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

        if (aoCount < MAX_AO) {
          this.placeContactAo(track, lx, ly, lz, 4.8, aoCount++);
        }

        const cablePtr = cablePts * 3;
        cableArr[cablePtr] = lx + 3.4;
        cableArr[cablePtr + 1] = ly + 15.2;
        cableArr[cablePtr + 2] = lz;
        cablePts++;

        const pylonId = c * 10000 + 999;
        this.activeObstacles.push({
          id: pylonId,
          kind: 'pylon',
          x: lx,
          y: ly,
          z: lz,
          radius: 0.72,
          height: 15.0,
          nearMissed: this.prevNearMissed.has(pylonId),
        });
      }

      // Dense Northern Spruce Forest lining both valley flanks + thrilling trackside glade trees
      for (let i = 0; i < this.treesPerChunk && spruceCount < MAX_SPRUCES; i++) {
        const tz = zStart - rng.range(0, ENV_CHUNK_LEN);
        if (tz > 14) continue;
        if (this.currentMode === 'sprint' && Math.abs(tz + SPRINT_DISTANCE_M) < 28) continue;

        const cx = track.getCenterX(tz);
        const hw = track.getGroomHalfWidth(tz);

        let lateral: number;
        let isHazardTree = false;

        if (i < 6 && c >= 1) {
          const side = rng.next() < 0.5 ? -1 : 1;
          lateral = side * rng.range(hw * 0.72, hw + 5.0);
          isHazardTree = true;
        } else if (i < 22) {
          const side = rng.next() < 0.5 ? -1 : 1;
          lateral = side * rng.range(hw + 2.0, hw + 17.5);
          isHazardTree = true;
        } else {
          const side = rng.next() < 0.5 ? -1 : 1;
          lateral = side * rng.range(hw + 16.0, hw + 76.0);
        }

        const tx = cx + lateral;
        if (track.getKickerElevation(tx, tz) > 0.05) continue;

        const ty = track.getBaseHeight(tx, tz);
        const scale = rng.range(0.76, 1.54);
        const scaleXZ = scale * rng.range(0.86, 1.16);
        const tiltX = rng.range(-0.06, 0.06);
        const tiltZ = rng.range(-0.06, 0.06);
        const rotY = rng.range(0, Math.PI * 2);

        this.dummy.position.set(tx, ty - 0.15, tz);
        this.dummy.rotation.set(tiltX, rotY, tiltZ);
        this.dummy.scale.set(scaleXZ, scale, scaleXZ);
        this.dummy.updateMatrix();
        this.spruceMesh.setMatrixAt(spruceCount, this.dummy.matrix);

        // Rich organic pine color variation per spruce
        const shade = rng.range(0.70, 1.26);
        const blueShift = rng.range(0.90, 1.18);
        this.tmpColor.setRGB(shade * 0.90, shade * 1.04, shade * blueShift);
        this.spruceMesh.setColorAt(spruceCount, this.tmpColor);
        spruceCount++;

        // Ground Contact AO directly beneath every visible spruce
        if (aoCount < MAX_AO && Math.abs(lateral) < hw + 44) {
          this.placeContactAo(track, tx, ty, tz, 5.4 * scaleXZ, aoCount++);
        }

        // Long directional cast conifer shadow stretching across snow piste
        if (this.castShadowsEnabled && castShadowCount < MAX_CAST_SHADOWS && Math.abs(lateral) < hw + 28) {
          this.placeCastShadow(track, tx, ty, tz, scale, castShadowCount++);
        }

        if (isHazardTree && Math.abs(lateral) < hw + 26) {
          const obsId = c * 10000 + i;
          this.activeObstacles.push({
            id: obsId,
            kind: 'tree',
            x: tx,
            y: ty,
            z: tz,
            radius: 0.48 * scaleXZ,
            height: 9.8 * scale,
            nearMissed: this.prevNearMissed.has(obsId),
          });
        }
      }

      // Stratified Alpine Granite Rock Outcrops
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

        this.dummy.position.set(rx, ry - 0.14, rz);
        this.dummy.rotation.set(
          rng.range(-0.18, 0.18),
          rng.range(0, Math.PI * 2),
          rng.range(-0.18, 0.18)
        );
        this.dummy.scale.set(sX, sY, sZ);
        this.dummy.updateMatrix();
        this.rockMesh.setMatrixAt(rockCount, this.dummy.matrix);

        const grey = rng.range(0.76, 1.24);
        this.tmpColor.setRGB(grey * 0.96, grey, grey * 1.07);
        this.rockMesh.setColorAt(rockCount, this.tmpColor);
        rockCount++;

        if (aoCount < MAX_AO) {
          this.placeContactAo(track, rx, ry, rz, Math.max(sX, sZ) * 2.9, aoCount++);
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
            nearMissed: this.prevNearMissed.has(obsId),
          });
        }
      }
    }

    // Upload updated instance counts & matrices
    this.spruceMesh.count = spruceCount;
    this.spruceMesh.instanceMatrix.needsUpdate = true;
    if (this.spruceMesh.instanceColor) this.spruceMesh.instanceColor.needsUpdate = true;

    this.rockMesh.count = rockCount;
    this.rockMesh.instanceMatrix.needsUpdate = true;
    if (this.rockMesh.instanceColor) this.rockMesh.instanceColor.needsUpdate = true;

    this.aoMesh.count = aoCount;
    this.aoMesh.instanceMatrix.needsUpdate = true;

    this.castShadowMesh.count = this.castShadowsEnabled ? castShadowCount : 0;
    this.castShadowMesh.instanceMatrix.needsUpdate = true;

    this.poleMesh.count = poleCount;
    this.poleMesh.instanceMatrix.needsUpdate = true;

    this.pylonMesh.count = pylonCount;
    this.pylonMesh.instanceMatrix.needsUpdate = true;

    this.kickerMesh.count = kickerCount;
    this.kickerMesh.instanceMatrix.needsUpdate = true;

    this.liftCableLine.geometry.setDrawRange(0, cablePts);
    this.liftCableAttr.needsUpdate = true;
  }

  /**
   * Places a Ground Contact AO disc flush above snow slope triangles (0.14m normal clearance prevents
   * curved terrain patches from burying the shadow underground).
   */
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
      x + this.tmpNormal.x * 0.14,
      y + this.tmpNormal.y * 0.14,
      z + this.tmpNormal.z * 0.14
    );
    this.dummy.quaternion.copy(this.tmpQuat);
    this.dummy.scale.set(diameter, 1, diameter);
    this.dummy.updateMatrix();
    this.aoMesh.setMatrixAt(index, this.dummy.matrix);
  }

  /**
   * Encodes base world position (column 3), tree height scale (column 0 length), and terrain normal (column 1)
   * directly into instanceMatrix so the cast shadow vertex shader dynamically aligns with uSunDir.
   */
  private placeCastShadow(
    track: AlpineTrack,
    x: number,
    y: number,
    z: number,
    scale: number,
    index: number
  ): void {
    track.getBaseNormal(x, z, this.tmpNormal);
    const e = this.tmpMat4.elements;
    // Column 0: length encodes tree scale
    e[0] = scale;
    e[1] = 0;
    e[2] = 0;
    e[3] = 0;
    // Column 1: terrain surface normal for slope-conforming shadow projection
    e[4] = this.tmpNormal.x;
    e[5] = this.tmpNormal.y;
    e[6] = this.tmpNormal.z;
    e[7] = 0;
    // Column 2: unit Z
    e[8] = 0;
    e[9] = 0;
    e[10] = 1;
    e[11] = 0;
    // Column 3: tree world anchor
    e[12] = x;
    e[13] = y;
    e[14] = z;
    e[15] = 1;

    this.castShadowMesh.setMatrixAt(index, this.tmpMat4);
  }
}
