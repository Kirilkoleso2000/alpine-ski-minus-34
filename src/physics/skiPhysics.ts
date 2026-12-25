import * as THREE from 'three';
import { InputController } from '../core/input';
import { clamp, lerp } from '../core/rng';
import {
  NEAR_MISS_DISTANCE_M,
  NEAR_MISS_SPEED_KMH,
  ObstacleCollider,
} from '../core/types';
import { AlpineTrack } from '../world/track';

export const TRAIL_BUFFER_SIZE = 32;

export interface NearMissEvent {
  side: number; // -1 obstacle on left, +1 obstacle on right
  closeness: number; // 0..1 (1 = razor close)
  speedKmh: number;
}

export interface PhysicsEvents {
  landedImpact: number; // > 0 on frame of landing
  jumped: boolean;
  crashed: boolean;
  nearMiss: NearMissEvent | null;
}

/**
 * Arcade-simulation downhill carving physics with groomed corduroy vs deep powder differential,
 * hockey-stop skidding, kicker airtime, near-miss detection, and a zero-allocation ski-edge trail ring buffer.
 */
export class SkiPhysics {
  // Position (boot/ski snow contact point)
  public x = 0;
  public y = 0;
  public z = 0;

  // Velocity (world m/s)
  public vx = 0;
  public vy = 0;
  public vz = -12;

  // Orientation & body state
  public yaw = 0; // 0 = -Z downhill; positive = left (-X), negative = right (+X)
  public edgeAngle = 0; // -1 (carving left) .. +1 (carving right)
  public tuck = 0; // 0..1
  public brake = 0; // 0..1
  public skidAngle = 0; // radians of sideways ski rotation during hockey stop

  // Derived surface & motion metrics
  public speed = 12; // m/s
  public speedKmh = 43.2;
  public maxSpeedKmh = 43.2;
  public groomFactor = 1; // 1 = corduroy, 0 = deep powder
  public iceFactor = 0; // 0..1 glazed alpine ice sheet
  public carveIntensity = 0; // 0..1
  public sprayIntensity = 0; // 0..1.6 powder/snow spray output
  public hockeyStopWall = 0; // 0..1.5 thick sideways wall of snow on hard braking
  public landingBurst = 0; // 0..1 transient landing snow & body shockwave
  public goggleSplashRate = 0; // 0..1.5 frost & spray hitting visor
  public isAirborne = false;
  public airtime = 0;
  public totalAirtime = 0;
  public crashed = false;
  public nearMissBoost = 0;

  // Trail ring buffer for live GLSL snow carving tracks (32 paired Vector4s, zero per-frame allocs)
  // trailA: (leftX, leftZ, rightX, rightZ)
  // trailB: (depth 0..1, width m, age/active 0..1, 0)
  public readonly trailA: THREE.Vector4[] = [];
  public readonly trailB: THREE.Vector4[] = [];
  public readonly trailBounds = new THREE.Vector4(1e6, -1e6, 1e6, -1e6); // minX, maxX, minZ, maxZ
  public trailHead = 0;

  // Pre-allocated events & scratch vectors
  public readonly events: PhysicsEvents = {
    landedImpact: 0,
    jumped: false,
    crashed: false,
    nearMiss: null,
  };
  private readonly nearMissEventObj: NearMissEvent = { side: 1, closeness: 0, speedKmh: 0 };
  private readonly tmpNormal = new THREE.Vector3();

  private coyoteTimer = 0;
  private lastTrailX = 0;
  private lastTrailZ = 0;
  private lastGroundHeight = 0;
  private prevSlopePitch = 0;
  private skidDir = 1;

  constructor() {
    for (let i = 0; i < TRAIL_BUFFER_SIZE; i++) {
      this.trailA.push(new THREE.Vector4(0, 99999, 0, 99999));
      this.trailB.push(new THREE.Vector4(0, 0.2, 0, 0));
    }
  }

  public reset(track: AlpineTrack): void {
    this.z = 0;
    this.x = track.getCenterX(0);
    this.y = track.getHeight(this.x, this.z);
    this.lastGroundHeight = this.y;

    this.vx = 0;
    this.vy = 0;
    this.vz = -14.5; // Energetic push out of the starting gate (~52 km/h)
    this.yaw = 0;
    this.edgeAngle = 0;
    this.tuck = 0;
    this.brake = 0;
    this.skidAngle = 0;

    this.speed = 14.5;
    this.speedKmh = this.speed * 3.6;
    this.maxSpeedKmh = this.speedKmh;
    this.groomFactor = 1;
    this.iceFactor = 0;
    this.carveIntensity = 0;
    this.sprayIntensity = 0;
    this.hockeyStopWall = 0;
    this.landingBurst = 0;
    this.goggleSplashRate = 0;
    this.isAirborne = false;
    this.airtime = 0;
    this.totalAirtime = 0;
    this.crashed = false;
    this.nearMissBoost = 0;
    this.coyoteTimer = 0;
    this.prevSlopePitch = 0;
    this.skidDir = 1;

    this.lastTrailX = this.x;
    this.lastTrailZ = this.z;
    this.trailHead = 0;
    this.trailBounds.set(1e6, -1e6, 1e6, -1e6);
    for (let i = 0; i < TRAIL_BUFFER_SIZE; i++) {
      this.trailA[i].set(0, 99999, 0, 99999);
      this.trailB[i].set(0, 0.2, 0, 0);
    }

    this.clearEvents();
  }

  public clearEvents(): void {
    this.events.landedImpact = 0;
    this.events.jumped = false;
    this.events.crashed = false;
    this.events.nearMiss = null;
  }

  public triggerNearMissBoost(): void {
    this.nearMissBoost = Math.min(1.0, this.nearMissBoost + 0.65);
    // Immediate punchy forward speed boost along current heading
    const fwdX = -Math.sin(this.yaw);
    const fwdZ = -Math.cos(this.yaw);
    this.vx += fwdX * 3.2;
    this.vz += fwdZ * 3.2;
  }

  public step(
    dt: number,
    input: InputController,
    track: AlpineTrack,
    obstacles: readonly ObstacleCollider[]
  ): void {
    if (this.crashed) {
      this.vx *= Math.exp(-5.0 * dt);
      this.vz *= Math.exp(-5.0 * dt);
      this.speed = Math.hypot(this.vx, this.vz);
      this.speedKmh = this.speed * 3.6;
      this.sprayIntensity = 0;
      this.hockeyStopWall = 0;
      this.landingBurst = Math.max(0, this.landingBurst - dt * 2.5);
      this.goggleSplashRate = 0;
      return;
    }

    // 1. Sample terrain & surface beneath skier (corduroy vs glazed ice vs deep powder)
    track.getNormal(this.x, this.z, this.tmpNormal);
    this.groomFactor = track.getGroomFactor(this.x, this.z);
    this.iceFactor = track.getIceFactor(this.x, this.z);
    const powderFactor = 1.0 - this.groomFactor;

    // 2. Smooth body postures (analog tuck & brake from keyboard or one-finger mobile gestures)
    const targetBrake = !this.isAirborne ? input.brakeAmount : 0;
    const targetTuck = targetBrake < 0.15 ? input.tuckAmount : 0;
    this.tuck = lerp(this.tuck, targetTuck, clamp(dt * 8.5, 0, 1));
    this.brake = lerp(this.brake, targetBrake, clamp(dt * 11.5, 0, 1));
    this.nearMissBoost = Math.max(0, this.nearMissBoost - dt * 0.55);
    this.landingBurst = Math.max(0, this.landingBurst - dt * 2.6);

    // Steering & carving edge angle
    const steerInput = input.steer; // -1 left .. +1 right (proportional on mobile)
    if (Math.abs(steerInput) > 0.08) {
      this.skidDir = steerInput > 0 ? 1 : -1;
    }

    const edgeResponsiveness = this.isAirborne
      ? 9.0
      : lerp(6.8, 11.8, this.groomFactor) * lerp(1.0, 0.85, this.iceFactor);
    this.edgeAngle = lerp(this.edgeAngle, steerInput, clamp(dt * edgeResponsiveness, 0, 1));

    // Expressive 65-75° sideways hockey-stop ski slash (1.24 rad ≈ 71°)
    const targetSkid = this.brake * this.skidDir * 1.24;
    this.skidAngle = lerp(this.skidAngle, targetSkid, clamp(dt * 11.5, 0, 1));

    // Heading yaw update: sharper carve bite on corduroy, slicker drift on ice, floatier arcs in powder
    const speedFactor = clamp(this.speed / 18.0, 0.35, 1.4);
    const turnRate = this.isAirborne
      ? 1.05
      : lerp(1.32, 1.9, this.groomFactor) *
        lerp(1.0, 0.86, this.iceFactor) *
        (1.0 - this.tuck * 0.22);
    // Right steer (+1) decreases yaw (since forward = (-sin(yaw), -cos(yaw)))
    this.yaw -= this.edgeAngle * turnRate * speedFactor * dt;

    // Gentle alignment limit so player never spins backwards uphill
    const trackSlopeX = track.getCenterSlope(this.z);
    const trackYaw = Math.atan2(-trackSlopeX, 1.0); // yaw aligned with downhill centerline
    const relYaw = clamp(this.yaw - trackYaw, -1.08, 1.08);
    this.yaw = trackYaw + relYaw;

    const fwdX = -Math.sin(this.yaw);
    const fwdZ = -Math.cos(this.yaw);
    const rightX = Math.cos(this.yaw);
    const rightZ = -Math.sin(this.yaw);

    // 3. Jump & Coyote time
    if (!this.isAirborne) {
      this.coyoteTimer = 0.13;
    } else {
      this.coyoteTimer = Math.max(0, this.coyoteTimer - dt);
    }

    if (input.consumeJump() && this.coyoteTimer > 0) {
      const kickerBonus = track.getKickerElevation(this.x, this.z) > 0.25 ? 2.8 : 0;
      this.vy = Math.max(this.vy, 0) + 6.2 + kickerBonus;
      this.isAirborne = true;
      this.coyoteTimer = 0;
      this.events.jumped = true;
    }

    // 4. Horizontal forces
    const gravity = 25.5; // Tuned for crisp arcade-sim alpine hangtime & downhill acceleration

    if (!this.isAirborne) {
      // Gravity projected onto slope plane (g_tangent = g - (g·N)N)
      const slopeAccX = gravity * this.tmpNormal.y * this.tmpNormal.x;
      const slopeAccZ = gravity * this.tmpNormal.y * this.tmpNormal.z;

      // Extra alpine downhill drive so gameplay stays fast and exhilarating (~75-138 km/h)
      const tuckDrive = this.tuck * 10.2 + this.nearMissBoost * 9.0;
      const baseDrive = lerp(3.4, 5.2, this.groomFactor) + this.iceFactor * 1.15;

      this.vx += (slopeAccX + fwdX * (baseDrive + tuckDrive)) * dt;
      this.vz += (slopeAccZ + fwdZ * (baseDrive + tuckDrive)) * dt;

      // Decompose velocity into ski forward and lateral components
      let vFwd = this.vx * fwdX + this.vz * fwdZ;
      let vLat = this.vx * rightX + this.vz * rightZ;

      // Lateral carving bite: strong rail grip on corduroy, crisp drift on glazed ice, floaty in powder
      const iceSlip = lerp(1.0, 0.56, this.iceFactor);
      const lateralGrip =
        lerp(3.6, 10.8, this.groomFactor) * iceSlip * (1.0 - this.brake * 0.58);
      const latKill = Math.exp(-lateralGrip * dt);
      const oldLat = vLat;
      vLat *= latKill;

      // Carving energy transfer: slight speed bleed on hard arcs, strong bleed on hockey-stop
      const carveDrag = Math.abs(this.edgeAngle) * lerp(0.24, 0.085, this.groomFactor);
      const aeroDrag = lerp(0.0056, 0.0034, this.tuck); // Aerodynamic tuck pushes top speed higher
      const snowDrag = lerp(0.26, 0.035, this.groomFactor) * lerp(1.0, 0.55, this.iceFactor);
      const brakeDrag = this.brake * lerp(2.8, 4.6, this.groomFactor) * lerp(1.0, 0.72, this.iceFactor);

      const totalDrag = snowDrag + carveDrag + brakeDrag + aeroDrag * Math.max(0, vFwd);
      vFwd = Math.max(4.5, vFwd * Math.exp(-totalDrag * dt));

      // Recompose world XZ velocity
      this.vx = fwdX * vFwd + rightX * vLat;
      this.vz = fwdZ * vFwd + rightZ * vLat;

      // Intensity metrics for audio, trail depth, powder plumes, snow chunks, and delicate visor specks
      const latSlip = Math.abs(oldLat) / Math.max(8, vFwd);
      const speedWork = clamp(vFwd / 20, 0.15, 1.15);
      this.carveIntensity = clamp(
        Math.abs(this.edgeAngle) * clamp(vFwd / 22, 0.2, 1.0) + latSlip * 0.85,
        0,
        1
      );
      this.hockeyStopWall = clamp(
        this.brake * speedWork * (0.95 + powderFactor * 0.55) * (1.0 - this.iceFactor * 0.35),
        0,
        1.5
      );
      this.sprayIntensity = clamp(
        this.carveIntensity * (0.35 + powderFactor * 0.98) +
          this.hockeyStopWall * 1.15,
        0,
        1.65
      );
      this.goggleSplashRate = clamp(
        this.hockeyStopWall * (0.65 + powderFactor * 0.75) +
          powderFactor * this.carveIntensity * 0.62,
        0,
        1.5
      );
    } else {
      // Redirect momentum towards the skis, without adding speed or turning
      // the full carving arc in mid-air. Neutral input preserves the jump line.
      const airDrag = Math.exp(-0.08 * dt);
      const lateral = this.vx * rightX + this.vz * rightZ;
      const turn = clamp(lateral * 4.5, -16, 16) * Math.abs(steerInput) * dt / Math.max(this.speed, 1);
      const cos = Math.cos(turn) * airDrag;
      const sin = Math.sin(turn) * airDrag;
      const vx = this.vx;
      this.vx = vx * cos + this.vz * sin;
      this.vz = this.vz * cos - vx * sin;

      this.carveIntensity = lerp(this.carveIntensity, 0, clamp(dt * 8, 0, 1));
      this.sprayIntensity = lerp(this.sprayIntensity, 0, clamp(dt * 12, 0, 1));
      this.hockeyStopWall = lerp(this.hockeyStopWall, 0, clamp(dt * 14, 0, 1));
      this.goggleSplashRate = 0;
    }

    // 5. Integrate position & vertical terrain tracking / kicker launch
    const prevX = this.x;
    const prevZ = this.z;
    this.x += this.vx * dt;
    this.z += this.vz * dt;

    // Prevent drifting past extreme outer valley bounds
    const cx = track.getCenterX(this.z);
    const maxOffset = track.getGroomHalfWidth(this.z) + 34.0;
    const dxCenter = this.x - cx;
    if (Math.abs(dxCenter) > maxOffset) {
      const sign = dxCenter > 0 ? 1 : -1;
      this.x = cx + sign * maxOffset;
      if (this.vx * sign > 0) this.vx *= -0.35;
    }

    const newGroundY = track.getHeight(this.x, this.z);
    const horizStep = Math.hypot(this.x - prevX, this.z - prevZ);
    const groundRiseRate = (newGroundY - this.lastGroundHeight) / Math.max(dt, 0.001);

    if (!this.isAirborne) {
      // Detect cresting a kicker lip or steep roller drop at high speed!
      const kickerNow = track.getKickerElevation(this.x, this.z);
      const kickerPrev = track.getKickerElevation(prevX, prevZ);
      const leftKickerLip = kickerPrev > 0.7 && kickerNow < kickerPrev - 0.15;

      if (leftKickerLip || (this.prevSlopePitch > 1.8 && groundRiseRate < this.prevSlopePitch - 5.5)) {
        this.vy = Math.max(this.prevSlopePitch * 0.92, 5.2);
        this.isAirborne = true;
        this.y += this.vy * dt;
        this.events.jumped = true;
      } else {
        this.y = newGroundY;
        this.vy = groundRiseRate;
      }
      this.prevSlopePitch = groundRiseRate;
    } else {
      this.vy -= gravity * dt;
      this.y += this.vy * dt;
      this.airtime += dt;
      this.totalAirtime += dt;

      if (this.y <= newGroundY) {
        const impactVel = Math.max(0, groundRiseRate - this.vy);
        this.y = newGroundY;
        this.vy = groundRiseRate;
        this.isAirborne = false;
        if (this.airtime > 0.14) {
          const impact = clamp(impactVel / 13.5, 0.22, 1.0);
          this.events.landedImpact = impact;
          this.landingBurst = Math.max(this.landingBurst, impact);
          // Fan burst of snow powder & delicate specks on landing
          this.sprayIntensity = Math.min(1.65, this.sprayIntensity + impact * 1.25);
          this.goggleSplashRate = Math.min(
            1.5,
            this.goggleSplashRate + impact * (0.45 + powderFactor * 0.85)
          );
        }
        this.airtime = 0;
      }
    }

    this.lastGroundHeight = newGroundY;

    // 6. Update speed readouts
    this.speed = Math.hypot(this.vx, this.vz);
    this.speedKmh = this.speed * 3.6;
    if (this.speedKmh > this.maxSpeedKmh) {
      this.maxSpeedKmh = this.speedKmh;
    }

    // 7. Record live carving trail ring buffer when grounded
    if (!this.isAirborne && horizStep > 0.01) {
      const distSinceTrail = Math.hypot(this.x - this.lastTrailX, this.z - this.lastTrailZ);
      if (distSinceTrail >= 0.72) {
        this.pushTrailSample(rightX, rightZ, powderFactor);
        this.lastTrailX = this.x;
        this.lastTrailZ = this.z;
      }
    }

    // 8. Collision & Near-Miss detection against nearby chunk obstacles
    this.checkObstacles(obstacles, rightX, rightZ);
  }

  private pushTrailSample(rightX: number, rightZ: number, powderFactor: number): void {
    const halfStance = 0.24; // 48cm stance between left and right skis
    const leftX = this.x - rightX * halfStance;
    const leftZ = this.z - rightZ * halfStance;
    const rX = this.x + rightX * halfStance;
    const rZ = this.z + rightZ * halfStance;

    const depth = clamp(
      (0.32 + this.carveIntensity * 0.48 + this.brake * 0.62 + powderFactor * 0.36) *
        lerp(1.0, 0.45, this.iceFactor),
      0.2,
      1.0
    );
    const width = 0.16 + this.brake * 0.34 + powderFactor * 0.12;

    this.trailA[this.trailHead].set(leftX, leftZ, rX, rZ);
    this.trailB[this.trailHead].set(depth, width, 1.0, 0.0);
    this.trailHead = (this.trailHead + 1) % TRAIL_BUFFER_SIZE;

    // Recompute tight XZ AABB across active trail entries (~32 iterations, zero allocations)
    let minX = 1e6;
    let maxX = -1e6;
    let minZ = 1e6;
    let maxZ = -1e6;
    for (let i = 0; i < TRAIL_BUFFER_SIZE; i++) {
      if (this.trailB[i].z < 0.5) continue;
      const a = this.trailA[i];
      const pad = this.trailB[i].y * 1.4;
      const lx = Math.min(a.x, a.z) - pad;
      const hx = Math.max(a.x, a.z) + pad;
      const lz = Math.min(a.y, a.w) - pad;
      const hz = Math.max(a.y, a.w) + pad;
      if (lx < minX) minX = lx;
      if (hx > maxX) maxX = hx;
      if (lz < minZ) minZ = lz;
      if (hz > maxZ) maxZ = hz;
    }
    this.trailBounds.set(minX, maxX, minZ, maxZ);
  }

  private checkObstacles(
    obstacles: readonly ObstacleCollider[],
    rightX: number,
    rightZ: number
  ): void {
    const skierRadius = 0.36;

    for (let i = 0; i < obstacles.length; i++) {
      const obs = obstacles[i];
      // Fast Z culling first
      const dz = obs.z - this.z;
      if (dz > 5.0 || dz < -5.0) continue;

      const dx = obs.x - this.x;
      const distSq = dx * dx + dz * dz;
      const hitDist = obs.radius + skierRadius;
      const clearanceRadius = obs.radius + NEAR_MISS_DISTANCE_M;

      if (distSq > clearanceRadius * clearanceRadius) continue;

      // Check vertical clearance (can jump over low rocks!)
      if (this.y > obs.y + obs.height - 0.15) continue;

      const dist = Math.sqrt(distSq);
      if (dist < hitDist) {
        // Direct impact crash!
        this.crashed = true;
        this.events.crashed = true;
        this.vx *= 0.15;
        this.vz *= 0.15;
        return;
      }

      // Near-miss: passing closer than 1.6m from obstacle edge at > 55 km/h
      const canNearMiss =
        obs.kind === 'tree' ||
        obs.kind === 'rock' ||
        obs.kind === 'lamp' ||
        obs.kind === 'cannon';
      if (
        !obs.nearMissed &&
        canNearMiss &&
        this.speedKmh >= NEAR_MISS_SPEED_KMH &&
        dz > -0.6
      ) {
        obs.nearMissed = true;
        const sideDot = dx * rightX + dz * rightZ;
        const edgeGap = Math.max(0, dist - obs.radius);
        this.nearMissEventObj.side = sideDot >= 0 ? 1 : -1;
        this.nearMissEventObj.closeness = clamp(1.0 - edgeGap / NEAR_MISS_DISTANCE_M, 0.15, 1.0);
        this.nearMissEventObj.speedKmh = this.speedKmh;
        this.events.nearMiss = this.nearMissEventObj;
        this.triggerNearMissBoost();
      }
    }
  }
}
