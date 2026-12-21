import * as THREE from 'three';
import { KickerFeature, SPRINT_SEED } from '../core/types';
import { clamp, SeededRng, smoothstep, valueNoise2D } from '../core/rng';

const CHUNK_LEN = 110; // meters per deterministic kicker/feature chunk

/**
 * Analytical + procedural alpine ski slope generator.
 * Skier descends toward -Z (distance = -z).
 * Zero allocations in per-frame queries.
 */
export class AlpineTrack {
  public seed: number;
  private phase1 = 0;
  private phase2 = 0;
  private phase3 = 0;
  private kickerCache = new Map<number, KickerFeature | null>();

  constructor(seed: number = SPRINT_SEED) {
    this.seed = seed;
    this.reseed(seed);
  }

  public reseed(seed: number): void {
    this.seed = seed >>> 0;
    const rng = new SeededRng(this.seed);
    this.phase1 = rng.range(0, Math.PI * 2);
    this.phase2 = rng.range(0, Math.PI * 2);
    this.phase3 = rng.range(0, Math.PI * 2);
    this.kickerCache.clear();
  }

  /**
   * Smooth alpine S-curve centerline X(z).
   * Straight starting chute for the first 35m so the player gets a clear opening sightline.
   */
  public getCenterX(z: number): number {
    const d = Math.max(0, -z);
    const intro = smoothstep(10, 85, d);
    const curve =
      Math.sin(d * 0.0068 + this.phase1) * 32.0 +
      Math.sin(d * 0.0155 + this.phase2) * 13.5 +
      Math.sin(d * 0.0031 + this.phase3) * 42.0 -
      (Math.sin(this.phase1) * 32.0 +
        Math.sin(this.phase2) * 13.5 +
        Math.sin(this.phase3) * 42.0);
    return curve * intro;
  }

  /**
   * Approximate derivative d(centerX)/d(dist) where dist = -z.
   */
  public getCenterSlope(z: number): number {
    const eps = 1.5;
    return (this.getCenterX(z - eps) - this.getCenterX(z + eps)) / (2 * eps);
  }

  /**
   * Approximate curvature d2(centerX)/d(dist)^2 for realistic banked turns (berms).
   */
  public getCurvature(z: number): number {
    const eps = 3.0;
    const xPrev = this.getCenterX(z + eps);
    const xMid = this.getCenterX(z);
    const xNext = this.getCenterX(z - eps);
    return (xNext - 2 * xMid + xPrev) / (eps * eps);
  }

  /**
   * Half-width of the groomed corduroy piste at coordinate z.
   */
  public getGroomHalfWidth(z: number): number {
    const d = Math.max(0, -z);
    return 13.0 + Math.sin(d * 0.0095 + this.phase2) * 2.4;
  }

  /**
   * 1.0 on groomed center piste (corduroy), 0.0 in deep powder shoulders/forest.
   */
  public getGroomFactor(x: number, z: number): number {
    const cx = this.getCenterX(z);
    const hw = this.getGroomHalfWidth(z);
    const distFromCenter = Math.abs(x - cx);
    return 1.0 - smoothstep(hw * 0.82, hw * 1.18, distFromCenter);
  }

  /**
   * Deterministic jump kicker for a given chunk index (chunkIdx = floor(-z / CHUNK_LEN)).
   */
  public getKickerForChunk(chunkIdx: number): KickerFeature | null {
    if (chunkIdx < 1) return null; // Keep first 110m clean for initial acceleration
    const cached = this.kickerCache.get(chunkIdx);
    if (cached !== undefined) return cached;

    const rng = new SeededRng((this.seed ^ Math.imul(chunkIdx + 17, 2654435761)) >>> 0);
    // ~68% of chunks have a wooden ski jump kicker
    if (rng.next() > 0.68) {
      this.kickerCache.set(chunkIdx, null);
      return null;
    }

    const zCenter = -(chunkIdx * CHUNK_LEN + rng.range(32, CHUNK_LEN - 26));
    const cx = this.getCenterX(zCenter);
    const hw = this.getGroomHalfWidth(zCenter);
    const lateral = rng.range(-hw * 0.42, hw * 0.42);
    const slope = this.getCenterSlope(zCenter);

    const kicker: KickerFeature = {
      id: chunkIdx,
      x: cx + lateral,
      z: zCenter,
      length: rng.range(11.5, 14.5),
      width: rng.range(5.4, 6.8),
      height: rng.range(2.0, 2.75),
      yaw: Math.atan2(slope, -1), // Facing downhill along track
    };
    this.kickerCache.set(chunkIdx, kicker);
    return kicker;
  }

  /**
   * Height contribution from a wooden kicker ramp at (x, z), if on top of it.
   */
  public getKickerElevation(x: number, z: number): number {
    const d = -z;
    if (d < 40) return 0;
    const chunkIdx = Math.floor(d / CHUNK_LEN);

    for (let c = chunkIdx - 1; c <= chunkIdx + 1; c++) {
      const k = this.getKickerForChunk(c);
      if (!k) continue;

      const dz = z - k.z; // positive = uphill entry, negative = downhill lip
      const halfL = k.length * 0.5;
      if (dz > halfL + 1.5 || dz < -halfL - 1.0) continue;

      const dx = x - k.x;
      const halfW = k.width * 0.5;
      if (Math.abs(dx) > halfW + 1.8) continue;

      // Normalized progress along ramp: 0 at uphill entry (+halfL) -> 1 at downhill lip (-halfL)
      const u = clamp((halfL - dz) / k.length, 0, 1);
      // Smooth concave ramp profile that drops off sharply past lip
      const dropMask = dz < -halfL ? 1.0 - smoothstep(0, 1.0, -halfL - dz) : 1.0;
      const sideMask = 1.0 - smoothstep(halfW * 0.85, halfW + 1.5, Math.abs(dx));
      const rampProfile = u * u * (1.35 - 0.35 * u);
      return k.height * rampProfile * sideMask * dropMask;
    }

    return 0;
  }

  /**
   * Base mountain terrain height WITHOUT kicker ramp (useful for placing props flush on snow).
   */
  public getBaseHeight(x: number, z: number): number {
    const d = -z; // downhill distance (can be negative slightly behind start)
    const cx = this.getCenterX(z);
    const dx = x - cx;
    const absDx = Math.abs(dx);
    const hw = this.getGroomHalfWidth(z);

    // Average ~17.5 degree alpine slope with exciting steeper pitches
    const baseSlope = -0.315 * d + Math.sin(d * 0.0082 + this.phase1) * 4.5;

    // Rolling terrain rollers and compressions
    const rollers =
      Math.sin(d * 0.026 + this.phase2) * 2.1 +
      Math.cos(d * 0.058 + this.phase3) * 0.85;

    // Natural banked curves (super-elevation in turns)
    const curv = this.getCurvature(z);
    const bank = clamp(curv * 45.0, -0.14, 0.14) * clamp(dx, -hw * 1.4, hw * 1.4);

    // Subtle concave piste trough + dramatic rising alpine valley flanks
    const bowl = smoothstep(hw * 0.7, hw * 2.4, absDx) * 3.8;
    const flankExcess = Math.max(0, absDx - (hw + 7.5));
    const valleyWall = flankExcess * 0.24 + Math.min(flankExcess * flankExcess * 0.0065, 38.0);

    // Soft snow moguls & drifts in powder outside groomed center
    const offPiste = smoothstep(hw * 0.85, hw * 1.5, absDx);
    const n1 = valueNoise2D(x * 0.065, z * 0.065, this.seed + 11) - 0.5;
    const n2 = valueNoise2D(x * 0.16, z * 0.16, this.seed + 29) - 0.5;
    const powderMounds = offPiste * (n1 * 2.4 + n2 * 0.85);

    // Subtle macro mountain ridge undulation on distant valley walls
    const farNoise =
      smoothstep(hw + 14, hw + 55, absDx) *
      (valueNoise2D(x * 0.025, z * 0.025, this.seed + 71) - 0.3) *
      12.0;

    return baseSlope + rollers + bank + bowl + valleyWall + powderMounds + farNoise;
  }

  /**
   * Full drivable terrain height including wooden jump kickers.
   */
  public getHeight(x: number, z: number): number {
    return this.getBaseHeight(x, z) + this.getKickerElevation(x, z);
  }

  /**
   * Zero-allocation surface normal computation via central differences.
   */
  public getNormal(x: number, z: number, out: THREE.Vector3): THREE.Vector3 {
    const eps = 0.45;
    const hL = this.getHeight(x - eps, z);
    const hR = this.getHeight(x + eps, z);
    const hD = this.getHeight(x, z + eps);
    const hU = this.getHeight(x, z - eps);

    out.set(hL - hR, 2 * eps, hU - hD).normalize();
    return out;
  }

  /**
   * Surface normal of base snow (without kicker) for placing trees/rocks/AO decals cleanly.
   */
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
 * Sliding high-resolution ribbon mesh that follows the skier down an infinite alpine valley.
 * Snaps to discrete GRID_Z steps so vertices never swim or shimmer.
 */
export class TrackTerrainMesh {
  public readonly mesh: THREE.Mesh;
  public readonly geometry: THREE.BufferGeometry;

  private readonly cols = 84;
  private readonly rows = 128;
  private readonly stepZ = 2.6; // ~330m continuous visibility
  private readonly behindRows = 12; // ~31m behind camera

  private readonly posAttr: THREE.BufferAttribute;
  private readonly normAttr: THREE.BufferAttribute;
  private readonly groomAttr: THREE.BufferAttribute;
  private readonly tangentAttr: THREE.BufferAttribute;
  private readonly lateralOffsets: Float32Array;

  private lastAnchorStep = Number.NaN;
  private tmpNormal = new THREE.Vector3();

  constructor(material: THREE.Material) {
    const vertCount = this.cols * this.rows;
    const positions = new Float32Array(vertCount * 3);
    const normals = new Float32Array(vertCount * 3);
    const grooms = new Float32Array(vertCount);
    const tangents = new Float32Array(vertCount * 2);

    // Non-uniform lateral distribution: very dense across groomed piste & shoulders,
    // expanding smoothly up the snowy alpine valley walls to +/- 115m.
    this.lateralOffsets = new Float32Array(this.cols);
    for (let c = 0; c < this.cols; c++) {
      const u = (c / (this.cols - 1)) * 2 - 1; // -1 .. +1
      const sign = u < 0 ? -1 : 1;
      const au = Math.abs(u);
      // Cubic concentration near piste center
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
        // Row increases along -Z, col increases along +X -> CCW facing +Y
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
    this.tangentAttr = new THREE.BufferAttribute(tangents, 2);

    this.posAttr.setUsage(THREE.DynamicDrawUsage);
    this.normAttr.setUsage(THREE.DynamicDrawUsage);
    this.groomAttr.setUsage(THREE.DynamicDrawUsage);
    this.tangentAttr.setUsage(THREE.DynamicDrawUsage);

    this.geometry.setAttribute('position', this.posAttr);
    this.geometry.setAttribute('normal', this.normAttr);
    this.geometry.setAttribute('aGroom', this.groomAttr);
    this.geometry.setAttribute('aTrackTangent', this.tangentAttr);
    this.geometry.setIndex(new THREE.BufferAttribute(indices, 1));

    this.mesh = new THREE.Mesh(this.geometry, material);
    this.mesh.frustumCulled = false; // Always visible under the skier
    this.mesh.receiveShadow = true;
  }

  public forceRebuild(track: AlpineTrack, skierZ: number): void {
    this.lastAnchorStep = Number.NaN;
    this.update(track, skierZ);
  }

  public update(track: AlpineTrack, skierZ: number): void {
    const currentStep = Math.floor(-skierZ / this.stepZ);
    if (currentStep === this.lastAnchorStep) return;
    this.lastAnchorStep = currentStep;

    const posArr = this.posAttr.array as Float32Array;
    const normArr = this.normAttr.array as Float32Array;
    const groomArr = this.groomAttr.array as Float32Array;
    const tanArr = this.tangentAttr.array as Float32Array;

    const startStep = currentStep - this.behindRows;

    let vIdx = 0;
    for (let r = 0; r < this.rows; r++) {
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

        const p3 = vIdx * 3;
        posArr[p3] = x;
        posArr[p3 + 1] = y;
        posArr[p3 + 2] = z;

        normArr[p3] = this.tmpNormal.x;
        normArr[p3 + 1] = this.tmpNormal.y;
        normArr[p3 + 2] = this.tmpNormal.z;

        groomArr[vIdx] = groom;

        const p2 = vIdx * 2;
        tanArr[p2] = tx;
        tanArr[p2 + 1] = tz;

        vIdx++;
      }
    }

    this.posAttr.needsUpdate = true;
    this.normAttr.needsUpdate = true;
    this.groomAttr.needsUpdate = true;
    this.tangentAttr.needsUpdate = true;
  }
}
