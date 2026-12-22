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
  createCastShadowMaterial,
  createContactAoMaterial,
  createSpruceMaterial,
  createStreetLampConeMaterial,
} from '../shaders/foliage';
import { AtmosphereUniforms } from './atmosphere';
import { AlpineTrack, LAMP_SPACING_M } from './track';

const ENV_CHUNK_LEN = 48;
const CHUNKS_BEHIND = 1;
const CHUNKS_AHEAD = 6; // ~290m visible valley

const MAX_SPRUCES_NEAR = 280;
const MAX_SPRUCES_FAR = 360;
const MAX_CAST_SHADOWS = 300;
const MAX_ROCKS = 120;
const MAX_AO = 760;
const MAX_POLES = 180;
const MAX_PYLONS = 16;
const MAX_KICKERS = 6;
const MAX_CHALETS = 12;
const MAX_NETS = 36;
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

  const faceted = base.toNonIndexed();
  faceted.computeVertexNormals();
  base.dispose();
  return faceted;
}

/**
 * Wooden alpine ski-jump kicker built from individual sculpted plank steps, weathered
 * red/white takeoff markings, orange safety rails, and timber cross-braced side structure.
 */
function buildKickerGeometry(): THREE.BufferGeometry {
  const parts: ColoredPart[] = [];
  const segsZ = 14;

  // 1. Individual wooden transverse planks following the ramp curve
  for (let i = 0; i < segsZ; i++) {
    const u0 = i / segsZ;
    const u1 = (i + 1) / segsZ;
    const uMid = (u0 + u1) * 0.5;
    const zMid = 0.5 - uMid;
    const y0 = u0 * u0 * (1.35 - 0.35 * u0);
    const y1 = u1 * u1 * (1.35 - 0.35 * u1);
    const yMid = (y0 + y1) * 0.5;
    const slopeAngle = Math.atan2(y1 - y0, u1 - u0);
    const plankLen = Math.hypot(u1 - u0, y1 - y0) * 0.93;

    const plank = new THREE.BoxGeometry(0.94, 0.048, plankLen);
    plank.rotateX(slopeAngle);
    plank.translate(0, yMid - 0.02, zMid);

    // Worn alpine red takeoff zone + weathered white stripe + natural spruce timber
    const isLipRed = uMid > 0.78;
    const isWhiteBar = uMid > 0.58 && uMid <= 0.78 && i % 2 === 0;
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
      const uMid = (u0 + u1) * 0.5;
      const yMid = uMid * uMid * (1.35 - 0.35 * uMid);
      const zMid = 0.5 - uMid;
      const slopeAngle = Math.atan2(
        u1 * u1 * (1.35 - 0.35 * u1) - u0 * u0 * (1.35 - 0.35 * u0),
        u1 - u0
      );

      // Raised red-orange guide curb along deck edge
      const curb = new THREE.BoxGeometry(0.055, 0.095, 1.02 / segsZ);
      curb.rotateX(slopeAngle);
      curb.translate(side * 0.49, yMid + 0.03, zMid);
      parts.push({ geo: curb, r: 0.92, g: 0.24, b: 0.09 });
    }

    // Timber vertical support posts & side stringer planks
    const postUs = [0.35, 0.65, 0.94];
    for (let p = 0; p < postUs.length; p++) {
      const u = postUs[p];
      const yTop = u * u * (1.35 - 0.35 * u);
      const h = yTop + 0.55;
      const post = new THREE.BoxGeometry(0.07, h, 0.06);
      post.translate(side * 0.47, yTop - h * 0.5, 0.5 - u);
      parts.push({ geo: post, r: 0.24, g: 0.16, b: 0.10 });
    }
  }

  // 3. Front vertical lip fascia board
  const lipFace = new THREE.BoxGeometry(0.98, 1.48, 0.05);
  lipFace.translate(0, 0.25, -0.49);
  parts.push({ geo: lipFace, r: 0.22, g: 0.15, b: 0.10 });

  return mergeColoredParts(parts);
}

/**
 * Detailed Steel Alpine Ski-Lift T-Pylon with lattice crossarm braces & 8 visible sheave roller wheels!
 */
function buildLiftPylonGeometry(): THREE.BufferGeometry {
  const parts: ColoredPart[] = [];

  const steelR = 0.24;
  const steelG = 0.30;
  const steelB = 0.38;

  const tower = new THREE.CylinderGeometry(0.30, 0.58, 17.5, 8);
  tower.translate(0, 7.6, 0);
  parts.push({ geo: tower, r: steelR, g: steelG, b: steelB });

  // Maintenance ladder rail along tower
  const ladder = new THREE.BoxGeometry(0.28, 15.0, 0.08);
  ladder.translate(0, 7.2, 0.48);
  parts.push({ geo: ladder, r: 0.18, g: 0.22, b: 0.28 });

  // Main T-crossarm + diagonal support struts
  const crossArm = new THREE.BoxGeometry(7.8, 0.44, 0.52);
  crossArm.translate(0, 15.8, 0);
  parts.push({ geo: crossArm, r: steelR, g: steelG, b: steelB });

  const strutL = new THREE.BoxGeometry(2.7, 0.24, 0.24);
  strutL.rotateZ(0.45);
  strutL.translate(-1.45, 14.9, 0);
  parts.push({ geo: strutL, r: steelR, g: steelG, b: steelB });

  const strutR = new THREE.BoxGeometry(2.7, 0.24, 0.24);
  strutR.rotateZ(-0.45);
  strutR.translate(1.45, 14.9, 0);
  parts.push({ geo: strutR, r: steelR, g: steelG, b: steelB });

  // Dual sheave beam assemblies with 4 individual rubber-rimmed cable rollers per side!
  for (let s = 0; s < 2; s++) {
    const side = SIDES[s];
    const beam = new THREE.BoxGeometry(0.42, 0.34, 2.75);
    beam.translate(side * 3.55, 15.35, 0);
    parts.push({ geo: beam, r: 0.30, g: 0.35, b: 0.42 });

    for (let w = 0; w < 4; w++) {
      const wz = -0.96 + w * 0.64;
      const wheel = new THREE.CylinderGeometry(0.24, 0.24, 0.12, 10);
      wheel.rotateZ(Math.PI * 0.5);
      wheel.translate(side * 3.55, 15.05, wz);
      parts.push({ geo: wheel, r: 0.12, g: 0.14, b: 0.18 });
    }
  }

  return mergeColoredParts(parts);
}

/**
 * Tall Resort Night-Piste Floodlight Streetlamp Mast (10.2m galvanized steel pole,
 * curved luminaire outreach arm reaching 2.55m toward piste, hood housing, and
 * blazing HDR warm-white LED bulb panel caught by Bloom!).
 * Anchor origin at mast base (0, 0, 0); outreach arm points along +X (rotateY PI for right side!).
 */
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

/**
 * Orange Alpine B-Net Safety Fence segment (6m wide x 2.1m tall mesh screen + 3 flexible poles).
 * Mesh panel uses uv.y in [0..0.96] for grid discard; support poles set uv.y = 1.0 so they stay solid!
 */
function buildSafetyNetGeometry(): THREE.BufferGeometry {
  const parts: ColoredPart[] = [];

  const screen = new THREE.PlaneGeometry(6.2, 1.95, 1, 1);
  screen.translate(0, 1.15, 0);
  const uv = screen.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    uv.setY(i, uv.getY(i) * 0.95);
  }
  parts.push({ geo: screen, r: 1.0, g: 0.32, b: 0.06 });

  const poleXs = [-3.05, 0.0, 3.05];
  for (let p = 0; p < poleXs.length; p++) {
    const pole = new THREE.CylinderGeometry(0.042, 0.048, 2.45, 6);
    pole.translate(poleXs[p], 1.1, 0);
    const pUv = pole.attributes.uv;
    for (let i = 0; i < pUv.count; i++) {
      pUv.setY(i, 1.0); // >0.98 keeps pole fully opaque!
    }
    parts.push({ geo: pole, r: 0.16, g: 0.19, b: 0.24 });
  }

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
 * floodlight masts + volumetric cones, alpine timber chalets, orange B-Net safety fences,
 * snow cannons, detailed ski-lift pylons with roller wheels, Ground AO, cast shadows,
 * zero runtime allocations, and full GPU disposal.
 */
export class AlpineEnvironment {
  public readonly group = new THREE.Group();
  public readonly activeObstacles: ObstacleCollider[] = [];

  private readonly spruceNearMesh: THREE.InstancedMesh;
  private readonly spruceFarMesh: THREE.InstancedMesh;
  private readonly rockMesh: THREE.InstancedMesh;
  private readonly aoMesh: THREE.InstancedMesh;
  private readonly castShadowMesh: THREE.InstancedMesh;
  private readonly poleMesh: THREE.InstancedMesh;
  private readonly pylonMesh: THREE.InstancedMesh;
  private readonly kickerMesh: THREE.InstancedMesh;
  private readonly chaletMesh: THREE.InstancedMesh;
  private readonly safetyNetMesh: THREE.InstancedMesh;
  private readonly cannonMesh: THREE.InstancedMesh;
  private readonly lampMastMesh: THREE.InstancedMesh;
  private readonly lampConeMesh: THREE.InstancedMesh;
  private readonly peaksMesh: THREE.Mesh;
  private readonly liftCableLine: THREE.Line;
  private readonly liftCableAttr: THREE.BufferAttribute;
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
  private readonly tmpMat4 = new THREE.Matrix4();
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

    // 4. Long Directional Cast Conifer Shadows
    const shadowGeo = new THREE.PlaneGeometry(1, 1, 1, 1);
    shadowGeo.rotateX(-Math.PI * 0.5);
    shadowGeo.translate(0, 0, 0.5);
    const sUv = shadowGeo.attributes.uv;
    const sPos = shadowGeo.attributes.position;
    for (let i = 0; i < sPos.count; i++) {
      sUv.setXY(i, sPos.getX(i) + 0.5, sPos.getZ(i));
    }
    this.castShadowMesh = new THREE.InstancedMesh(
      shadowGeo,
      createCastShadowMaterial(atmo),
      MAX_CAST_SHADOWS
    );
    this.castShadowMesh.frustumCulled = false;
    this.castShadowMesh.renderOrder = 1;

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

    // 6. Detailed Ski-Lift Pylons (with 8 roller wheels!) & Fog-Faded Steel Cable
    const propEmissiveMat = createAlpinePropMaterial(atmo, {
      baseColor: new THREE.Color(0xffffff),
      snowTop: 0.28,
      vertexColors: true,
      useEmissiveAttr: true,
    });

    this.pylonMesh = new THREE.InstancedMesh(buildLiftPylonGeometry(), propEmissiveMat, MAX_PYLONS);
    this.pylonMesh.frustumCulled = false;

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

    // 7. Plank-Built Wooden Ski Kickers (sharing propEmissiveMat!)
    this.kickerMesh = new THREE.InstancedMesh(buildKickerGeometry(), propEmissiveMat, MAX_KICKERS);
    this.kickerMesh.frustumCulled = false;

    // 8. Alpine Timber Chalets with HDR Warm Glowing Windows
    this.chaletMesh = new THREE.InstancedMesh(buildChaletGeometry(), propEmissiveMat, MAX_CHALETS);
    this.chaletMesh.frustumCulled = false;

    // 9. Alpine Turbine Snow Cannons
    this.cannonMesh = new THREE.InstancedMesh(buildSnowCannonGeometry(), propEmissiveMat, MAX_CANNONS);
    this.cannonMesh.frustumCulled = false;

    // 10. Orange B-Net Safety Fences on Sharp Outer Curves
    const netMat = createAlpinePropMaterial(atmo, {
      baseColor: new THREE.Color(0xffffff),
      snowTop: 0.08,
      emissive: 0.22,
      vertexColors: true,
      alphaGrid: true,
      doubleSide: true,
    });
    this.safetyNetMesh = new THREE.InstancedMesh(buildSafetyNetGeometry(), netMat, MAX_NETS);
    this.safetyNetMesh.frustumCulled = false;

    // 11. Night Piste Floodlight Streetlamp Masts + Additive Volumetric Cones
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

    // 12. Two-Layer 360° Fractal Alpine Mountain Horizon
    this.peaksMesh = new THREE.Mesh(buildDistantPeaksGeometry(), createAlpinePeaksMaterial(atmo));
    this.peaksMesh.frustumCulled = false;

    // 13. Sprint 2500m Finish Gantry Arch
    this.finishArchGroup = this.buildFinishArch(atmo);

    this.group.add(
      this.peaksMesh,
      this.castShadowMesh,
      this.aoMesh,
      this.spruceNearMesh,
      this.spruceFarMesh,
      this.rockMesh,
      this.poleMesh,
      this.pylonMesh,
      this.liftCableLine,
      this.kickerMesh,
      this.chaletMesh,
      this.cannonMesh,
      this.safetyNetMesh,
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
    this.castShadowMesh.visible = this.castShadowsEnabled;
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
    let castShadowCount = 0;
    let rockCount = 0;
    let aoCount = 0;
    let poleCount = 0;
    let pylonCount = 0;
    let kickerCount = 0;
    let chaletCount = 0;
    let netCount = 0;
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
      this.tmpQuat.setFromUnitVectors(this.tmpUp, this.tmpNormal);

      this.dummy.position.set(k.x, ky - 0.04, k.z);
      this.dummy.quaternion.copy(this.tmpQuat);
      this.dummy.scale.set(k.width, k.height, k.length);
      this.dummy.updateMatrix();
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

    // 3. Per-chunk alpine environment generation (2-LOD spruces, rocks, chalets, B-Nets, snow cannons, lift pylons)
    const cableArr = this.liftCableAttr.array as Float32Array;
    let cablePts = 0;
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

      // Orange B-Net Safety Fences curving along sharp outer piste turns!
      if (cfg.hasSafetyNets && c >= 1 && netCount + 3 < MAX_NETS) {
        const zMid = zStart - ENV_CHUNK_LEN * 0.5;
        const curv = track.getCurvature(zMid);
        if (Math.abs(curv) > 0.0022) {
          // Outer edge of the turn receives 4 continuous 6m B-Net safety fence segments!
          const outerSide = curv > 0 ? -1 : 1;
          for (let n = 0; n < 4 && netCount < MAX_NETS; n++) {
            const nz = zStart - 8 - n * 6.4;
            if (nz > 6) continue;
            const cx = track.getCenterX(nz);
            const hw = track.getGroomHalfWidth(nz);
            const slope = track.getCenterSlope(nz);
            const nx = cx + outerSide * (hw + 1.05);
            const ny = track.getBaseHeight(nx, nz);

            this.dummy.position.set(nx, ny - 0.15, nz);
            // Align fence panel along track tangent (PlaneGeometry width runs along X -> rotate ~PI/2)
            this.dummy.rotation.set(0, Math.atan2(-slope, 1) + Math.PI * 0.5, 0);
            this.dummy.scale.set(1, 1, 1);
            this.dummy.updateMatrix();
            this.safetyNetMesh.setMatrixAt(netCount++, this.dummy.matrix);
          }
        }
      }

      // Steel Ski-Lift Pylons with 8 roller wheels every 2 chunks (~96m) on left flank
      if (c >= 0 && c % 2 === 0 && pylonCount < MAX_PYLONS) {
        const lz = zStart - ENV_CHUNK_LEN * 0.5;
        const cx = track.getCenterX(lz);
        const hw = track.getGroomHalfWidth(lz);
        const lx = cx - (hw + 13.0);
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
        cableArr[cablePtr] = lx + 3.55;
        cableArr[cablePtr + 1] = ly + 15.1;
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
          castShadowCount < MAX_CAST_SHADOWS &&
          Math.abs(lateral) < hw + 26 &&
          distAhead < 195
        ) {
          this.placeCastShadow(track, tx, ty, tz, scale, castShadowCount++);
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

    this.castShadowMesh.count = this.castShadowsEnabled ? castShadowCount : 0;
    this.castShadowMesh.instanceMatrix.needsUpdate = true;

    this.poleMesh.count = poleCount;
    this.poleMesh.instanceMatrix.needsUpdate = true;

    this.pylonMesh.count = pylonCount;
    this.pylonMesh.instanceMatrix.needsUpdate = true;

    this.kickerMesh.count = kickerCount;
    this.kickerMesh.instanceMatrix.needsUpdate = true;

    this.chaletMesh.count = chaletCount;
    this.chaletMesh.instanceMatrix.needsUpdate = true;

    this.safetyNetMesh.count = netCount;
    this.safetyNetMesh.instanceMatrix.needsUpdate = true;

    this.cannonMesh.count = cannonCount;
    this.cannonMesh.instanceMatrix.needsUpdate = true;

    this.lampMastMesh.count = lampCount;
    this.lampMastMesh.instanceMatrix.needsUpdate = true;

    this.lampConeMesh.count = this.quality === 'performance' ? 0 : lampCount;
    this.lampConeMesh.instanceMatrix.needsUpdate = true;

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
      x + this.tmpNormal.x * 0.14,
      y + this.tmpNormal.y * 0.14,
      z + this.tmpNormal.z * 0.14
    );
    this.dummy.quaternion.copy(this.tmpQuat);
    this.dummy.scale.set(diameter, 1, diameter);
    this.dummy.updateMatrix();
    this.aoMesh.setMatrixAt(index, this.dummy.matrix);
  }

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
    e[0] = scale;
    e[1] = 0;
    e[2] = 0;
    e[3] = 0;
    e[4] = this.tmpNormal.x;
    e[5] = this.tmpNormal.y;
    e[6] = this.tmpNormal.z;
    e[7] = 0;
    e[8] = 0;
    e[9] = 0;
    e[10] = 1;
    e[11] = 0;
    e[12] = x;
    e[13] = y;
    e[14] = z;
    e[15] = 1;

    this.castShadowMesh.setMatrixAt(index, this.tmpMat4);
  }

  public dispose(): void {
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
