import * as THREE from 'three';
import { SeededRng, valueNoise2D } from '../core/rng';
import {
  GraphicsQuality,
  ObstacleCollider,
  SPRINT_DISTANCE_M,
} from '../core/types';
import {
  createAlpinePeaksMaterial,
  createAlpinePropMaterial,
  createAlpineRockMaterial,
  createContactAoMaterial,
  createSpruceMaterial,
  createStreetLampConeMaterial,
} from '../shaders/foliage';
import { AtmosphereUniforms } from './atmosphere';
import { AlpineTrack, kickerProfile, LAMP_SPACING_M } from './track';

const ENV_CHUNK_LEN = 48;
const CHUNKS_BEHIND = 1;
const CHUNKS_AHEAD = 6; // ~290m visible valley

const MAX_SPRUCES_NEAR = 280;
const MAX_SPRUCES_FAR = 360;
const MAX_CAST_SHADOWS = 300;

// Project onto the snow in world XZ. A tangent plane at a trunk can cut
// through a rolling slope or appear edge-on in front of a distant tree.
class TreeShadowMap {
  public readonly enabled = { value: true };
  public readonly bounds = new THREE.Vector4();
  public readonly texture: THREE.CanvasTexture;
  public count = 0;
  private readonly trees = new Float32Array(MAX_CAST_SHADOWS * 3);
  private readonly ctx: CanvasRenderingContext2D;
  private readonly stamp = document.createElement('canvas');
  private readonly lastSun = new THREE.Vector3();
  private dirty = true;

  constructor(private readonly atmo: AtmosphereUniforms) {
    const canvas = document.createElement('canvas');
    canvas.width = canvas.height = 1024;
    this.ctx = canvas.getContext('2d')!;
    this.texture = new THREE.CanvasTexture(canvas);
    this.texture.flipY = false;
    this.texture.minFilter = THREE.LinearFilter;
    this.texture.generateMipmaps = false;

    // Cache a tapered, soft silhouette once. Alpha accumulates in the map;
    // the shader limits darkness even where many trees overlap.
    this.stamp.width = 64;
    this.stamp.height = 128;
    const brush = this.stamp.getContext('2d')!;
    const pixels = brush.createImageData(64, 128);
    for (let y = 0; y < 128; y++) {
      const t = (y + 0.5) / 128;
      const width = 0.86 - 0.62 * t + 0.07 * Math.cos(t * 32);
      const fade = Math.min(1, t * 9, (1 - t) * 4);
      for (let x = 0; x < 64; x++) {
        const r = (x - 31.5) / (32 * width);
        const coverage = Math.max(0, 1 - r * r);
        pixels.data[(y * 64 + x) * 4 + 3] = 205 * coverage * coverage * fade;
      }
    }
    brush.putImageData(pixels, 0, 0);
  }

  public clear(): void {
    this.count = 0;
    this.dirty = true;
  }

  public add(x: number, z: number, scale: number): void {
    const i = this.count++ * 3;
    this.trees[i] = x;
    this.trees[i + 1] = z;
    this.trees[i + 2] = scale;
  }

  public update(): void {
    if (!this.enabled.value) return;
    const sun = this.atmo.uSunDir.value;
    if (!this.dirty && this.lastSun.distanceToSquared(sun) < 0.000025) return;
    this.lastSun.copy(sun);
    this.dirty = false;
    const ctx = this.ctx;
    ctx.setTransform(1, 0, 0, 1, 0, 0);
    ctx.clearRect(0, 0, 1024, 1024);
    this.texture.needsUpdate = true;
    if (!this.count) return;

    // Keep a fixed texel grid as the streaming window moves. Include space
    // for the longest shadow plus a transparent border on every side.
    let minX = Infinity, minZ = Infinity, maxX = -Infinity, maxZ = -Infinity;
    for (let i = 0; i < this.count * 3; i += 3) {
      minX = Math.min(minX, this.trees[i]);
      maxX = Math.max(maxX, this.trees[i]);
      minZ = Math.min(minZ, this.trees[i + 1]);
      maxZ = Math.max(maxZ, this.trees[i + 1]);
    }
    const size = Math.max(320, Math.ceil(Math.max(maxX - minX + 64, maxZ - minZ + 64) / 64) * 64);
    const ppm = 1024 / size;
    const left = Math.floor((minX - 32) * ppm) / ppm;
    const top = Math.floor((minZ - 32) * ppm) / ppm;
    this.bounds.set(left, top, 1 / size, 1 / size);
    const angle = Math.atan2(sun.x, -sun.z);
    const c = Math.cos(angle) * ppm, s = Math.sin(angle) * ppm;
    for (let i = 0; i < this.count * 3; i += 3) {
      const scale = this.trees[i + 2];
      const length = Math.min(26, scale * 8.2 / Math.max(0.3, sun.y * 2.2));
      ctx.setTransform(c, s, -s, c, (this.trees[i] - left) * ppm, (this.trees[i + 1] - top) * ppm);
      ctx.drawImage(this.stamp, -2.2 * scale, 0, 4.4 * scale, length);
    }
  }
}
const MAX_ROCKS = 120;
const MAX_AO = 760;
const MAX_POLES = 180;
const MAX_KICKERS = 6;
const MAX_CHALETS = 12;
const MAX_CANNONS = 12;
const MAX_LAMP_MASTS = 16;

const SIDES: readonly [-1, 1] = [-1, 1];

interface ColoredPart {
  geo: THREE.BufferGeometry;
  r: number;
  g: number;
  b: number;
  emissive?: number;
}

/**
 * Merges static multi-part procedural prop geometries while baking per-vertex RGB color
 * and per-vertex aEmissive (for glowing chalet windows & blazing Night Piste streetlamp bulbs!).
 */
function mergeColoredParts(parts: ColoredPart[]): THREE.BufferGeometry {
  const positions: number[] = [];
  const normals: number[] = [];
  const uvs: number[] = [];
  const colors: number[] = [];
  const emissives: number[] = [];

  for (let p = 0; p < parts.length; p++) {
    const part = parts[p];
    const nonIdx = part.geo.index ? part.geo.toNonIndexed() : part.geo;
    if (!nonIdx.attributes.normal) nonIdx.computeVertexNormals();
    const pos = nonIdx.attributes.position;
    const norm = nonIdx.attributes.normal;
    const uv = nonIdx.attributes.uv;
    const em = part.emissive ?? 0;

    for (let i = 0; i < pos.count; i++) {
      positions.push(pos.getX(i), pos.getY(i), pos.getZ(i));
      normals.push(norm ? norm.getX(i) : 0, norm ? norm.getY(i) : 1, norm ? norm.getZ(i) : 0);
      uvs.push(uv ? uv.getX(i) : 0, uv ? uv.getY(i) : 0);
      colors.push(part.r, part.g, part.b);
      emissives.push(em);
    }

    if (nonIdx !== part.geo) nonIdx.dispose();
    part.geo.dispose();
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  merged.setAttribute('normal', new THREE.Float32BufferAttribute(normals, 3));
  merged.setAttribute('uv', new THREE.Float32BufferAttribute(uvs, 2));
  merged.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
  merged.setAttribute('aEmissive', new THREE.Float32BufferAttribute(emissives, 1));
  return merged;
}

/**
 * Procedural Northern Spruce Builder supporting 2 distance LOD levels:
 * - High LOD ('near'): subtly curved segmented bark trunk + 7 asymmetric drooping 3D bough whorls + spire
 * - Mid/Far LOD ('far'): lean 4-whorl drooping silhouette (~60% fewer triangles for distant ridges!)
 */
function buildSpruceGeometry(lod: 'near' | 'far'): THREE.BufferGeometry {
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

  const rng = new SeededRng(lod === 'near' ? 91337 : 44811);

  // 1. Gently curved 3-ring tapered bark trunk (extends -1.2m below ground)
  const trunkSegs = lod === 'near' ? 6 : 5;
  const ringYs = [-1.2, 3.6, 9.2];
  const ringRs = [0.29, 0.16, 0.045];
  const ringBendX = [0.0, 0.09, -0.04];
  const ringBendZ = [0.0, -0.06, 0.05];
  const ringOcc = [0.34, 0.45, 0.68];

  const ringStarts: number[] = [];
  for (let r = 0; r < ringYs.length; r++) {
    ringStarts.push(positions.length / 3);
    for (let i = 0; i < trunkSegs; i++) {
      const a = (i / trunkSegs) * Math.PI * 2;
      pushVert(
        ringBendX[r] + Math.cos(a) * ringRs[r],
        ringYs[r],
        ringBendZ[r] + Math.sin(a) * ringRs[r],
        0,
        ringOcc[r]
      );
    }
  }
  for (let r = 0; r < ringYs.length - 1; r++) {
    const s0 = ringStarts[r];
    const s1 = ringStarts[r + 1];
    for (let i = 0; i < trunkSegs; i++) {
      const n = (i + 1) % trunkSegs;
      indices.push(s0 + i, s0 + n, s1 + n, s0 + i, s1 + n, s1 + i);
    }
  }

  // 2. Asymmetric staggered whorls of individual drooping snow-laden 3D boughs
  const whorls =
    lod === 'near'
      ? [
          { y: 1.95, count: 7, len: 2.58, width: 0.94, droop: 1.06, thick: 0.44, twist: 0.15 },
          { y: 3.30, count: 7, len: 2.26, width: 0.85, droop: 0.92, thick: 0.40, twist: 0.62 },
          { y: 4.65, count: 6, len: 1.88, width: 0.75, droop: 0.78, thick: 0.36, twist: 1.18 },
          { y: 6.00, count: 6, len: 1.50, width: 0.64, droop: 0.62, thick: 0.31, twist: 1.78 },
          { y: 7.25, count: 5, len: 1.12, width: 0.52, droop: 0.46, thick: 0.26, twist: 2.35 },
          { y: 8.35, count: 5, len: 0.78, width: 0.42, droop: 0.30, thick: 0.23, twist: 2.95 },
          { y: 9.20, count: 4, len: 0.50, width: 0.32, droop: 0.18, thick: 0.19, twist: 0.55 },
        ]
      : [
          { y: 2.25, count: 5, len: 2.52, width: 1.12, droop: 1.05, thick: 0.50, twist: 0.2 },
          { y: 4.55, count: 5, len: 1.95, width: 0.92, droop: 0.82, thick: 0.42, twist: 0.9 },
          { y: 6.80, count: 4, len: 1.32, width: 0.70, droop: 0.55, thick: 0.34, twist: 1.7 },
          { y: 8.65, count: 4, len: 0.74, width: 0.46, droop: 0.26, thick: 0.25, twist: 2.5 },
        ];

  for (let w = 0; w < whorls.length; w++) {
    const wh = whorls[w];
    const tHeight = (wh.y + 1.2) / 10.4;
    const bx = Math.sin(tHeight * Math.PI) * 0.08;
    const bz = -Math.sin(tHeight * Math.PI) * 0.05;

    for (let b = 0; b < wh.count; b++) {
      const angle = wh.twist + (b / wh.count) * Math.PI * 2 + rng.range(-0.18, 0.18);
      const dirX = Math.cos(angle);
      const dirZ = Math.sin(angle);
      const sideX = -dirZ;
      const sideZ = dirX;

      const bLen = wh.len * rng.range(0.84, 1.18);
      const bW = wh.width * rng.range(0.86, 1.14);
      const bDroop = wh.droop * rng.range(0.82, 1.22);
      const yRoot = wh.y + rng.range(-0.18, 0.18);

      const rootTop = pushVert(bx + dirX * 0.08, yRoot + wh.thick * 0.85, bz + dirZ * 0.08, 1, 0.38);
      const rootBot = pushVert(bx + dirX * 0.12, yRoot - wh.thick * 0.25, bz + dirZ * 0.12, 1, 0.32);

      const midDist = bLen * 0.54;
      const midY = yRoot - bDroop * 0.34;
      const midRidge = pushVert(bx + dirX * midDist, midY + wh.thick * 0.58, bz + dirZ * midDist, 1, 0.84);
      const midLeft = pushVert(
        bx + dirX * midDist + sideX * bW,
        midY - wh.thick * 0.12,
        bz + dirZ * midDist + sideZ * bW,
        1,
        0.78
      );
      const midRight = pushVert(
        bx + dirX * midDist - sideX * bW,
        midY - wh.thick * 0.12,
        bz + dirZ * midDist - sideZ * bW,
        1,
        0.78
      );
      const tipIdx = pushVert(bx + dirX * bLen, yRoot - bDroop, bz + dirZ * bLen, 1, 1.0);

      indices.push(rootTop, midLeft, midRidge);
      indices.push(rootTop, midRidge, midRight);
      indices.push(midRidge, midLeft, tipIdx);
      indices.push(midRidge, tipIdx, midRight);
      indices.push(rootBot, midRight, midLeft);
      indices.push(midLeft, midRight, tipIdx);
    }
  }

  // 3. Seamless snow-capped spire crown
  const spireApex = pushVert(rng.range(-0.05, 0.05), 10.9, rng.range(-0.05, 0.05), 1, 1.0);
  const spireBase = positions.length / 3;
  const spireSides = 5;
  for (let i = 0; i < spireSides; i++) {
    const a = (i / spireSides) * Math.PI * 2 + 0.3;
    const r = 0.44 * rng.range(0.85, 1.15);
    pushVert(Math.cos(a) * r, 8.95 + rng.range(-0.1, 0.1), Math.sin(a) * r, 1, 0.86);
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
 * Faceted stratified alpine granite rock outcrop.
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

  const faceted = base.index ? base.toNonIndexed() : base;
  faceted.computeVertexNormals();
  base.dispose();
  return faceted;
}

/**
 * Wooden kicker with continuous deck camber, a painted lip and timber side bracing.
 */
function buildKickerGeometry(): THREE.BufferGeometry {
  const parts: ColoredPart[] = [];
  const segsZ = 22;
  function deckPiece(width: number, thickness: number, x: number, top: number, u0: number, u1: number): THREE.BufferGeometry {
    const geo = new THREE.BoxGeometry(width, thickness, u1 - u0);
    geo.translate(x, top - thickness / 2, 0.5 - (u0 + u1) / 2);
    const pos = geo.attributes.position;
    for (let i = 0; i < pos.count; i++) {
      pos.setY(i, pos.getY(i) + kickerProfile(0.5 - pos.getZ(i)));
    }
    geo.computeVertexNormals();
    return geo;
  }

  // 1. Individual wooden transverse planks following the ramp curve
  for (let i = 0; i < segsZ; i++) {
    const u0 = i / segsZ;
    const u1 = (i + 1) / segsZ;
    const uMid = (u0 + u1) * 0.5;
    const plank = deckPiece(0.85, 0.06, 0, 0, u0 + 0.001, i === segsZ - 1 ? 1 : u1 - 0.001);

    // Worn alpine red takeoff zone + weathered white stripe + natural spruce timber
    const isWhiteBar = i === segsZ - 1 || i === segsZ - 5;
    const isLipRed = uMid > 0.78 && !isWhiteBar;
    const wear = 0.88 + 0.18 * Math.sin(i * 4.3);
    parts.push({
      geo: plank,
      r: isLipRed ? 0.86 : isWhiteBar ? 0.90 : 0.42 * wear,
      g: isLipRed ? 0.16 : isWhiteBar ? 0.91 : 0.29 * wear,
      b: isLipRed ? 0.10 : isWhiteBar ? 0.92 : 0.19 * wear,
    });
  }

  // 2. Side safety guide curbs & dark timber stringer walls
  for (let s = 0; s < 2; s++) {
    const side = SIDES[s];
    for (let i = 0; i < segsZ; i++) {
      const u0 = i / segsZ;
      const u1 = (i + 1) / segsZ;
      const curb = deckPiece(0.042, 0.105, side * 0.447, 0.033, u0, u1);
      parts.push({ geo: curb, r: 0.88, g: 0.22, b: 0.08 });
    }

    // Timber vertical support posts & side stringer planks
    const postUs = [0.35, 0.65, 0.94];
    for (let p = 0; p < postUs.length; p++) {
      const u = postUs[p];
      const yTop = kickerProfile(u);
      const h = yTop + 0.55;
      const post = new THREE.BoxGeometry(0.07, h, 0.06);
      post.translate(side * 0.47, yTop - h * 0.5, 0.5 - u);
      parts.push({ geo: post, r: 0.24, g: 0.16, b: 0.10 });
    }
    for (let i = 1; i < postUs.length; i++) {
      const u0 = postUs[i - 1];
      const u1 = postUs[i];
      const y0 = -0.12;
      const y1 = kickerProfile(u1) - 0.1;
      const brace = new THREE.BoxGeometry(0.037, 0.09, Math.hypot(u1 - u0, y1 - y0));
      brace.rotateX(Math.atan2(y1 - y0, u1 - u0));
      brace.translate(side * 0.45, (y0 + y1) / 2, 0.5 - (u0 + u1) / 2);
      parts.push({ geo: brace, r: 0.32, g: 0.22, b: 0.15 });
    }
  }

  // 3. Front vertical lip fascia board
  const lipFace = new THREE.BoxGeometry(0.91, 1.38, 0.018);
  lipFace.translate(0, 0.24, -0.49);
  parts.push({ geo: lipFace, r: 0.22, g: 0.15, b: 0.10 });

  return mergeColoredParts(parts);
}

function buildStreetLampGeometry(): THREE.BufferGeometry {
  const parts: ColoredPart[] = [];

  // Concrete base plinth (anchored -1.2m deep)
  const plinth = new THREE.CylinderGeometry(0.30, 0.36, 1.8, 8);
  plinth.translate(0, -0.3, 0);
  parts.push({ geo: plinth, r: 0.38, g: 0.41, b: 0.45 });

  // Tapered galvanized steel mast
  const mast = new THREE.CylinderGeometry(0.11, 0.22, 9.8, 8);
  mast.translate(0, 5.1, 0);
  parts.push({ geo: mast, r: 0.34, g: 0.38, b: 0.44 });

  // Angled outreach bracket arm extending +X over the piste
  const arm = new THREE.CylinderGeometry(0.075, 0.095, 2.75, 8);
  arm.rotateZ(-Math.PI * 0.44);
  arm.translate(1.28, 9.85, 0);
  parts.push({ geo: arm, r: 0.32, g: 0.36, b: 0.42 });

  // Support strut under arm
  const brace = new THREE.BoxGeometry(1.35, 0.08, 0.08);
  brace.rotateZ(0.42);
  brace.translate(0.58, 9.35, 0);
  parts.push({ geo: brace, r: 0.26, g: 0.30, b: 0.36 });

  // Floodlight luminaire cowl / aluminum housing at (2.55, 9.75, 0)
  const cowl = new THREE.BoxGeometry(0.82, 0.22, 1.15);
  cowl.rotateZ(-0.18);
  cowl.translate(2.55, 9.78, 0);
  parts.push({ geo: cowl, r: 0.18, g: 0.21, b: 0.26 });

  // Blazing HDR Emissive Warm-Gold LED Floodlight Lens Panel (caught cleanly by Selective Bloom!)
  const bulb = new THREE.BoxGeometry(0.68, 0.14, 0.96);
  bulb.rotateZ(-0.18);
  bulb.translate(2.55, 9.62, 0);
  parts.push({ geo: bulb, r: 1.0, g: 0.84, b: 0.56, emissive: 4.2 });

  return mergeColoredParts(parts);
}

/**
 * Alpine Timber Chalet with stone base, weathered log walls, steep overhanging snow-laden gable roof,
 * wooden balcony railing, stone chimney, and warm HDR glowing golden cottage windows!
 */
function buildChaletGeometry(): THREE.BufferGeometry {
  const parts: ColoredPart[] = [];

  // Stone masonry foundation (sunk -2.2m to hug steep mountain flanks cleanly!)
  const base = new THREE.BoxGeometry(7.6, 3.6, 9.2);
  base.translate(0, -0.4, 0);
  parts.push({ geo: base, r: 0.30, g: 0.32, b: 0.35 });

  // Main weathered spruce timber cabin body
  const cabin = new THREE.BoxGeometry(7.2, 3.8, 8.6);
  cabin.translate(0, 3.2, 0);
  parts.push({ geo: cabin, r: 0.34, g: 0.22, b: 0.14 });

  // Triangular timber front & back gable infill (prism built via 3-sided cylinder)
  const gable = new THREE.CylinderGeometry(4.1, 4.1, 8.5, 3, 1);
  gable.rotateX(Math.PI * 0.5);
  gable.rotateZ(Math.PI);
  gable.scale(0.95, 0.56, 1.0);
  gable.translate(0, 6.25, 0);
  parts.push({ geo: gable, r: 0.32, g: 0.20, b: 0.13 });

  // Steep overhanging pitched alpine roof planes (snow clings via N.y > 0.66 + snow cap slabs!)
  const roofL = new THREE.BoxGeometry(5.5, 0.32, 10.6);
  roofL.rotateZ(0.56);
  roofL.translate(-2.25, 6.45, 0);
  parts.push({ geo: roofL, r: 0.18, g: 0.14, b: 0.12 });

  const roofR = new THREE.BoxGeometry(5.5, 0.32, 10.6);
  roofR.rotateZ(-0.56);
  roofR.translate(2.25, 6.45, 0);
  parts.push({ geo: roofR, r: 0.18, g: 0.14, b: 0.12 });

  // Thick pristine snow blanket piled on chalet roof
  const snowL = new THREE.BoxGeometry(5.55, 0.34, 10.65);
  snowL.rotateZ(0.56);
  snowL.translate(-2.25, 6.72, 0);
  parts.push({ geo: snowL, r: 0.92, g: 0.96, b: 1.0 });

  const snowR = new THREE.BoxGeometry(5.55, 0.34, 10.65);
  snowR.rotateZ(-0.56);
  snowR.translate(2.25, 6.72, 0);
  parts.push({ geo: snowR, r: 0.92, g: 0.96, b: 1.0 });

  // Stone fireplace chimney poking through snowy roof
  const chimney = new THREE.BoxGeometry(0.95, 2.8, 0.95);
  chimney.translate(1.5, 7.6, -1.6);
  parts.push({ geo: chimney, r: 0.28, g: 0.30, b: 0.33 });

  // Front wooden balcony deck & balustrade
  const deck = new THREE.BoxGeometry(7.6, 0.24, 1.35);
  deck.translate(0, 3.65, 4.9);
  parts.push({ geo: deck, r: 0.28, g: 0.18, b: 0.11 });

  // Open timber balustrade with a broad snow-dusted handrail and individually visible posts.
  const handrail = new THREE.BoxGeometry(7.8, 0.16, 0.22);
  handrail.translate(0, 4.28, 5.5);
  parts.push({ geo: handrail, r: 0.34, g: 0.22, b: 0.14 });
  for (let i = 0; i < 7; i++) {
    const post = new THREE.BoxGeometry(0.16, 0.88, 0.18);
    post.translate(-3.55 + i * (7.1 / 6), 4.05, 5.5);
    parts.push({ geo: post, r: 0.38, g: 0.25, b: 0.16 });
  }
  for (let y = 3.90; y <= 4.16; y += 0.26) {
    const rail = new THREE.BoxGeometry(7.35, 0.10, 0.12);
    rail.translate(0, y, 5.5);
    parts.push({ geo: rail, r: 0.30, g: 0.19, b: 0.12 });
  }

  // Warm glowing HDR golden alpine windows on all 4 facades (glow beautifully in dusk, frost, & night!)
  const winGlow = 2.65;
  const winCoords: [number, number, number, number, number, number][] = [
    // Front facade (+Z)
    [-1.8, 2.7, 4.34, 1.25, 1.15, 0.12],
    [1.8, 2.7, 4.34, 1.25, 1.15, 0.12],
    [0.0, 4.6, 4.34, 1.55, 1.15, 0.12],
    // Side walls (+X / -X) facing the ski piste!
    [3.64, 2.7, -1.8, 0.12, 1.15, 1.45],
    [3.64, 2.7, 1.8, 0.12, 1.15, 1.45],
    [-3.64, 2.7, -1.8, 0.12, 1.15, 1.45],
    [-3.64, 2.7, 1.8, 0.12, 1.15, 1.45],
  ];

  for (let i = 0; i < winCoords.length; i++) {
    const [wx, wy, wz, sx, sy, sz] = winCoords[i];
    const win = new THREE.BoxGeometry(sx, sy, sz);
    win.translate(wx, wy, wz);
    parts.push({ geo: win, r: 1.0, g: 0.72, b: 0.32, emissive: winGlow });
  }

  return mergeColoredParts(parts);
}

/**
 * Alpine Turbine Snow Cannon mounted on galvanized steel sled frame with yellow/blue housing.
 */
function buildSnowCannonGeometry(): THREE.BufferGeometry {
  const parts: ColoredPart[] = [];

  // Steel base tripod/sled
  const sled = new THREE.BoxGeometry(1.75, 0.22, 1.95);
  sled.translate(0, 0.12, 0);
  parts.push({ geo: sled, r: 0.25, g: 0.29, b: 0.34 });

  // Support yoke posts
  const yokeL = new THREE.BoxGeometry(0.14, 1.45, 0.18);
  yokeL.translate(-0.62, 0.88, 0);
  parts.push({ geo: yokeL, r: 0.22, g: 0.26, b: 0.32 });

  const yokeR = new THREE.BoxGeometry(0.14, 1.45, 0.18);
  yokeR.translate(0.62, 0.88, 0);
  parts.push({ geo: yokeR, r: 0.22, g: 0.26, b: 0.32 });

  // Industrial yellow-amber turbine fan barrel aimed upward at 24 deg toward piste
  const barrel = new THREE.CylinderGeometry(0.56, 0.46, 1.75, 12);
  barrel.rotateX(Math.PI * 0.5 - 0.42);
  barrel.translate(0, 1.68, 0.15);
  parts.push({ geo: barrel, r: 0.94, g: 0.74, b: 0.10 });

  // Steel nozzle ring at front mouth
  const ring = new THREE.TorusGeometry(0.56, 0.065, 6, 14);
  ring.rotateX(-0.42);
  ring.translate(0, 2.02, 0.92);
  parts.push({ geo: ring, r: 0.75, g: 0.80, b: 0.86 });

  // Control box with subtle green/amber status indicator beacon
  const box = new THREE.BoxGeometry(0.48, 0.62, 0.36);
  box.translate(0, 0.68, -0.58);
  parts.push({ geo: box, r: 0.16, g: 0.34, b: 0.62 });

  const beacon = new THREE.SphereGeometry(0.11, 8, 6);
  beacon.translate(0, 2.38, -0.25);
  parts.push({ geo: beacon, r: 1.0, g: 0.55, b: 0.12, emissive: 2.2 });

  return mergeColoredParts(parts);
}

function buildMarkerPoleGeometry(): THREE.BufferGeometry {
  const pole = new THREE.CylinderGeometry(0.04, 0.048, 2.65, 6);
  pole.translate(0, 1.18, 0);
  return pole;
}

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
      const rt = r / (radRows - 1);
      const ridgeEnv = Math.pow(Math.sin(rt * Math.PI), 1.35);
      const radius = innerR + rt * (outerR - innerR);

      for (let i = 0; i <= ringSegs; i++) {
        const a = (i / ringSegs) * Math.PI * 2;
        const cosA = Math.cos(a);
        const sinA = Math.sin(a);

        const nx = cosA * noiseScale;
        const nz = sinA * noiseScale;
        const ridge = ridgedAlpineNoise(nx + rt * 1.4, nz + rt * 1.4, seed);
        const macroPass = 0.65 + 0.35 * Math.sin(a * 3.0 + layerVal * 1.7) * Math.cos(a * 2.0 - 0.5);

        const y =
          r === 0 || r === radRows - 1
            ? -170
            : -75 + (baseHeight + ridge * peakAmp * macroPass) * ridgeEnv;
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

  appendRangeRing(560, 760, 48, 125, 3.8, 3011, 0.0, 160, 9);
  appendRangeRing(880, 1240, 88, 225, 4.6, 7741, 1.0, 180, 10);

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  geo.setAttribute('aRangeLayer', new THREE.Float32BufferAttribute(layers, 1));
  geo.setIndex(indices);
  geo.computeVertexNormals();
  return geo;
}

/**
 * High-detail instanced Alpine Environment Manager with 2-level Spruce LOD, Night Piste
 * floodlight masts, volumetric cones, alpine chalets, snow cannons and soft shadows.
 */
export class AlpineEnvironment {
  public readonly group = new THREE.Group();
  public readonly activeObstacles: ObstacleCollider[] = [];

  private readonly spruceNearMesh: THREE.InstancedMesh;
  private readonly spruceFarMesh: THREE.InstancedMesh;
  private readonly rockMesh: THREE.InstancedMesh;
  private readonly aoMesh: THREE.InstancedMesh;
  public readonly treeShadows: TreeShadowMap;
  private readonly poleMesh: THREE.InstancedMesh;
  private readonly kickerMesh: THREE.InstancedMesh;
  private readonly chaletMesh: THREE.InstancedMesh;
  private readonly cannonMesh: THREE.InstancedMesh;
  private readonly lampMastMesh: THREE.InstancedMesh;
  private readonly lampConeMesh: THREE.InstancedMesh;
  private readonly peaksMesh: THREE.Mesh;
  private readonly finishArchGroup: THREE.Group;

  private lastCenterChunk = Number.NaN;
  private quality: GraphicsQuality = 'high';
  private baseTreesPerChunk = 56;
  private nearLodDist = 115;
  private castShadowsEnabled = true;

  // Strictly pre-allocated scratch objects (zero GC churn!)
  private readonly dummy = new THREE.Object3D();
  private readonly tmpNormal = new THREE.Vector3();
  private readonly tmpUp = new THREE.Vector3(0, 1, 0);
  private readonly tmpQuat = new THREE.Quaternion();
  private readonly tmpColor = new THREE.Color();
  private readonly prevNearMissed = new Set<number>();
  private readonly chunkRng = new SeededRng(1);

  constructor(atmo: AtmosphereUniforms) {
    // 1. 2-Level LOD Northern Spruces sharing 1 ShaderMaterial
    const spruceMat = createSpruceMaterial(atmo);
    this.spruceNearMesh = new THREE.InstancedMesh(
      buildSpruceGeometry('near'),
      spruceMat,
      MAX_SPRUCES_NEAR
    );
    this.spruceNearMesh.frustumCulled = false;
    this.spruceNearMesh.setColorAt(0, this.tmpColor.setHex(0xffffff));

    this.spruceFarMesh = new THREE.InstancedMesh(
      buildSpruceGeometry('far'),
      spruceMat,
      MAX_SPRUCES_FAR
    );
    this.spruceFarMesh.frustumCulled = false;
    this.spruceFarMesh.setColorAt(0, this.tmpColor.setHex(0xffffff));

    // 2. Stratified Alpine Granite Rocks
    const rockMat = createAlpineRockMaterial(atmo);
    this.rockMesh = new THREE.InstancedMesh(buildAlpineRockGeometry(), rockMat, MAX_ROCKS);
    this.rockMesh.frustumCulled = false;
    this.rockMesh.setColorAt(0, this.tmpColor.setHex(0xffffff));

    // 3. Ground Contact AO Discs
    const aoGeo = new THREE.PlaneGeometry(1, 1);
    aoGeo.rotateX(-Math.PI * 0.5);
    this.aoMesh = new THREE.InstancedMesh(aoGeo, createContactAoMaterial(atmo), MAX_AO);
    this.aoMesh.frustumCulled = false;
    this.aoMesh.renderOrder = 2;

    this.treeShadows = new TreeShadowMap(atmo);

    // 5. Orange Piste Marker Poles (вешки)
    this.poleMesh = new THREE.InstancedMesh(
      buildMarkerPoleGeometry(),
      createAlpinePropMaterial(atmo, {
        baseColor: new THREE.Color(0xff4a14),
        snowTop: 0.14,
        emissive: 0.06,
      }),
      MAX_POLES
    );
    this.poleMesh.frustumCulled = false;

    // 6. Shared material for kickers, chalets, cannons and floodlights
    const propEmissiveMat = createAlpinePropMaterial(atmo, {
      snowTop: 0.28,
      vertexColors: true,
      useEmissiveAttr: true,
    });

    // 7. Plank-Built Wooden Ski Kickers
    this.kickerMesh = new THREE.InstancedMesh(buildKickerGeometry(), propEmissiveMat, MAX_KICKERS);
    this.kickerMesh.frustumCulled = false;

    // 8. Alpine Timber Chalets with HDR Warm Glowing Windows
    this.chaletMesh = new THREE.InstancedMesh(buildChaletGeometry(), propEmissiveMat, MAX_CHALETS);
    this.chaletMesh.frustumCulled = false;

    // 9. Alpine Turbine Snow Cannons
    this.cannonMesh = new THREE.InstancedMesh(buildSnowCannonGeometry(), propEmissiveMat, MAX_CANNONS);
    this.cannonMesh.frustumCulled = false;

    // 10. Night Piste Floodlight Streetlamp Masts + Additive Volumetric Cones
    this.lampMastMesh = new THREE.InstancedMesh(
      buildStreetLampGeometry(),
      propEmissiveMat,
      MAX_LAMP_MASTS
    );
    this.lampMastMesh.frustumCulled = false;

    const coneHeight = 11.2;
    const coneGeo = new THREE.ConeGeometry(7.2, coneHeight, 20, 1, true);
    coneGeo.translate(0, -coneHeight * 0.5, 0);
    this.lampConeMesh = new THREE.InstancedMesh(
      coneGeo,
      createStreetLampConeMaterial(atmo),
      MAX_LAMP_MASTS
    );
    this.lampConeMesh.frustumCulled = false;
    this.lampConeMesh.renderOrder = 6;

    // 11. Two-Layer 360° Fractal Alpine Mountain Horizon
    this.peaksMesh = new THREE.Mesh(buildDistantPeaksGeometry(), createAlpinePeaksMaterial(atmo));
    this.peaksMesh.frustumCulled = false;

    // 12. Sprint 2500m Finish Gantry Arch
    this.finishArchGroup = this.buildFinishArch(atmo);

    this.group.add(
      this.peaksMesh,
      this.aoMesh,
      this.spruceNearMesh,
      this.spruceFarMesh,
      this.rockMesh,
      this.poleMesh,
      this.kickerMesh,
      this.chaletMesh,
      this.cannonMesh,
      this.lampMastMesh,
      this.lampConeMesh,
      this.finishArchGroup
    );
  }

  public setQuality(quality: GraphicsQuality, track?: AlpineTrack, camZ?: number): void {
    this.quality = quality;
    if (quality === 'ultra') {
      this.baseTreesPerChunk = 64;
      this.nearLodDist = 145;
      this.castShadowsEnabled = true;
    } else if (quality === 'high') {
      this.baseTreesPerChunk = 52;
      this.nearLodDist = 105;
      this.castShadowsEnabled = true;
    } else {
      this.baseTreesPerChunk = 34;
      this.nearLodDist = 72;
      this.castShadowsEnabled = false;
    }
    this.treeShadows.enabled.value = this.castShadowsEnabled;
    if (track !== undefined && camZ !== undefined) {
      this.lastCenterChunk = Number.NaN;
      this.rebuildWindow(track, Math.floor(-camZ / ENV_CHUNK_LEN), camZ);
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
      emissive: 0.3,
    });
    const beaconMat = createAlpinePropMaterial(atmo, {
      baseColor: new THREE.Color(0xffb454),
      snowTop: 0.0,
      emissive: 2.2,
    });

    const leftTower = new THREE.Mesh(new THREE.BoxGeometry(0.95, 11.2, 0.95), towerMat);
    leftTower.position.set(-14.5, 4.9, 0);
    const rightTower = new THREE.Mesh(new THREE.BoxGeometry(0.95, 11.2, 0.95), towerMat);
    rightTower.position.set(14.5, 4.9, 0);
    const crossBeam = new THREE.Mesh(new THREE.BoxGeometry(30.2, 1.95, 0.85), bannerMat);
    crossBeam.position.set(0, 9.8, 0);

    const leftBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.4, 10, 8), beaconMat);
    leftBeacon.position.set(-14.5, 10.8, 0);
    const rightBeacon = new THREE.Mesh(new THREE.SphereGeometry(0.4, 10, 8), beaconMat);
    rightBeacon.position.set(14.5, 10.8, 0);

    g.add(leftTower, rightTower, crossBeam, leftBeacon, rightBeacon);
    return g;
  }

  public reset(track: AlpineTrack, skierZ: number): void {
    this.lastCenterChunk = Number.NaN;
    const isSprint = track.config.mode === 'sprint';
    this.finishArchGroup.visible = isSprint;
    if (isSprint) {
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
    this.peaksMesh.position.set(camX, camY - 26.0, camZ);

    const centerChunk = Math.floor(-camZ / ENV_CHUNK_LEN);
    if (centerChunk === this.lastCenterChunk) return;
    this.lastCenterChunk = centerChunk;

    this.rebuildWindow(track, centerChunk, camZ);
  }

  private rebuildWindow(track: AlpineTrack, centerChunk: number, camZ: number): void {
    let spruceNearCount = 0;
    let spruceFarCount = 0;
    this.treeShadows.clear();
    let rockCount = 0;
    let aoCount = 0;
    let poleCount = 0;
    let kickerCount = 0;
    let chaletCount = 0;
    let cannonCount = 0;
    let lampCount = 0;

    const cfg = track.config;
    const isSprint = cfg.mode === 'sprint';

    this.prevNearMissed.clear();
    for (let i = 0; i < this.activeObstacles.length; i++) {
      if (this.activeObstacles[i].nearMissed) {
        this.prevNearMissed.add(this.activeObstacles[i].id);
      }
    }
    this.activeObstacles.length = 0;

    const startChunk = Math.max(-1, centerChunk - CHUNKS_BEHIND);
    const endChunk = centerChunk + CHUNKS_AHEAD;
    const zMin = -(endChunk + 1) * ENV_CHUNK_LEN;
    const zMax = -startChunk * ENV_CHUNK_LEN + 24;

    // 1. Track 2 (NIGHT PISTE // ФОНАРИ): Place tall illuminated streetlamp masts + volumetric cones!
    if (cfg.hasStreetLamps) {
      const firstLampIdx = Math.max(0, Math.floor(-zMax / LAMP_SPACING_M));
      const lastLampIdx = Math.ceil(-zMin / LAMP_SPACING_M);
      for (let idx = firstLampIdx; idx <= lastLampIdx && lampCount < MAX_LAMP_MASTS; idx++) {
        const lz = -(idx * LAMP_SPACING_M + 14);
        if (lz > 8) continue;
        if (isSprint && Math.abs(lz + SPRINT_DISTANCE_M) < 22) continue;

        const side = idx % 2 === 0 ? -1 : 1;
        const cx = track.getCenterX(lz);
        const hw = track.getGroomHalfWidth(lz);
        const poleX = cx + side * (hw + 1.45);
        const groundY = track.getBaseHeight(poleX, lz);

        // Outreach arm extends +X in local space: side=-1 points inward (+X, rotY=0); side=+1 points inward (-X, rotY=PI)
        this.dummy.position.set(poleX, groundY, lz);
        this.dummy.rotation.set(0, side < 0 ? 0 : Math.PI, 0);
        this.dummy.scale.set(1, 1, 1);
        this.dummy.updateMatrix();
        this.lampMastMesh.setMatrixAt(lampCount, this.dummy.matrix);

        // Volumetric golden light cone hanging directly from luminaire lens at bulbX
        const bulbX = poleX - side * 2.55;
        this.dummy.position.set(bulbX, groundY + 9.55, lz);
        this.dummy.rotation.set(0, 0, side < 0 ? 0.14 : -0.14);
        this.dummy.scale.set(1, 1, 1);
        this.dummy.updateMatrix();
        this.lampConeMesh.setMatrixAt(lampCount, this.dummy.matrix);
        lampCount++;

        if (aoCount < MAX_AO) {
          this.placeContactAo(track, poleX, groundY, lz, 2.2, aoCount++);
        }

        const lampObsId = 900000 + idx;
        this.activeObstacles.push({
          id: lampObsId,
          kind: 'lamp',
          x: poleX,
          y: groundY,
          z: lz,
          radius: 0.36,
          height: 9.8,
          nearMissed: this.prevNearMissed.has(lampObsId),
        });
      }
    }

    // 2. Wooden Ski Jump Kickers + Ground AO
    const minKickerChunk = Math.max(1, Math.floor((startChunk * ENV_CHUNK_LEN) / 110) - 1);
    const maxKickerChunk = Math.ceil(((endChunk + 1) * ENV_CHUNK_LEN) / 110) + 1;
    for (let kc = minKickerChunk; kc <= maxKickerChunk && kickerCount < MAX_KICKERS; kc++) {
      const k = track.getKickerForChunk(kc);
      if (!k) continue;
      if (k.z > zMax + 10 || k.z < zMin - 20) continue;

      const ky = track.getBaseHeight(k.x, k.z);
      track.getBaseNormal(k.x, k.z, this.tmpNormal);
      const half = k.length / 2;
      const startY = track.getBaseHeight(k.x, k.z + half);
      const lipY = track.getBaseHeight(k.x, k.z - half);
      // Shear the deck onto the slope while keeping the collision footprint in XZ.
      this.dummy.matrix.set(
        k.width, 0, 0, k.x,
        -this.tmpNormal.x / this.tmpNormal.y * k.width, k.height, startY - lipY, (startY + lipY) * 0.5,
        0, 0, k.length, k.z,
        0, 0, 0, 1
      );
      this.kickerMesh.setMatrixAt(kickerCount++, this.dummy.matrix);

      if (aoCount < MAX_AO) {
        this.placeContactAo(
          track,
          k.x,
          ky,
          k.z - k.length * 0.2,
          Math.max(k.width, k.length) * 1.15,
          aoCount++
        );
      }
    }

    // 3. Per-chunk alpine environment generation
    const rng = this.chunkRng;

    for (let c = startChunk; c <= endChunk; c++) {
      const zStart = -c * ENV_CHUNK_LEN;
      const chunkSeed = (track.seed ^ Math.imul(c + 97, 1597334677)) >>> 0;
      rng.reseed(chunkSeed);

      const biome = track.getBiomeAt(zStart - ENV_CHUNK_LEN * 0.5);

      // Piste orange marker poles (вешки) every ~16m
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

      // Scenic Alpine Timber Chalets with Warm Glowing Windows every 3 chunks (~144m)
      if (cfg.hasChalets && c >= 1 && c % 3 === 1 && chaletCount < MAX_CHALETS) {
        const chZ = zStart - rng.range(12, 36);
        if (!isSprint || Math.abs(chZ + SPRINT_DISTANCE_M) > 35) {
          const side = (c & 1) === 0 ? -1 : 1;
          const cx = track.getCenterX(chZ);
          const hw = track.getGroomHalfWidth(chZ);
          // Keep chalets just beyond the piste shoulder so the lit facades read clearly in the downhill view.
          const chX = cx + side * (hw + rng.range(9.5, 12.0));
          const chY = track.getBaseHeight(chX, chZ);

          this.dummy.position.set(chX, chY - 0.35, chZ);
          this.dummy.rotation.set(0, side > 0 ? -Math.PI * 0.44 : Math.PI * 0.44, 0);
          const chScale = rng.range(0.92, 1.16);
          this.dummy.scale.set(chScale, chScale, chScale);
          this.dummy.updateMatrix();
          this.chaletMesh.setMatrixAt(chaletCount++, this.dummy.matrix);

          if (aoCount < MAX_AO) {
            this.placeContactAo(track, chX, chY, chZ, 12.0 * chScale, aoCount++);
          }

          const chId = c * 10000 + 888;
          this.activeObstacles.push({
            id: chId,
            kind: 'chalet',
            x: chX,
            y: chY,
            z: chZ,
            radius: 4.1 * chScale,
            height: 7.5 * chScale,
            nearMissed: this.prevNearMissed.has(chId),
          });
        }
      }

      // Alpine Snow Cannons perched on resort shoulders every 3 chunks
      if (cfg.hasSnowCannons && c >= 1 && c % 3 === 2 && cannonCount < MAX_CANNONS) {
        const cnZ = zStart - rng.range(14, 34);
        const side = (c % 6 === 2) ? 1 : -1;
        const cx = track.getCenterX(cnZ);
        const hw = track.getGroomHalfWidth(cnZ);
        const cnX = cx + side * (hw + 2.8);
        const cnY = track.getBaseHeight(cnX, cnZ);

        this.dummy.position.set(cnX, cnY, cnZ);
        // Aim turbine nozzle diagonally back across the ski piste
        this.dummy.rotation.set(0, side > 0 ? -Math.PI * 0.65 : Math.PI * 0.65, 0);
        this.dummy.scale.set(1, 1, 1);
        this.dummy.updateMatrix();
        this.cannonMesh.setMatrixAt(cannonCount++, this.dummy.matrix);

        if (aoCount < MAX_AO) {
          this.placeContactAo(track, cnX, cnY, cnZ, 2.8, aoCount++);
        }

        const cnId = c * 10000 + 777;
        this.activeObstacles.push({
          id: cnId,
          kind: 'cannon',
          x: cnX,
          y: cnY,
          z: cnZ,
          radius: 0.95,
          height: 2.3,
          nearMissed: this.prevNearMissed.has(cnId),
        });
      }

      // 2-Level LOD Boreal Spruce Forest
      let chunkTreeTarget = this.baseTreesPerChunk;
      let gladeCount = cfg.gladeTreeCount;
      if (cfg.dynamicBiomes) {
        if (biome === 'timber') {
          chunkTreeTarget = Math.round(this.baseTreesPerChunk * 1.15);
          gladeCount = 11;
        } else if (biome === 'powder_bowl') {
          gladeCount = 4;
        }
      }

      for (let i = 0; i < chunkTreeTarget; i++) {
        const tz = zStart - rng.range(0, ENV_CHUNK_LEN);
        if (tz > 14) continue;
        if (isSprint && Math.abs(tz + SPRINT_DISTANCE_M) < 28) continue;

        const cx = track.getCenterX(tz);
        const hw = track.getGroomHalfWidth(tz);

        let lateral: number;
        let isHazardTree = false;
        if (i < gladeCount && c >= 1) {
          const side = rng.next() < 0.5 ? -1 : 1;
          lateral = side * rng.range(hw * 0.66, hw + 4.8);
          isHazardTree = true;
        } else if (i < gladeCount + 18) {
          const side = rng.next() < 0.5 ? -1 : 1;
          lateral = side * rng.range(hw + 2.4, hw + 17.5);
          isHazardTree = true;
        } else {
          const side = rng.next() < 0.5 ? -1 : 1;
          lateral = side * rng.range(hw + 16.5, hw + 76.0);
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

        const shade = rng.range(0.70, 1.26);
        const blueShift = rng.range(0.90, 1.18);
        this.tmpColor.setRGB(shade * 0.90, shade * 1.04, shade * blueShift);

        // Distance-based 2-level LOD assignment (High 7-whorl near vs Lean 4-whorl far!)
        const distAhead = Math.abs(tz - camZ);
        const isNear = distAhead < this.nearLodDist && Math.abs(lateral) < hw + 36;
        if (isNear && spruceNearCount < MAX_SPRUCES_NEAR) {
          this.spruceNearMesh.setMatrixAt(spruceNearCount, this.dummy.matrix);
          this.spruceNearMesh.setColorAt(spruceNearCount, this.tmpColor);
          spruceNearCount++;
        } else if (spruceFarCount < MAX_SPRUCES_FAR) {
          this.spruceFarMesh.setMatrixAt(spruceFarCount, this.dummy.matrix);
          this.spruceFarMesh.setColorAt(spruceFarCount, this.tmpColor);
          spruceFarCount++;
        } else {
          continue;
        }

        if (aoCount < MAX_AO && Math.abs(lateral) < hw + 42) {
          this.placeContactAo(track, tx, ty, tz, 5.4 * scaleXZ, aoCount++);
        }

        if (
          this.castShadowsEnabled &&
          this.treeShadows.count < MAX_CAST_SHADOWS &&
          Math.abs(lateral) < hw + 26 &&
          distAhead < 195
        ) {
          this.treeShadows.add(tx, tz, scale);
        }

        if (isHazardTree && Math.abs(lateral) < hw + 25) {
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

      // Stratified Alpine Granite Rocks (denser in Endless couloir biome)
      const rockMult = cfg.dynamicBiomes && biome === 'couloir' ? 1.85 : cfg.rockDensity;
      const rocksPerChunk = Math.round(11 * rockMult);
      for (let i = 0; i < rocksPerChunk && rockCount < MAX_ROCKS; i++) {
        const rz = zStart - rng.range(0, ENV_CHUNK_LEN);
        if (rz > 8) continue;
        if (isSprint && Math.abs(rz + SPRINT_DISTANCE_M) < 28) continue;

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
    this.spruceNearMesh.count = spruceNearCount;
    this.spruceNearMesh.instanceMatrix.needsUpdate = true;
    if (this.spruceNearMesh.instanceColor) this.spruceNearMesh.instanceColor.needsUpdate = true;

    this.spruceFarMesh.count = spruceFarCount;
    this.spruceFarMesh.instanceMatrix.needsUpdate = true;
    if (this.spruceFarMesh.instanceColor) this.spruceFarMesh.instanceColor.needsUpdate = true;

    this.rockMesh.count = rockCount;
    this.rockMesh.instanceMatrix.needsUpdate = true;
    if (this.rockMesh.instanceColor) this.rockMesh.instanceColor.needsUpdate = true;

    this.aoMesh.count = aoCount;
    this.aoMesh.instanceMatrix.needsUpdate = true;


    this.poleMesh.count = poleCount;
    this.poleMesh.instanceMatrix.needsUpdate = true;

    this.kickerMesh.count = kickerCount;
    this.kickerMesh.instanceMatrix.needsUpdate = true;

    this.chaletMesh.count = chaletCount;
    this.chaletMesh.instanceMatrix.needsUpdate = true;

    this.cannonMesh.count = cannonCount;
    this.cannonMesh.instanceMatrix.needsUpdate = true;

    this.lampMastMesh.count = lampCount;
    this.lampMastMesh.instanceMatrix.needsUpdate = true;

    this.lampConeMesh.count = this.quality === 'performance' ? 0 : lampCount;
    this.lampConeMesh.instanceMatrix.needsUpdate = true;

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
      x + this.tmpNormal.x * 0.14,
      y + this.tmpNormal.y * 0.14,
      z + this.tmpNormal.z * 0.14
    );
    this.dummy.quaternion.copy(this.tmpQuat);
    this.dummy.scale.set(diameter, 1, diameter);
    this.dummy.updateMatrix();
    this.aoMesh.setMatrixAt(index, this.dummy.matrix);
  }

  public dispose(): void {
    this.treeShadows.texture.dispose();
    const disposedMats = new Set<THREE.Material>();
    this.group.traverse((obj) => {
      if (obj instanceof THREE.Mesh || obj instanceof THREE.Line) {
        obj.geometry.dispose();
        const mats = Array.isArray(obj.material) ? obj.material : [obj.material];
        for (let i = 0; i < mats.length; i++) {
          if (!disposedMats.has(mats[i])) {
            mats[i].dispose();
            disposedMats.add(mats[i]);
          }
        }
      }
    });
  }
}
