import * as THREE from 'three';
import { GraphicsQuality } from '../core/types';
import { SkiPhysics } from '../physics/skiPhysics';
import { ALPINE_COMMON_GLSL } from '../shaders/atmosphereGlsl';
import { AtmosphereUniforms } from './atmosphere';

const POWDER_COUNT = 300;
const SNOW_VOLUME_COUNT = 1200;
const SNOW_VOLUME_MED = 680;
const SNOW_BOX_HALF_X = 28;
const SNOW_BOX_HALF_Y = 14;
const SNOW_BOX_HALF_Z = 34;

/**
 * Dual-layer HDR snow particle system (zero per-frame heap allocations):
 * 1. Backlit carving & hockey-stop powder spray plumes erupting from ski edges,
 *    lit by Henyey-Greenstein Mie solar backlighting or the dual-zone Night helmet SpotLight.
 * 2. 3D-wrapped ambient snowfall, glittering −34° airborne diamond ice dust,
 *    and brightly illuminated snow streaks rushing directly through the Night headlamp beam.
 */
export class AlpineParticles {
  public readonly group = new THREE.Group();

  // Carving powder spray ring pool
  private readonly sprayPositions = new Float32Array(POWDER_COUNT * 3);
  private readonly sprayVelocities = new Float32Array(POWDER_COUNT * 3);
  private readonly sprayAges = new Float32Array(POWDER_COUNT);
  private readonly sprayLifes = new Float32Array(POWDER_COUNT);
  private readonly spraySizes = new Float32Array(POWDER_COUNT);
  private readonly sprayPosAttr: THREE.BufferAttribute;
  private readonly sprayAlphaAttr: THREE.BufferAttribute;
  private readonly spraySizeAttr: THREE.BufferAttribute;
  private readonly sprayAlphas = new Float32Array(POWDER_COUNT);
  private sprayCursor = 0;
  private emitAccum = 0;

  // Ambient snowfall / diamond ice dust volume
  private readonly airPositions = new Float32Array(SNOW_VOLUME_COUNT * 3);
  private readonly airSeeds = new Float32Array(SNOW_VOLUME_COUNT);
  private readonly airPosAttr: THREE.BufferAttribute;
  private readonly airPoints: THREE.Points;
  private activeAirCount = SNOW_VOLUME_COUNT;

  constructor(atmo: AtmosphereUniforms) {
    // 1. Backlit Carving Powder Plumes
    const sprayGeo = new THREE.BufferGeometry();
    this.sprayPosAttr = new THREE.BufferAttribute(this.sprayPositions, 3);
    this.sprayAlphaAttr = new THREE.BufferAttribute(this.sprayAlphas, 1);
    this.spraySizeAttr = new THREE.BufferAttribute(this.spraySizes, 1);
    this.sprayPosAttr.setUsage(THREE.DynamicDrawUsage);
    this.sprayAlphaAttr.setUsage(THREE.DynamicDrawUsage);
    this.spraySizeAttr.setUsage(THREE.DynamicDrawUsage);

    sprayGeo.setAttribute('position', this.sprayPosAttr);
    sprayGeo.setAttribute('aAlpha', this.sprayAlphaAttr);
    sprayGeo.setAttribute('aSize', this.spraySizeAttr);

    const sprayMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: {
        uSunDir: atmo.uSunDir,
        uSunColor: atmo.uSunColor,
        uSkyShadowColor: atmo.uSkyShadowColor,
        uSunMieColor: atmo.uSunMieColor,
        uHeadlampPos: atmo.uHeadlampPos,
        uHeadlampDir: atmo.uHeadlampDir,
        uHeadlampIntensity: atmo.uHeadlampIntensity,
      },
      vertexShader: /* glsl */ `
        attribute float aAlpha;
        attribute float aSize;
        varying float vAlpha;
        varying vec3 vWorldPos;

        void main() {
          vAlpha = aAlpha;
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
          vWorldPos = worldPos.xyz;
          vec4 mvPos = viewMatrix * worldPos;
          gl_PointSize = clamp(aSize * (440.0 / max(-mvPos.z, 0.8)), 2.0, 148.0);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        uniform vec3 uSkyShadowColor;
        uniform vec3 uSunMieColor;
        uniform vec3 uHeadlampPos;
        uniform vec3 uHeadlampDir;
        uniform float uHeadlampIntensity;

        varying float vAlpha;
        varying vec3 vWorldPos;

        ${ALPINE_COMMON_GLSL}

        void main() {
          if (vAlpha <= 0.005) discard;
          vec2 p = gl_PointCoord - 0.5;
          float r2 = dot(p, p);
          if (r2 > 0.25) discard;

          float soft = pow(1.0 - r2 * 4.0, 1.9);
          vec3 V = normalize(vWorldPos - cameraPosition);
          vec3 L = normalize(uSunDir);

          // Strong Henyey-Greenstein backlit Mie scattering so flying powder glows golden against sun!
          float backlit = clamp(miePhase(dot(V, L), 0.65) * 1.4, 0.0, 1.8);
          vec3 col = uSkyShadowColor * 0.65 + uSunColor * 0.48 + uSunMieColor * backlit * 0.95;

          // Blazing night headlamp illumination on erupting snow clouds!
          float lampMask = 0.0;
          vec3 toLamp = vec3(0.0, 1.0, 0.0);
          vec3 lampLight = evalHeadlamp(
            vWorldPos, -V, uHeadlampPos, uHeadlampDir, uHeadlampIntensity, lampMask, toLamp
          );
          col += lampLight * 1.25;

          gl_FragColor = vec4(col, soft * vAlpha * 0.64);
        }
      `,
    });

    const sprayPoints = new THREE.Points(sprayGeo, sprayMat);
    sprayPoints.frustumCulled = false;

    // 2. Ambient Snowfall, Glittering −34° Airborne Diamond Dust & Night Beam Flakes
    for (let i = 0; i < SNOW_VOLUME_COUNT; i++) {
      this.airPositions[i * 3] = (Math.random() * 2 - 1) * SNOW_BOX_HALF_X;
      this.airPositions[i * 3 + 1] = (Math.random() * 2 - 1) * SNOW_BOX_HALF_Y;
      this.airPositions[i * 3 + 2] = (Math.random() * 2 - 1) * SNOW_BOX_HALF_Z;
      this.airSeeds[i] = Math.random();
    }

    const airGeo = new THREE.BufferGeometry();
    this.airPosAttr = new THREE.BufferAttribute(this.airPositions, 3);
    this.airPosAttr.setUsage(THREE.DynamicDrawUsage);
    airGeo.setAttribute('position', this.airPosAttr);
    airGeo.setAttribute('aSeed', new THREE.BufferAttribute(this.airSeeds, 1));

    const airMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: atmo.uTime,
        uSunDir: atmo.uSunDir,
        uSunColor: atmo.uSunColor,
        uSkyShadowColor: atmo.uSkyShadowColor,
        uSunMieColor: atmo.uSunMieColor,
        uDiamondDust: atmo.uDiamondDust,
        uHeadlampPos: atmo.uHeadlampPos,
        uHeadlampDir: atmo.uHeadlampDir,
        uHeadlampIntensity: atmo.uHeadlampIntensity,
      },
      vertexShader: /* glsl */ `
        attribute float aSeed;
        uniform float uTime;
        uniform float uDiamondDust;
        uniform float uHeadlampIntensity;
        varying float vSeed;
        varying vec3 vWorldPos;
        varying float vDist;

        void main() {
          vSeed = aSeed;
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
          vWorldPos = worldPos.xyz;
          vec4 mvPos = viewMatrix * worldPos;
          vDist = -mvPos.z;
          float baseSize = mix(2.0, 4.4, aSeed) * mix(0.85, 1.45, max(uDiamondDust, uHeadlampIntensity * 0.9));
          gl_PointSize = clamp(baseSize * (18.0 / max(vDist, 1.0)), 1.5, 10.5);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        uniform vec3 uSkyShadowColor;
        uniform vec3 uSunMieColor;
        uniform float uDiamondDust;
        uniform vec3 uHeadlampPos;
        uniform vec3 uHeadlampDir;
        uniform float uHeadlampIntensity;

        varying float vSeed;
        varying vec3 vWorldPos;
        varying float vDist;

        ${ALPINE_COMMON_GLSL}

        void main() {
          vec2 p = gl_PointCoord - 0.5;
          float r2 = dot(p, p);
          if (r2 > 0.25) discard;

          // Crisp diamond crystal core + soft outer glow
          float soft = pow(1.0 - r2 * 4.0, 2.0);
          float core = smoothstep(0.055, 0.008, r2);
          // Fade out flakes closer than 2.4m so no giant blurry orb parks in center of goggles
          float distFade = smoothstep(2.4, 5.4, vDist) * (1.0 - smoothstep(22.0, 34.0, vDist));

          // Vivid shimmering −34° airborne diamond ice crystals catching solar forward scatter!
          vec3 V = normalize(vWorldPos - cameraPosition);
          vec3 L = normalize(uSunDir);
          float sunAlign = pow(max(dot(V, L), 0.0), 3.0);
          float twinkle = pow(0.5 + 0.5 * sin(uTime * (7.0 + vSeed * 11.0) + vSeed * 62.8), 5.0);
          float crystalGlint = twinkle * uDiamondDust * (1.4 + sunAlign * 3.5);

          vec3 baseCol = uSkyShadowColor * 0.42 + uSunColor * 0.56 + uSunMieColor * sunAlign * 0.65;
          vec3 col = baseCol * (0.85 + crystalGlint * 1.9) + vec3(1.1, 1.25, 1.5) * core * crystalGlint * 2.1;

          // Luminous snowflakes lighting up specifically inside the Night headlamp beam!
          float lampMask = 0.0;
          vec3 toLamp = vec3(0.0, 1.0, 0.0);
          vec3 lampLight = evalHeadlamp(
            vWorldPos, vec3(0.0, 1.0, 0.0), uHeadlampPos, uHeadlampDir, uHeadlampIntensity, lampMask, toLamp
          );
          col += lampLight * (1.85 + twinkle * 1.4);
          // Clamp HDR per-flake energy to 2.2 so bloom forms clean soft circles, never grid spikes
          col = min(col, vec3(2.2));

          // Outside the headlamp beam at night, keep snowflakes very faint so beam corridor pops dramatically
          float nightDim = mix(1.0, 0.08, uHeadlampIntensity);
          float alpha = (soft * 0.72 + core * 0.32) * distFade *
            (0.24 * nightDim + uDiamondDust * 0.42 * nightDim + lampMask * 1.55);
          gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.94));
        }
      `,
    });

    this.airPoints = new THREE.Points(airGeo, airMat);
    this.airPoints.frustumCulled = false;

    this.group.add(sprayPoints, this.airPoints);
  }

  public setQuality(quality: GraphicsQuality): void {
    this.activeAirCount = quality === 'high' ? SNOW_VOLUME_COUNT : SNOW_VOLUME_MED;
    this.airPoints.geometry.setDrawRange(0, this.activeAirCount);
  }

  public reset(camX: number, camY: number, camZ: number): void {
    for (let i = 0; i < POWDER_COUNT; i++) {
      this.sprayAges[i] = 999;
      this.sprayLifes[i] = 1;
      this.sprayAlphas[i] = 0;
    }
    this.sprayAlphaAttr.needsUpdate = true;

    for (let i = 0; i < SNOW_VOLUME_COUNT; i++) {
      this.airPositions[i * 3] = camX + (Math.random() * 2 - 1) * SNOW_BOX_HALF_X;
      this.airPositions[i * 3 + 1] = camY + (Math.random() * 2 - 1) * SNOW_BOX_HALF_Y;
      this.airPositions[i * 3 + 2] = camZ + (Math.random() * 2 - 1) * SNOW_BOX_HALF_Z;
    }
    this.airPosAttr.needsUpdate = true;
  }

  public update(
    dt: number,
    elapsed: number,
    physics: SkiPhysics,
    camX: number,
    camY: number,
    camZ: number
  ): void {
    // 1. Emit carving / hockey-stop powder plumes from outside ski edge
    if (!physics.isAirborne && physics.sprayIntensity > 0.14 && physics.speed > 5.0) {
      const rate = physics.sprayIntensity * 155.0;
      this.emitAccum += rate * dt;

      const rightX = Math.cos(physics.yaw);
      const rightZ = -Math.sin(physics.yaw);
      const fwdX = -Math.sin(physics.yaw);
      const fwdZ = -Math.cos(physics.yaw);
      const sprayDir = physics.edgeAngle >= 0 ? -1 : 1;

      while (this.emitAccum >= 1.0) {
        this.emitAccum -= 1.0;
        const idx = this.sprayCursor;
        this.sprayCursor = (this.sprayCursor + 1) % POWDER_COUNT;
        const p3 = idx * 3;

        const sideOffset = (Math.random() - 0.5) * 0.55 + sprayDir * 0.28;
        const backOffset = Math.random() * 0.65;
        this.sprayPositions[p3] = physics.x + rightX * sideOffset - fwdX * backOffset;
        this.sprayPositions[p3 + 1] = physics.y + 0.08 + Math.random() * 0.25;
        this.sprayPositions[p3 + 2] = physics.z + rightZ * sideOffset - fwdZ * backOffset;

        const outSpeed = (2.6 + Math.random() * 4.2) * (0.6 + physics.sprayIntensity * 0.75);
        const upSpeed = 1.6 + Math.random() * 3.2 * (0.6 + physics.sprayIntensity * 0.6);
        this.sprayVelocities[p3] =
          physics.vx * 0.48 + rightX * sprayDir * outSpeed + (Math.random() - 0.5) * 1.4;
        this.sprayVelocities[p3 + 1] = upSpeed;
        this.sprayVelocities[p3 + 2] =
          physics.vz * 0.48 + rightZ * sprayDir * outSpeed + (Math.random() - 0.5) * 1.4;

        this.sprayAges[idx] = 0;
        this.sprayLifes[idx] = 0.42 + Math.random() * 0.48;
        this.spraySizes[idx] = 0.36 + Math.random() * 0.54 * (0.7 + physics.sprayIntensity * 0.6);
      }
    }

    const drag = Math.exp(-2.8 * dt);
    for (let i = 0; i < POWDER_COUNT; i++) {
      const age = this.sprayAges[i] + dt;
      this.sprayAges[i] = age;
      const life = this.sprayLifes[i];
      if (age >= life) {
        this.sprayAlphas[i] = 0;
        continue;
      }

      const p3 = i * 3;
      this.sprayVelocities[p3] *= drag;
      this.sprayVelocities[p3 + 1] = (this.sprayVelocities[p3 + 1] - 6.8 * dt) * drag;
      this.sprayVelocities[p3 + 2] *= drag;

      this.sprayPositions[p3] += this.sprayVelocities[p3] * dt;
      this.sprayPositions[p3 + 1] += this.sprayVelocities[p3 + 1] * dt;
      this.sprayPositions[p3 + 2] += this.sprayVelocities[p3 + 2] * dt;

      const t = age / life;
      this.spraySizes[i] += dt * 0.65;
      this.sprayAlphas[i] = Math.sin(t * Math.PI) * (1.0 - t * 0.35);
    }

    this.sprayPosAttr.needsUpdate = true;
    this.sprayAlphaAttr.needsUpdate = true;
    this.spraySizeAttr.needsUpdate = true;

    // 2. Wrap ambient snowfall & diamond dust box smoothly around the moving camera
    const boxW = SNOW_BOX_HALF_X * 2;
    const boxH = SNOW_BOX_HALF_Y * 2;
    const boxD = SNOW_BOX_HALF_Z * 2;

    for (let i = 0; i < this.activeAirCount; i++) {
      const p3 = i * 3;
      const seed = this.airSeeds[i];

      const x = this.airPositions[p3] + Math.sin(elapsed * 1.1 + seed * 19.0) * 0.75 * dt;
      const y = this.airPositions[p3 + 1] - (1.2 + seed * 1.5) * dt;
      const z = this.airPositions[p3 + 2] + Math.cos(elapsed * 0.9 + seed * 13.0) * 0.55 * dt;

      let dx = x - camX;
      let dy = y - camY;
      let dz = z - camZ;

      if (dx > SNOW_BOX_HALF_X) dx -= boxW;
      else if (dx < -SNOW_BOX_HALF_X) dx += boxW;
      if (dy > SNOW_BOX_HALF_Y) dy -= boxH;
      else if (dy < -SNOW_BOX_HALF_Y) dy += boxH;
      if (dz > SNOW_BOX_HALF_Z) dz -= boxD;
      else if (dz < -SNOW_BOX_HALF_Z) dz += boxD;

      this.airPositions[p3] = camX + dx;
      this.airPositions[p3 + 1] = camY + dy;
      this.airPositions[p3 + 2] = camZ + dz;
    }

    this.airPosAttr.needsUpdate = true;
  }
}
