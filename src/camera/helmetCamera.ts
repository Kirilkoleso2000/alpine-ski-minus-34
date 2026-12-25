import * as THREE from 'three';
import { clamp, lerp } from '../core/rng';
import { GameSettings } from '../core/types';
import { SkiPhysics } from '../physics/skiPhysics';

/**
 * Helmet-mounted GoPro action camera with dynamic focal-length FOV (e.g., 18mm -> 15mm with speed),
 * inertial horizon roll, landing suspension spring, corduroy chatter, near-miss impulse,
 * and a smoothly lagging Night LED headlamp (SpotLight + visible dual-shell volumetric light cone).
 */
export class HelmetCamera {
  public readonly camera: THREE.PerspectiveCamera;
  public readonly headlamp: THREE.SpotLight;
  public readonly headlampTarget: THREE.Object3D;
  public readonly lightConeGroup = new THREE.Group();

  // Exposed for custom GLSL shaders (snow, trees, rocks, particles)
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
  private lampPitch = -0.22;

  // Zero-alloc scratch
  private readonly tmpEuler = new THREE.Euler(0, 0, 0, 'YXZ');
  private readonly tmpQuat = new THREE.Quaternion();
  private readonly coneUniforms: {
    uIntensity: { value: number };
    uTime: { value: number };
  };

  constructor(aspect: number) {
    this.camera = new THREE.PerspectiveCamera(68, aspect, 0.08, 1900);

    // Night headlamp SpotLight (balanced for close-range PBR skis/poles; world GLSL shaders use evalHeadlamp directly)
    this.headlamp = new THREE.SpotLight(0xd8eeff, 0, 55, Math.PI / 4.2, 0.72, 1.25);
    this.headlampTarget = new THREE.Object3D();
    this.headlamp.target = this.headlampTarget;

    // Dual-shell volumetric forward-scattered headlamp beam (inner intense core + outer misty spill)
    // Uses axial distance falloff rather than grazing dot(N,V) so the volumetric cone is clearly visible from helmet POV!
    this.coneUniforms = {
      uIntensity: { value: 0.0 },
      uTime: { value: 0.0 },
    };

    const buildVolumetricShell = (
      length: number,
      radius: number,
      opacityScale: number,
      colorHex: number
    ): THREE.Mesh => {
      const geo = new THREE.ConeGeometry(radius, length, 24, 1, true);
      geo.translate(0, -length * 0.5, 0);
      geo.rotateX(Math.PI * 0.5);

      const mat = new THREE.ShaderMaterial({
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
        uniforms: {
          uIntensity: this.coneUniforms.uIntensity,
          uTime: this.coneUniforms.uTime,
          uColor: { value: new THREE.Color(colorHex) },
          uLength: { value: length },
          uOpacity: { value: opacityScale },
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
          uniform float uTime;
          uniform vec3 uColor;
          uniform float uLength;
          uniform float uOpacity;

          varying vec3 vLocalPos;
          varying vec3 vNormalView;
          varying vec3 vViewPos;

          void main() {
            if (uIntensity <= 0.002) discard;

            float zDist = -vLocalPos.z;
            float distNorm = clamp(zDist / uLength, 0.0, 1.0);

            // Fade smoothly right in front of goggles (0.5m -> 3.5m) and taper softly down the slope
            float nearFade = smoothstep(0.03, 0.16, distNorm);
            float farFade = pow(1.0 - distNorm, 1.95);

            // Soft grazing-edge feathering that stays luminous even when viewed near the cone apex
            vec3 V = normalize(vViewPos);
            float viewEdge = abs(dot(normalize(vNormalView), V));
            float softWall = smoothstep(0.0, 0.42, viewEdge + 0.18);

            // Swirling freezing air-mist turbulence streaming through the headlamp beam
            float mist1 = sin(vLocalPos.z * 0.38 - uTime * 6.5 + vLocalPos.x * 0.85) * 0.5 + 0.5;
            float mist2 = cos(vLocalPos.z * 0.72 - uTime * 10.2 - vLocalPos.y * 1.1) * 0.5 + 0.5;
            float mist = 0.72 + 0.28 * (mist1 * 0.6 + mist2 * 0.4);

            float alpha = nearFade * farFade * softWall * uIntensity * uOpacity * mist;
            gl_FragColor = vec4(uColor * alpha * 1.35, alpha);
          }
        `,
      });

      const mesh = new THREE.Mesh(geo, mat);
      mesh.frustumCulled = false;
      mesh.renderOrder = 8;
      return mesh;
    };

    const innerCore = buildVolumetricShell(38, 3.8, 0.24, 0xdcf0ff);
    const outerSpill = buildVolumetricShell(46, 9.2, 0.13, 0x8cc2f8);
    this.lightConeGroup.add(innerCore, outerSpill);
    this.lightConeGroup.visible = false;
  }

  public addToScene(scene: THREE.Scene): void {
    scene.add(this.headlamp);
    scene.add(this.headlampTarget);
    scene.add(this.lightConeGroup);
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
    this.lampPitch = -0.20;
  }

  public applyNearMiss(side: number, closeness: number): void {
    // Quick adrenaline flinch away from grazed spruce/rock
    this.nearMissImpulseRoll = -side * (0.095 + closeness * 0.085);
    this.nearMissImpulseYaw = side * (0.042 + closeness * 0.036);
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
    // 1. Trigger velocity-proportional landing knee-compression spring
    if (physics.events.landedImpact > 0) {
      this.springVel -= 1.8 + physics.events.landedImpact * 4.0;
    }

    // Damped spring-mass suspension for knee-flex landing compression & elastic rebound
    const stiffness = 58.0;
    const damping = 12.0;
    const springAcc = -stiffness * this.springOffset - damping * this.springVel;
    this.springVel += springAcc * dt;
    this.springOffset = clamp(this.springOffset + this.springVel * dt, -0.58, 0.26);

    // Decay transient impulses
    const decay = Math.exp(-8.5 * dt);
    this.nearMissImpulseRoll *= decay;
    this.nearMissImpulseYaw *= decay;
    this.crashShake = Math.max(0, this.crashShake - dt * 2.2);

    // 2. Dynamic focal length FOV: base focalMm (15..20mm, default 18mm) widens down to 14.5mm in high-speed tuck!
    const speedNorm = clamp((physics.speedKmh - 25) / 105, 0, 1);
    const effectiveFocalMm = clamp(
      settings.focalMm - speedNorm * 2.25 - physics.tuck * 1.45 - physics.nearMissBoost * 1.1,
      11.5,
      24.0
    );
    // 35mm full-frame vertical sensor height = 24mm
    const targetFov = clamp(
      2.0 * Math.atan(24.0 / (2.0 * effectiveFocalMm)) * (180.0 / Math.PI),
      52.0,
      104.0
    );
    this.currentFov = lerp(this.currentFov, targetFov, clamp(dt * 6.5, 0, 1));
    if (Math.abs(this.camera.fov - this.currentFov) > 0.02) {
      this.camera.fov = this.currentFov;
      this.camera.updateProjectionMatrix();
    }

    // 3. Helmet eye height (lowers smoothly into aerodynamic tuck, dips subtly on hard hockey-stop crouch)
    const targetHeight = lerp(1.62, 1.12, physics.tuck) - physics.brake * 0.14;
    this.currentEyeHeight = lerp(this.currentEyeHeight, targetHeight, clamp(dt * 8.2, 0, 1));

    // 4. Corduroy / glazed ice micro-chatter, hockey-stop snow resistance shudder, & crash shake
    const chatterFreq = 28.0 + physics.speed * 1.95 + physics.iceFactor * 16.0;
    this.chatterPhase += dt * chatterFreq;
    const hardpackAmp = !physics.isAirborne
      ? (physics.groomFactor + physics.iceFactor * 0.65) *
        clamp(physics.speedKmh / 95, 0, 1) *
        (0.003 + physics.carveIntensity * 0.004 + physics.tuck * 0.002)
      : 0;
    const brakeShudder = !physics.isAirborne ? physics.hockeyStopWall * 0.009 : 0;
    const chatterY =
      Math.sin(this.chatterPhase) * hardpackAmp +
      Math.sin(elapsed * 44.0) * brakeShudder;
    const chatterX = Math.cos(elapsed * 39.0) * brakeShudder * 0.85;
    const chatterRoll =
      Math.cos(this.chatterPhase * 1.37) * hardpackAmp * 0.45 +
      Math.sin(elapsed * 34.0) * brakeShudder * 1.25;

    const shakeAmt = this.crashShake * this.crashShake * 0.24;
    const shakeX = Math.sin(elapsed * 53.0) * shakeAmt;
    const shakeY = Math.cos(elapsed * 61.0) * shakeAmt;

    // 5. Inertial camera orientation: look down the slope, bank into carving arcs, lean back on hockey-stop G-force
    const targetYaw = physics.yaw - physics.edgeAngle * 0.085 + this.nearMissImpulseYaw;
    this.currentYaw = lerp(this.currentYaw, targetYaw, clamp(dt * 11.0, 0, 1));

    const airPitch = physics.isAirborne ? clamp(physics.vy * 0.018, -0.1, 0.14) : 0;
    const brakeLeanBack = physics.brake * 0.075 * clamp(physics.speedKmh / 45, 0, 1);
    const targetPitch =
      -0.25 - physics.tuck * 0.055 + brakeLeanBack + airPitch + this.springOffset * 0.24;
    this.currentPitch = lerp(this.currentPitch, targetPitch, clamp(dt * 7.8, 0, 1));

    const targetRoll =
      -physics.edgeAngle * (0.20 + speedNorm * 0.12) -
      physics.skidAngle * 0.08 +
      this.nearMissImpulseRoll +
      chatterRoll;
    this.currentRoll = lerp(this.currentRoll, targetRoll, clamp(dt * 7.8, 0, 1));

    const rightX = Math.cos(this.currentYaw);
    const rightZ = -Math.sin(this.currentYaw);
    const bodyLeanOffset = physics.edgeAngle * 0.36;

    this.camera.position.set(
      physics.x + rightX * bodyLeanOffset + chatterX + shakeX,
      physics.y + this.currentEyeHeight + this.springOffset + chatterY + shakeY,
      physics.z + rightZ * bodyLeanOffset
    );

    this.tmpEuler.set(this.currentPitch, this.currentYaw, this.currentRoll, 'YXZ');
    this.camera.quaternion.setFromEuler(this.tmpEuler);

    // 6. Night helmet LED headlamp with smooth gaze inertia lag
    this.lampYaw = lerp(this.lampYaw, this.currentYaw, clamp(dt * 5.0, 0, 1));
    this.lampPitch = lerp(this.lampPitch, this.currentPitch + 0.015, clamp(dt * 5.0, 0, 1));

    this.headlampIntensity = nightFactor;
    this.headlamp.intensity = nightFactor * 3.2;

    // Mount headlamp slightly above & forward of helmet brow so volumetric cone frames upper view cleanly
    this.headlampPos.set(
      this.camera.position.x,
      this.camera.position.y + 0.26,
      this.camera.position.z
    );
    this.headlamp.position.copy(this.headlampPos);

    const cosP = Math.cos(this.lampPitch);
    this.headlampDir
      .set(-Math.sin(this.lampYaw) * cosP, Math.sin(this.lampPitch), -Math.cos(this.lampYaw) * cosP)
      .normalize();

    this.headlampTarget.position
      .copy(this.headlampPos)
      .addScaledVector(this.headlampDir, 28.0);
    this.headlampTarget.updateMatrixWorld();

    // Update dual-shell volumetric beam cone
    this.lightConeGroup.visible = nightFactor > 0.01;
    if (this.lightConeGroup.visible) {
      this.lightConeGroup.position
        .copy(this.headlampPos)
        .addScaledVector(this.headlampDir, 0.35);
      this.tmpEuler.set(this.lampPitch, this.lampYaw, 0, 'YXZ');
      this.tmpQuat.setFromEuler(this.tmpEuler);
      this.lightConeGroup.quaternion.copy(this.tmpQuat);
      this.coneUniforms.uIntensity.value = nightFactor;
      this.coneUniforms.uTime.value = elapsed;
    }
  }

  public dispose(): void {
    this.lightConeGroup.traverse((obj) => {
      if (obj instanceof THREE.Mesh) {
        obj.geometry.dispose();
        if (Array.isArray(obj.material)) {
          obj.material.forEach((m) => m.dispose());
        } else {
          obj.material.dispose();
        }
      }
    });
  }
}
