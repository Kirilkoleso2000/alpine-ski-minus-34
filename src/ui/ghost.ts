import * as THREE from 'three';
import { clamp, lerp } from '../core/rng';
import { TrackId } from '../core/types';

const STORAGE_PREFIX = 'alpine_ski_34_pb_v2_';
const LEGACY_KEY = 'alpine_ski_34_sprint_best_v1';
const SAMPLE_INTERVAL = 0.12;

export interface GhostSample {
  t: number;
  x: number;
  y: number;
  z: number;
  yaw: number;
}

interface StoredBestSprint {
  bestTimeSec: number;
  samples: number[];
}

/**
 * Per-track Ghost recorder & playback manager with separate localStorage personal bests
 * for every Sprint track (Alpenglow Ridge, Night Piste, North -34° Timber).
 */
export class SprintGhostManager {
  public readonly meshGroup = new THREE.Group();
  public bestTimeSec: number | null = null;
  public activeTrackId: TrackId = 'alpenglow_ridge';

  private bestSamples: GhostSample[] = [];
  private recording: GhostSample[] = [];
  private recordTimer = 0;
  private playbackCursor = 0;

  private readonly ghostMat: THREE.ShaderMaterial;

  constructor() {
    this.ghostMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uColor: { value: new THREE.Color(0x5eead4) },
        uOpacity: { value: 0.55 },
      },
      vertexShader: /* glsl */ `
        varying vec3 vNormalView;
        varying vec3 vViewPos;
        void main() {
          vec4 mv = modelViewMatrix * vec4(position, 1.0);
          vViewPos = -mv.xyz;
          vNormalView = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * mv;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        uniform float uOpacity;
        varying vec3 vNormalView;
        varying vec3 vViewPos;
        void main() {
          vec3 N = normalize(vNormalView);
          vec3 V = normalize(vViewPos);
          float fresnel = pow(1.0 - abs(dot(N, V)), 1.85);
          float alpha = (0.16 + fresnel * 0.72) * uOpacity;
          gl_FragColor = vec4(uColor * (1.2 + fresnel * 1.4), alpha);
        }
      `,
    });

    const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.24, 0.56, 6, 12), this.ghostMat);
    torso.position.set(0, 1.05, -0.08);
    torso.rotation.x = -0.58;

    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.18, 12, 10), this.ghostMat);
    helmet.position.set(0, 1.44, -0.34);

    const leftLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.84, 8), this.ghostMat);
    leftLeg.position.set(-0.22, 0.44, 0.05);
    leftLeg.rotation.x = 0.28;

    const rightLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.075, 0.84, 8), this.ghostMat);
    rightLeg.position.set(0.22, 0.44, 0.05);
    rightLeg.rotation.x = 0.28;

    const skiGeo = new THREE.BoxGeometry(0.11, 0.025, 1.85);
    const leftSki = new THREE.Mesh(skiGeo, this.ghostMat);
    leftSki.position.set(-0.23, 0.04, -0.1);
    const rightSki = new THREE.Mesh(skiGeo, this.ghostMat);
    rightSki.position.set(0.23, 0.04, -0.1);

    this.meshGroup.add(torso, helmet, leftLeg, rightLeg, leftSki, rightSki);
    this.meshGroup.visible = false;

    this.selectTrack('alpenglow_ridge');
  }

  public selectTrack(trackId: TrackId): void {
    this.activeTrackId = trackId;
    this.loadFromStorage(trackId);
  }

  public getBestTimeForTrack(trackId: TrackId): number | null {
    try {
      const raw =
        window.localStorage.getItem(STORAGE_PREFIX + trackId) ??
        (trackId === 'alpenglow_ridge' ? window.localStorage.getItem(LEGACY_KEY) : null);
      if (!raw) return null;
      const parsed = JSON.parse(raw) as StoredBestSprint;
      return typeof parsed.bestTimeSec === 'number' ? parsed.bestTimeSec : null;
    } catch {
      return null;
    }
  }

  public startRun(trackId: TrackId, enabled: boolean): void {
    if (trackId !== this.activeTrackId) {
      this.selectTrack(trackId);
    }
    this.recording.length = 0;
    this.recordTimer = 0;
    this.playbackCursor = 0;
    this.meshGroup.visible = enabled && this.bestSamples.length >= 2;
  }

  public recordStep(dt: number, elapsed: number, x: number, y: number, z: number, yaw: number): void {
    this.recordTimer += dt;
    if (this.recording.length === 0 || this.recordTimer >= SAMPLE_INTERVAL) {
      this.recordTimer = 0;
      this.recording.push({ t: elapsed, x, y, z, yaw });
    }
  }

  public updatePlayback(elapsed: number, playerX: number, playerZ: number, enabled: boolean): number | null {
    if (!enabled || this.bestSamples.length < 2) {
      this.meshGroup.visible = false;
      return null;
    }

    const samples = this.bestSamples;
    while (
      this.playbackCursor < samples.length - 2 &&
      samples[this.playbackCursor + 1].t < elapsed
    ) {
      this.playbackCursor++;
    }

    const a = samples[this.playbackCursor];
    const b = samples[Math.min(this.playbackCursor + 1, samples.length - 1)];
    const span = Math.max(0.0001, b.t - a.t);
    const f = clamp((elapsed - a.t) / span, 0, 1);

    const gx = lerp(a.x, b.x, f);
    const gy = lerp(a.y, b.y, f);
    const gz = lerp(a.z, b.z, f);
    const gyaw = lerp(a.yaw, b.yaw, f);

    this.meshGroup.position.set(gx, gy, gz);
    this.meshGroup.rotation.set(0, gyaw, 0);

    const distToPlayer = Math.hypot(gx - playerX, gz - playerZ);
    const proxFade = clamp((distToPlayer - 2.0) / 5.0, 0.12, 0.72);
    this.ghostMat.uniforms.uOpacity.value = proxFade;
    this.meshGroup.visible = elapsed <= samples[samples.length - 1].t + 1.5;

    const playerDist = -playerZ;
    if (playerDist < 25) return null;

    let lo = 0;
    let hi = samples.length - 1;
    if (playerDist > -samples[hi].z) return null;
    while (lo < hi - 1) {
      const mid = (lo + hi) >> 1;
      if (-samples[mid].z <= playerDist) lo = mid;
      else hi = mid;
    }
    const s0 = samples[lo];
    const s1 = samples[hi];
    const d0 = -s0.z;
    const d1 = -s1.z;
    const df = clamp((playerDist - d0) / Math.max(0.001, d1 - d0), 0, 1);
    const ghostTimeAtDist = lerp(s0.t, s1.t, df);

    return elapsed - ghostTimeAtDist;
  }

  public commitSprintFinish(finalTimeSec: number): boolean {
    const isNewRecord = this.bestTimeSec === null || finalTimeSec < this.bestTimeSec;
    if (!isNewRecord) return false;

    this.bestTimeSec = finalTimeSec;
    this.bestSamples = this.recording.slice();

    try {
      const flat: number[] = [];
      for (let i = 0; i < this.bestSamples.length; i++) {
        const s = this.bestSamples[i];
        flat.push(
          Math.round(s.t * 100) / 100,
          Math.round(s.x * 100) / 100,
          Math.round(s.y * 100) / 100,
          Math.round(s.z * 100) / 100,
          Math.round(s.yaw * 1000) / 1000
        );
      }
      const payload: StoredBestSprint = { bestTimeSec: finalTimeSec, samples: flat };
      window.localStorage.setItem(STORAGE_PREFIX + this.activeTrackId, JSON.stringify(payload));
    } catch {
      // Ignore storage quota / private mode errors
    }

    return true;
  }

  private loadFromStorage(trackId: TrackId): void {
    try {
      const raw =
        window.localStorage.getItem(STORAGE_PREFIX + trackId) ??
        (trackId === 'alpenglow_ridge' ? window.localStorage.getItem(LEGACY_KEY) : null);
      if (!raw) {
        this.bestTimeSec = null;
        this.bestSamples = [];
        return;
      }
      const parsed = JSON.parse(raw) as StoredBestSprint;
      if (typeof parsed.bestTimeSec !== 'number' || !Array.isArray(parsed.samples)) {
        this.bestTimeSec = null;
        this.bestSamples = [];
        return;
      }
      this.bestTimeSec = parsed.bestTimeSec;
      this.bestSamples = [];
      for (let i = 0; i + 4 < parsed.samples.length; i += 5) {
        this.bestSamples.push({
          t: parsed.samples[i],
          x: parsed.samples[i + 1],
          y: parsed.samples[i + 2],
          z: parsed.samples[i + 3],
          yaw: parsed.samples[i + 4],
        });
      }
    } catch {
      this.bestTimeSec = null;
      this.bestSamples = [];
    }
  }

  public dispose(): void {
    this.ghostMat.dispose();
    this.meshGroup.traverse((obj) => {
      if (obj instanceof THREE.Mesh) obj.geometry.dispose();
    });
  }
}
