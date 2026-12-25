import * as THREE from 'three';
import { clamp, SeededRng, smoothstep, valueNoise2D } from '../core/rng';
import { KickerFeature, MAX_ACTIVE_LAMPS, TrackId } from '../core/types';
import { TRACK_CONFIGS, TrackConfig } from './tracks';

const CHUNK_LEN = 110; // meters per deterministic kicker chunk
export const LAMP_SPACING_M = 34; // meters between alternating floodlight streetlamp masts on Night Piste

export type EndlessBiome = 'timber' | 'couloir' | 'powder_bowl' | 'kicker_park';

export function kickerProfile(u: number): number {
  return u * u * (1.15 - 0.15 * u);
}

/**
 * Analytical + procedural multi-track alpine ski slope generator.
 * Skier descends toward -Z (distance = -z).
 * Supports 4 handcrafted-profile tracks, glazed alpine ice sheets, dynamic endless biomes,
 * and deterministic streetlamp coordinates for the hybrid 60 FPS Night Piste lighting pipeline.
 * Strictly zero allocations in per-frame queries.
 */
export class AlpineTrack {
  public config: TrackConfig;
  public seed: number;

  private phase1 = 0;
  private phase2 = 0;
  private phase3 = 0;
  private phase4 = 0;
  private kickerCache = new Map<number, KickerFeature | null>();

  constructor(trackId: TrackId = 'alpenglow_ridge') {
    this.config = TRACK_CONFIGS[trackId];
    this.seed = this.config.seed;
    this.configure(trackId, this.config.seed);
  }

  public configure(trackId: TrackId, customSeed?: number): void {
    this.config = TRACK_CONFIGS[trackId];
    this.seed = (customSeed ?? this.config.seed) >>> 0;
    const rng = new SeededRng(this.seed);
    this.phase1 = rng.range(0, Math.PI * 2);
    this.phase2 = rng.range(0, Math.PI * 2);
    this.phase3 = rng.range(0, Math.PI * 2);
    this.phase4 = rng.range(0, Math.PI * 2);
    this.kickerCache.clear();
  }

  /**
   * Returns active backcountry biome every 420m in Endless mode.
   */
  public getBiomeAt(z: number): EndlessBiome {
    if (!this.config.dynamicBiomes) return 'powder_bowl';
    const d = Math.max(0, -z);
    const idx = Math.floor(d / 420) % 4;
    if (idx === 0) return 'timber';
    if (idx === 1) return 'couloir';
    if (idx === 2) return 'powder_bowl';
    return 'kicker_park';
  }

  /**
   * Smooth alpine S-curve centerline X(z).
   * Straight opening gate chute for first 35m so the player gets a clean sightline.
   */
  public getCenterX(z: number): number {
    const d = Math.max(0, -z);
    const intro = smoothstep(10, 140, d);
    const amp = this.config.curveAmp;
    const broadCurve =
      Math.sin(d * 0.0068 + this.phase1) * 31.0 +
      Math.sin(d * 0.0155 + this.phase2) * 13.0 +
      Math.sin(d * 0.0031 + this.phase3) * 40.0 -
      (Math.sin(this.phase1) * 31.0 +
        Math.sin(this.phase2) * 13.0 +
        Math.sin(this.phase3) * 40.0);
    const shortTurns =
      (Math.sin(d * this.config.turnFrequency + this.phase4) - Math.sin(this.phase4)) *
      this.config.turnAmplitude;
    const curve = broadCurve * amp + shortTurns;
    return curve * intro;
  }

  public getCenterSlope(z: number): number {
    const eps = 1.5;
    return (this.getCenterX(z - eps) - this.getCenterX(z + eps)) / (2 * eps);
  }

  public getCurvature(z: number): number {
    const eps = 3.0;
    const xPrev = this.getCenterX(z + eps);
    const xMid = this.getCenterX(z);
    const xNext = this.getCenterX(z - eps);
    return (xNext - 2 * xMid + xPrev) / (eps * eps);
  }

  /**
   * Half-width of the groomed corduroy piste at coordinate z.
   * Widens into a stadium finish runout near 2500m on Sprint tracks.
   */
  public getGroomHalfWidth(z: number): number {
    const d = Math.max(0, -z);
    let base = this.config.groomBaseWidth + Math.sin(d * 0.0095 + this.phase2) * 2.1;

    if (this.config.dynamicBiomes) {
      const biome = this.getBiomeAt(z);
      if (biome === 'timber') base -= 2.2;
      else if (biome === 'couloir') base -= 2.6;
      else if (biome === 'powder_bowl') base += 3.2;
    }

    // Wide sunny alpine finish stadium on Sprint tracks (2320m .. 2500m)
    if (this.config.mode === 'sprint' && d > 2280) {
      base += smoothstep(2280, 2460, d) * 6.5;
    }
    return Math.max(8.2, base);
  }

  /**
   * 1.0 on groomed center piste (corduroy), 0.0 in deep powder shoulders/forest.
   */
  public getGroomFactor(x: number, z: number): number {
    const cx = this.getCenterX(z);
    const hw = this.getGroomHalfWidth(z);
    const distFromCenter = Math.abs(x - cx);
    return 1.0 - smoothstep(hw * 0.80, hw * 1.18, distFromCenter);
  }

  /**
   * Glazed wind-scoured alpine ice sheet factor (0..1) on exposed piste ribs and curves.
   * Gives glossy specular ice glints in snow.ts and slicker high-speed carving feel in skiPhysics.ts!
   */
  public getIceFactor(x: number, z: number): number {
    const amt = this.config.iceAmount;
    if (amt <= 0.01) return 0;
    const groom = this.getGroomFactor(x, z);
    if (groom < 0.25) return 0;
    const n1 = valueNoise2D(x * 0.055, z * 0.032, this.seed + 503);
    const n2 = valueNoise2D(x * 0.14, z * 0.09, this.seed + 719);
    const patch = n1 * 0.68 + n2 * 0.32;
    const threshold = 0.82 - amt * 0.34;
    return smoothstep(threshold, threshold + 0.16, patch) * smoothstep(0.25, 0.75, groom);
  }

  /**
   * Populates a pre-allocated Vector4[MAX_ACTIVE_LAMPS] array with the 12 nearest active
   * streetlamp bulb world positions (x, y, z, intensity) for Track 2 (NIGHT PISTE // ФОНАРИ).
   * Zero allocations!
   */
  public fillNearestStreetLamps(skierZ: number, outLamps: THREE.Vector4[]): number {
    if (!this.config.hasStreetLamps) {
      for (let i = 0; i < MAX_ACTIVE_LAMPS; i++) {
        outLamps[i].set(0, -9999, 0, 0);
      }
      return 0;
    }

    const baseIdx = Math.max(0, Math.floor(-skierZ / LAMP_SPACING_M) - 2);
    let count = 0;

    for (let k = 0; k < MAX_ACTIVE_LAMPS; k++) {
      const idx = baseIdx + k;
      const lz = -(idx * LAMP_SPACING_M + 14);
      const side = idx % 2 === 0 ? -1 : 1;
      const cx = this.getCenterX(lz);
      const hw = this.getGroomHalfWidth(lz);
      // Pole stands just outside piste boundary; luminaire arm reaches ~2.6m inward over snow!
      const poleX = cx + side * (hw + 1.45);
      const bulbX = poleX - side * 2.55;
      const groundY = this.getBaseHeight(poleX, lz);
      const bulbY = groundY + 9.4;

      outLamps[count].set(bulbX, bulbY, lz, 1.0);
      count++;
    }

    return count;
  }

  /**
   * Deterministic wooden jump kicker for a given 110m chunk.
   */
  public getKickerForChunk(chunkIdx: number): KickerFeature | null {
    if (chunkIdx < 1) return null;
    const cached = this.kickerCache.get(chunkIdx);
    if (cached !== undefined) return cached;

    const zApprox = -(chunkIdx * CHUNK_LEN + 55);
    let chance = this.config.kickerChance;
    if (this.config.dynamicBiomes && this.getBiomeAt(zApprox) === 'kicker_park') {
      chance = 0.92;
    }

    const rng = new SeededRng((this.seed ^ Math.imul(chunkIdx + 17, 2654435761)) >>> 0);
    if (rng.next() > chance) {
      this.kickerCache.set(chunkIdx, null);
      return null;
    }

    const zCenter = -(chunkIdx * CHUNK_LEN + rng.range(32, CHUNK_LEN - 26));
    if (this.config.mode === 'sprint' && Math.abs(zCenter + this.config.targetDistanceM) < 95) {
      this.kickerCache.set(chunkIdx, null);
      return null;
    }

    const cx = this.getCenterX(zCenter);
    const hw = this.getGroomHalfWidth(zCenter);
    const lateral = rng.range(-hw * 0.38, hw * 0.38);
    const slope = this.getCenterSlope(zCenter);

    const kicker: KickerFeature = {
      id: chunkIdx,
      x: cx + lateral,
      z: zCenter,
      length: rng.range(16.0, 19.5),
      width: rng.range(8.0, 10.5),
      height: rng.range(1.75, 2.35),
      yaw: Math.atan2(slope, -1),
    };
    this.kickerCache.set(chunkIdx, kicker);
    return kicker;
  }

  public getKickerElevation(x: number, z: number): number {
    const d = -z;
    if (d < 40) return 0;
    const chunkIdx = Math.floor(d / CHUNK_LEN);

    for (let c = chunkIdx - 1; c <= chunkIdx + 1; c++) {
      const k = this.getKickerForChunk(c);
      if (!k) continue;

      const dz = z - k.z;
      const halfL = k.length * 0.5;
      if (dz > halfL + 1.5 || dz < -halfL - 1.0) continue;

      const dx = x - k.x;
      const halfW = k.width * 0.5;
      if (Math.abs(dx) > halfW + 1.8) continue;

      const u = clamp((halfL - dz) / k.length, 0, 1);
      const dropMask = dz < -halfL ? 1.0 - smoothstep(0, 1.0, -halfL - dz) : 1.0;
      const sideMask = 1.0 - smoothstep(halfW * 0.85, halfW + 1.5, Math.abs(dx));
      return k.height * kickerProfile(u) * sideMask * dropMask;
    }

    return 0;
  }

  public getBaseHeight(x: number, z: number): number {
    const d = -z;
    const cx = this.getCenterX(z);
    const dx = x - cx;
    const absDx = Math.abs(dx);
    const hw = this.getGroomHalfWidth(z);

    const baseSlope = -this.config.slopeSteepness * d + Math.sin(d * 0.0082 + this.phase1) * 4.6;
    const rollers =
      Math.sin(d * 0.026 + this.phase2) * 2.1 +
      Math.cos(d * 0.058 + this.phase3) * 0.85;

    const curv = this.getCurvature(z);
    const bank = clamp(curv * 54.0, -0.19, 0.19) * clamp(dx, -hw * 1.4, hw * 1.4);

    const bowl = smoothstep(hw * 0.7, hw * 2.4, absDx) * 3.8;
    const flankExcess = Math.max(0, absDx - (hw + 7.5));
    const valleyWall = flankExcess * 0.24 + Math.min(flankExcess * flankExcess * 0.0065, 38.0);

    const offPiste = smoothstep(hw * 0.85, hw * 1.5, absDx);
    const n1 = valueNoise2D(x * 0.065, z * 0.065, this.seed + 11) - 0.5;
    const n2 = valueNoise2D(x * 0.16, z * 0.16, this.seed + 29) - 0.5;
    const powderMounds = offPiste * (n1 * 2.4 + n2 * 0.85);

    const farNoise =
      smoothstep(hw + 14, hw + 55, absDx) *
      (valueNoise2D(x * 0.025, z * 0.025, this.seed + 71) - 0.3) *
      12.0;

    return baseSlope + rollers + bank + bowl + valleyWall + powderMounds + farNoise;
  }

  public getHeight(x: number, z: number): number {
    return this.getBaseHeight(x, z) + this.getKickerElevation(x, z);
  }

  public getNormal(x: number, z: number, out: THREE.Vector3): THREE.Vector3 {
    const eps = 0.45;
    const hL = this.getHeight(x - eps, z);
    const hR = this.getHeight(x + eps, z);
    const hD = this.getHeight(x, z + eps);
    const hU = this.getHeight(x, z - eps);
    out.set(hL - hR, 2 * eps, hU - hD).normalize();
    return out;
  }

  public getBaseNormal(x: number, z: number, out: THREE.Vector3): THREE.Vector3 {
    const eps = 0.6;
    const hL = this.getBaseHeight(x - eps, z);
    const hR = this.getBaseHeight(x + eps, z);
    const hD = this.getBaseHeight(x, z + eps);
    const hU = this.getBaseHeight(x, z - eps);
    out.set(hL - hR, 2 * eps, hU - hD).normalize();
    return out;
  }
}

/**
 * Sliding high-resolution ribbon mesh following the skier down the alpine valley.
 * Supplies per-vertex aGroom (corduroy vs powder), aIce (glazed alpine ice sheets), and aTrackTangent.
 */
export class TrackTerrainMesh {
  public readonly mesh: THREE.Mesh;
  public readonly geometry: THREE.BufferGeometry;

  private readonly cols = 64;
  private readonly rows = 96;
  private readonly stepZ = 3.0;
  private readonly behindRows = 10;

  private readonly posAttr: THREE.BufferAttribute;
  private readonly normAttr: THREE.BufferAttribute;
  private readonly groomAttr: THREE.BufferAttribute;
  private readonly iceAttr: THREE.BufferAttribute;
  private readonly tangentAttr: THREE.BufferAttribute;
  private readonly lateralOffsets: Float32Array;

  private lastAnchorStep = Number.NaN;
  private readonly tmpNormal = new THREE.Vector3();

  constructor(material: THREE.Material) {
    const vertCount = this.cols * this.rows;
    const positions = new Float32Array(vertCount * 3);
    const normals = new Float32Array(vertCount * 3);
    const grooms = new Float32Array(vertCount);
    const ices = new Float32Array(vertCount);
    const tangents = new Float32Array(vertCount * 2);

    this.lateralOffsets = new Float32Array(this.cols);
    for (let c = 0; c < this.cols; c++) {
      const u = (c / (this.cols - 1)) * 2 - 1;
      const sign = u < 0 ? -1 : 1;
      const au = Math.abs(u);
      this.lateralOffsets[c] = sign * (au * 34.0 + au * au * au * 82.0);
    }

    const indexCount = (this.cols - 1) * (this.rows - 1) * 6;
    const indices = new Uint32Array(indexCount);
    let ptr = 0;
    for (let r = 0; r < this.rows - 1; r++) {
      for (let c = 0; c < this.cols - 1; c++) {
        const a = r * this.cols + c;
        const b = a + 1;
        const d = (r + 1) * this.cols + c;
        const e = d + 1;
        indices[ptr++] = a;
        indices[ptr++] = b;
        indices[ptr++] = d;
        indices[ptr++] = b;
        indices[ptr++] = e;
        indices[ptr++] = d;
      }
    }

    this.geometry = new THREE.BufferGeometry();
    this.posAttr = new THREE.BufferAttribute(positions, 3);
    this.normAttr = new THREE.BufferAttribute(normals, 3);
    this.groomAttr = new THREE.BufferAttribute(grooms, 1);
    this.iceAttr = new THREE.BufferAttribute(ices, 1);
    this.tangentAttr = new THREE.BufferAttribute(tangents, 2);

    this.posAttr.setUsage(THREE.DynamicDrawUsage);
    this.normAttr.setUsage(THREE.DynamicDrawUsage);
    this.groomAttr.setUsage(THREE.DynamicDrawUsage);
    this.iceAttr.setUsage(THREE.DynamicDrawUsage);
    this.tangentAttr.setUsage(THREE.DynamicDrawUsage);

    this.geometry.setAttribute('position', this.posAttr);
    this.geometry.setAttribute('normal', this.normAttr);
    this.geometry.setAttribute('aGroom', this.groomAttr);
    this.geometry.setAttribute('aIce', this.iceAttr);
    this.geometry.setAttribute('aTrackTangent', this.tangentAttr);
    this.geometry.setIndex(new THREE.BufferAttribute(indices, 1));

    this.mesh = new THREE.Mesh(this.geometry, material);
    this.mesh.frustumCulled = false;
  }

  public forceRebuild(track: AlpineTrack, skierZ: number): void {
    this.lastAnchorStep = Number.NaN;
    this.update(track, skierZ);
  }

  public update(track: AlpineTrack, skierZ: number): void {
    const currentStep = Math.floor(-skierZ / this.stepZ);
    if (currentStep === this.lastAnchorStep) return;
    const advance = currentStep - this.lastAnchorStep;
    this.lastAnchorStep = currentStep;

    const posArr = this.posAttr.array as Float32Array;
    const normArr = this.normAttr.array as Float32Array;
    const groomArr = this.groomAttr.array as Float32Array;
    const iceArr = this.iceAttr.array as Float32Array;
    const tanArr = this.tangentAttr.array as Float32Array;

    const startStep = currentStep - this.behindRows;

    // Keep the fixed index buffer and slide overlapping rows in place. Resets,
    // backwards jumps and track changes regenerate the complete window.
    let firstRow = 0;
    if (advance > 0 && advance < this.rows) {
      const skip = advance * this.cols;
      posArr.copyWithin(0, skip * 3);
      normArr.copyWithin(0, skip * 3);
      groomArr.copyWithin(0, skip);
      iceArr.copyWithin(0, skip);
      tanArr.copyWithin(0, skip * 2);
      firstRow = this.rows - advance;
    }

    let vIdx = firstRow * this.cols;
    for (let r = firstRow; r < this.rows; r++) {
      const z = -(startStep + r) * this.stepZ;
      const cx = track.getCenterX(z);
      const slopeX = track.getCenterSlope(z);
      const invLen = 1.0 / Math.hypot(slopeX, -1.0);
      const tx = slopeX * invLen;
      const tz = -1.0 * invLen;

      for (let c = 0; c < this.cols; c++) {
        const x = cx + this.lateralOffsets[c];
        const y = track.getBaseHeight(x, z);
        track.getBaseNormal(x, z, this.tmpNormal);
        const groom = track.getGroomFactor(x, z);
        const ice = track.getIceFactor(x, z);

        const p3 = vIdx * 3;
        posArr[p3] = x;
        posArr[p3 + 1] = y;
        posArr[p3 + 2] = z;

        normArr[p3] = this.tmpNormal.x;
        normArr[p3 + 1] = this.tmpNormal.y;
        normArr[p3 + 2] = this.tmpNormal.z;

        groomArr[vIdx] = groom;
        iceArr[vIdx] = ice;

        const p2 = vIdx * 2;
        tanArr[p2] = tx;
        tanArr[p2 + 1] = tz;

        vIdx++;
      }
    }

    this.posAttr.needsUpdate = true;
    this.normAttr.needsUpdate = true;
    this.groomAttr.needsUpdate = true;
    this.iceAttr.needsUpdate = true;
    this.tangentAttr.needsUpdate = true;
  }

  public dispose(): void {
    this.geometry.dispose();
    if (Array.isArray(this.mesh.material)) {
      this.mesh.material.forEach((m) => m.dispose());
    } else {
      this.mesh.material.dispose();
    }
  }
}
