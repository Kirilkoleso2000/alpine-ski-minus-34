import * as THREE from 'three';
import { clamp, lerp } from '../core/rng';
import { GameSettings } from '../core/types';
import { SkiPhysics } from '../physics/skiPhysics';

/**
 * Helmet-mounted GoPro action camera with dynamic focal-length FOV (18mm -> 15mm with speed),
 * inertial horizon roll, landing suspension spring, corduroy chatter, near-miss impulse,
 * and a smoothly lagging night headlamp (SpotLight + volumetric cone).
 */
export class HelmetCamera {
  public readonly camera: THREE.PerspectiveCamera;
  public readonly headlamp: THREE.SpotLight;
  public readonly headlampTarget: THREE.Object3D;
  public readonly lightConeMesh: THREE.Mesh;

  // Exposed for custom GLSL shaders (snow, trees, rocks)
  public readonly headlampPos = new THREE.Vector3();
  public readonly headlampDir = new THREE.Vector3(0, -0.2, -1);
  public headlampIntensity = 0;

  // Camera spring & inertia state
  private currentRoll = 0;
  private currentPitch = -0.22;
  private currentYaw = 0;
  private currentEyeHeight = 1.62;
  private currentFov = 68;

  private springOffset = 0;
  private springVel = 0;

  private nearMissImpulseRoll = 0;
  private nearMissImpulseYaw = 0;
  private crashShake = 0;
  private chatterPhase = 0;

  // Lagged headlamp orientation
  private lampYaw = 0;
  private lampPitch = -0.24;

  // Zero-alloc scratch
  private readonly tmpEuler = new THREE.Euler(0, 0, 0, 'YXZ');
  private readonly tmpQuat = new THREE.Quaternion();
  private readonly coneMat: THREE.ShaderMaterial;

  constructor(aspect: number) {
    this.camera = new THREE.PerspectiveCamera(68, aspect, 0.08, 1800);

    // Night headlamp SpotLight (tuned so close-range PBR skis stay richly detailed, never blown out;
    // snow, trees, rocks, and particles use high-range evalHeadlamp in GLSL directly)
    this.headlamp = new THREE.SpotLight(0xdff2ff, 0, 65, Math.PI / 4.2, 0.72, 1.1);
    this.headlampTarget = new THREE.Object3D();
    this.headlamp.target = this.headlampTarget;

    // Volumetric headlamp cone mesh (additive Fresnel-faded beam visible in Night preset)
    const coneLen = 42;
    const coneRadius = 11.5;
    const coneGeo = new THREE.ConeGeometry(coneRadius, coneLen, 28, 1, true);
    // Shift apex to origin and orient along -Z
    coneGeo.translate(0, -coneLen * 0.5, 0);
    coneGeo.rotateX(Math.PI * 0.5);

    this.coneMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      side: THREE.DoubleSide,
      uniforms: {
        uIntensity: { value: 0.0 },
        uColor: { value: new THREE.Color(0xc8e7ff) },
        uTime: { value: 0.0 },
      },
      vertexShader: /* glsl */ `
        varying vec3 vLocalPos;
        varying vec3 vNormalView;
        varying vec3 vViewPos;
        void main() {
          vLocalPos = position;
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vViewPos = -mvPos.xyz;
          vNormalView = normalize(normalMatrix * normal);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uIntensity;
        uniform vec3 uColor;
        uniform float uTime;
        varying vec3 vLocalPos;
        varying vec3 vNormalView;
        varying vec3 vViewPos;

        void main() {
          if (uIntensity <= 0.001) discard;
          float dist = clamp(-vLocalPos.z / 42.0, 0.0, 1.0);
          // Fade out near camera lens and far at end of beam
          float nearFade = smoothstep(0.02, 0.14, dist);
          float farFade = pow(1.0 - dist, 2.1);

          // Soft volumetric edge falloff using view-space normal dot view vector
          vec3 V = normalize(vViewPos);
          float edge = abs(dot(normalize(vNormalView), V));
          float softEdge = pow(edge, 1.75);

          // Subtle shimmering air-dust turbulence inside light cone
          float dust = 0.88 + 0.12 * sin(vLocalPos.z * 0.45 - uTime * 5.0 + vLocalPos.x * 0.9);
          float alpha = nearFade * farFade * softEdge * uIntensity * 0.14 * dust;
          gl_FragColor = vec4(uColor * alpha * 1.6, alpha);
        }
      `,
    });

    this.lightConeMesh = new THREE.Mesh(coneGeo, this.coneMat);
    this.lightConeMesh.frustumCulled = false;
    this.lightConeMesh.visible = false;
  }

  public addToScene(scene: THREE.Scene): void {
    scene.add(this.headlamp);
    scene.add(this.headlampTarget);
    scene.add(this.lightConeMesh);
  }

  public resize(aspect: number): void {
    this.camera.aspect = aspect;
    this.camera.updateProjectionMatrix();
  }

  public reset(physics: SkiPhysics): void {
    this.currentRoll = 0;
    this.currentPitch = -0.22;
    this.currentYaw = physics.yaw;
    this.currentEyeHeight = 1.62;
    this.springOffset = 0;
    this.springVel = 0;
    this.nearMissImpulseRoll = 0;
    this.nearMissImpulseYaw = 0;
    this.crashShake = 0;
    this.lampYaw = physics.yaw;
    this.lampPitch = -0.24;
  }

  public applyNearMiss(side: number, closeness: number): void {
    // Quick flinch away from the grazed spruce/rock
    this.nearMissImpulseRoll = -side * (0.09 + closeness * 0.08);
    this.nearMissImpulseYaw = side * (0.04 + closeness * 0.035);
  }

  public applyCrash(): void {
    this.crashShake = 1.0;
    this.springVel = -4.2;
  }

  public update(
    dt: number,
    elapsed: number,
    physics: SkiPhysics,
    settings: GameSettings,
    nightFactor: number
  ): void {
    // 1. Trigger landing suspension impulse
    if (physics.events.landedImpact > 0) {
      this.springVel -= 3.4 + physics.events.landedImpact * 4.8;
    }

    // Damped spring-mass suspension for landing compression & knee absorption
    const stiffness = 62.0;
    const damping = 10.5;
    const springAcc = -stiffness * this.springOffset - damping * this.springVel;
    this.springVel += springAcc * dt;
    this.springOffset = clamp(this.springOffset + this.springVel * dt, -0.52, 0.24);

    // Decay transient impulses
    const decay = Math.exp(-8.5 * dt);
    this.nearMissImpulseRoll *= decay;
    this.nearMissImpulseYaw *= decay;
    this.crashShake = Math.max(0, this.crashShake - dt * 2.2);

    // 2. Dynamic focal length FOV: base focalMm (e.g. 18mm) widens by up to 3mm (to 15mm) at high speed!
    const speedNorm = clamp((physics.speedKmh - 25) / 105, 0, 1);
    const effectiveFocalMm = clamp(
      settings.focalMm - speedNorm * 3.0 - physics.nearMissBoost * 1.15,
      11.5,
      30.0
    );
    // 35mm full-frame vertical sensor height = 24mm
    const targetFov = clamp(
      2.0 * Math.atan(24.0 / (2.0 * effectiveFocalMm)) * (180.0 / Math.PI),
      46.0,
      102.0
    );
    this.currentFov = lerp(this.currentFov, targetFov, clamp(dt * 6.5, 0, 1));
    if (Math.abs(this.camera.fov - this.currentFov) > 0.02) {
      this.camera.fov = this.currentFov;
      this.camera.updateProjectionMatrix();
    }

    // 3. Helmet eye height (lowers smoothly into aerodynamic tuck)
    const targetHeight = lerp(1.62, 1.16, physics.tuck);
    this.currentEyeHeight = lerp(this.currentEyeHeight, targetHeight, clamp(dt * 8.0, 0, 1));

    // 4. Corduroy micro-chatter & crash camera shake
    this.chatterPhase += dt * (28.0 + physics.speed * 1.9);
    const corduroyChatter = !physics.isAirborne
      ? physics.groomFactor *
        clamp(physics.speedKmh / 100, 0, 1) *
        (0.008 + physics.carveIntensity * 0.012)
      : 0;
    const chatterY = Math.sin(this.chatterPhase) * corduroyChatter;
    const chatterRoll = Math.cos(this.chatterPhase * 1.37) * corduroyChatter * 0.45;
    const shakeAmt = this.crashShake * this.crashShake * 0.24;
    const shakeX = Math.sin(elapsed * 53.0) * shakeAmt;
    const shakeY = Math.cos(elapsed * 61.0) * shakeAmt;

    // 5. Inertial camera orientation: look down the slope, roll into carving arcs
    const targetYaw = physics.yaw - physics.edgeAngle * 0.08 + this.nearMissImpulseYaw;
    this.currentYaw = lerp(this.currentYaw, targetYaw, clamp(dt * 11.0, 0, 1));

    // Pitch looks naturally down the ~17 deg slope, slightly lifting on takeoff and dipping slightly on tuck
    const airPitch = physics.isAirborne ? clamp(physics.vy * 0.018, -0.1, 0.14) : 0;
    const targetPitch = -0.25 - physics.tuck * 0.045 + airPitch + this.springOffset * 0.22;
    this.currentPitch = lerp(this.currentPitch, targetPitch, clamp(dt * 7.5, 0, 1));

    // Inertial horizon roll (banking right = negative Z roll in Three.js camera space)
    const targetRoll =
      -physics.edgeAngle * (0.19 + speedNorm * 0.11) +
      this.nearMissImpulseRoll +
      chatterRoll;
    this.currentRoll = lerp(this.currentRoll, targetRoll, clamp(dt * 7.5, 0, 1));

    // Position camera above skier boots (leaning slightly inward on carving edge)
    const rightX = Math.cos(this.currentYaw);
    const rightZ = -Math.sin(this.currentYaw);
    const bodyLeanOffset = physics.edgeAngle * 0.34;

    this.camera.position.set(
      physics.x + rightX * bodyLeanOffset + shakeX,
      physics.y + this.currentEyeHeight + this.springOffset + chatterY + shakeY,
      physics.z + rightZ * bodyLeanOffset
    );

    this.tmpEuler.set(this.currentPitch, this.currentYaw, this.currentRoll, 'YXZ');
    this.camera.quaternion.setFromEuler(this.tmpEuler);

    // 6. Night headlamp with smooth helmet gaze lag
    this.lampYaw = lerp(this.lampYaw, this.currentYaw, clamp(dt * 5.2, 0, 1));
    this.lampPitch = lerp(this.lampPitch, this.currentPitch - 0.03, clamp(dt * 5.2, 0, 1));

    this.headlampIntensity = nightFactor;
    this.headlamp.intensity = nightFactor * 4.2;

    // Place headlamp slightly above camera (mounted on helmet brow)
    this.headlampPos.set(
      this.camera.position.x,
      this.camera.position.y + 0.16,
      this.camera.position.z
    );
    this.headlamp.position.copy(this.headlampPos);

    const cosP = Math.cos(this.lampPitch);
    this.headlampDir
      .set(-Math.sin(this.lampYaw) * cosP, Math.sin(this.lampPitch), -Math.cos(this.lampYaw) * cosP)
      .normalize();

    this.headlampTarget.position
      .copy(this.headlampPos)
      .addScaledVector(this.headlampDir, 25.0);
    this.headlampTarget.updateMatrixWorld();

    // Update volumetric beam cone
    this.lightConeMesh.visible = nightFactor > 0.01;
    if (this.lightConeMesh.visible) {
      this.lightConeMesh.position.copy(this.headlampPos);
      this.tmpEuler.set(this.lampPitch, this.lampYaw, 0, 'YXZ');
      this.tmpQuat.setFromEuler(this.tmpEuler);
      this.lightConeMesh.quaternion.copy(this.tmpQuat);
      this.coneMat.uniforms.uIntensity.value = nightFactor;
      this.coneMat.uniforms.uTime.value = elapsed;
    }
  }
}
