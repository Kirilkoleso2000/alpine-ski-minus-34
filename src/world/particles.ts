import * as THREE from 'three';
import { SkiPhysics } from '../physics/skiPhysics';
import { ALPINE_COMMON_GLSL } from '../shaders/atmosphereGlsl';
import { AtmosphereUniforms } from './atmosphere';

const POWDER_COUNT = 280;
const SNOW_VOLUME_COUNT = 950;
const SNOW_BOX_HALF_X = 28;
const SNOW_BOX_HALF_Y = 14;
const SNOW_BOX_HALF_Z = 34;

/**
 * Dual-layer HDR snow particle system (zero per-frame heap allocations):
 * 1. Backlit carving & hockey-stop powder spray plumes erupting from ski edges,
 *    lit by strong Mie solar backlighting or the night helmet SpotLight.
 * 2. 3D-wrapped ambient alpine snowfall & −34° shimmering airborne diamond ice dust.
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
          gl_PointSize = clamp(aSize * (420.0 / max(-mvPos.z, 0.8)), 2.0, 140.0);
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

          // Soft billowy snow-cloud alpha
          float soft = pow(1.0 - r2 * 4.0, 1.85);
          vec3 V = normalize(vWorldPos - cameraPosition);
          vec3 L = normalize(uSunDir);

          // Strong backlit Mie forward-scattering so flying snow glows golden-white against sun!
          float backlit = pow(max(dot(V, L), 0.0), 3.0);
          vec3 col = uSkyShadowColor * 0.72 + uSunColor * 0.58 + uSunMieColor * backlit * 1.15;

          // Night headlamp bursts snow spray into bright ice clouds!
          float lampMask = 0.0;
          vec3 toLamp = vec3(0.0, 1.0, 0.0);
          vec3 lampLight = evalHeadlamp(
            vWorldPos, -V, uHeadlampPos, uHeadlampDir, uHeadlampIntensity, lampMask, toLamp
          );
          col += lampLight * 0.95;

          gl_FragColor = vec4(col, soft * vAlpha * 0.62);
        }
      `,
    });

    const sprayPoints = new THREE.Points(sprayGeo, sprayMat);
    sprayPoints.frustumCulled = false;

    // 2. Ambient Snowfall & −34° Shimmering Airborne Diamond Dust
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
        uDiamondDust: atmo.uDiamondDust,
        uHeadlampPos: atmo.uHeadlampPos,
        uHeadlampDir: atmo.uHeadlampDir,
        uHeadlampIntensity: atmo.uHeadlampIntensity,
      },
      vertexShader: /* glsl */ `
        attribute float aSeed;
        uniform float uTime;
        uniform float uDiamondDust;
        varying float vSeed;
        varying vec3 vWorldPos;
        varying float vDist;

        void main() {
          vSeed = aSeed;
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
          vWorldPos = worldPos.xyz;
          vec4 mvPos = viewMatrix * worldPos;
          vDist = -mvPos.z;
          float baseSize = mix(1.8, 3.6, aSeed) * mix(0.85, 1.35, uDiamondDust);
          gl_PointSize = clamp(baseSize * (16.0 / max(vDist, 1.2)), 1.2, 8.5);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform float uTime;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        uniform vec3 uSkyShadowColor;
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
          float soft = pow(1.0 - r2 * 4.0, 2.0);

          // Fade right near camera lens and far at box edges
          float distFade = smoothstep(1.2, 4.0, vDist) * (1.0 - smoothstep(20.0, 32.0, vDist));

          // Shimmering diamond ice-crystal twinkle in -34° frost
          float twinkle = pow(0.5 + 0.5 * sin(uTime * (6.0 + vSeed * 9.0) + vSeed * 62.8), 4.0);
          float dustBoost = 1.0 + uDiamondDust * (0.8 + twinkle * 3.8);

          vec3 col = (uSkyShadowColor * 0.45 + uSunColor * 0.52) * dustBoost;

          // Bright snow streaks illuminating inside Night headlamp beam!
          float lampMask = 0.0;
          vec3 toLamp = vec3(0.0, 1.0, 0.0);
          vec3 lampLight = evalHeadlamp(
            vWorldPos, vec3(0.0, 1.0, 0.0), uHeadlampPos, uHeadlampDir, uHeadlampIntensity, lampMask, toLamp
          );
          col += lampLight * (1.1 + twinkle * 1.4);

          float alpha = soft * distFade * (0.28 + uDiamondDust * 0.45 + lampMask * 0.85);
          gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.95));
        }
      `,
    });

    const airPoints = new THREE.Points(airGeo, airMat);
    airPoints.frustumCulled = false;

    this.group.add(sprayPoints, airPoints);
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
    // 1. Emit new carving / hockey-stop powder plumes from outside ski edge
    if (!physics.isAirborne && physics.sprayIntensity > 0.14 && physics.speed > 5.0) {
      const rate = physics.sprayIntensity * 145.0; // particles/sec
      this.emitAccum += rate * dt;

      const rightX = Math.cos(physics.yaw);
      const rightZ = -Math.sin(physics.yaw);
      const fwdX = -Math.sin(physics.yaw);
      const fwdZ = -Math.cos(physics.yaw);
      // Throw snow outward opposite to lean direction (or sideways on hockey stop)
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
        const upSpeed = 1.6 + Math.random() * 3.1 * (0.6 + physics.sprayIntensity * 0.6);
        this.sprayVelocities[p3] =
          physics.vx * 0.48 + rightX * sprayDir * outSpeed + (Math.random() - 0.5) * 1.4;
        this.sprayVelocities[p3 + 1] = upSpeed;
        this.sprayVelocities[p3 + 2] =
          physics.vz * 0.48 + rightZ * sprayDir * outSpeed + (Math.random() - 0.5) * 1.4;

        this.sprayAges[idx] = 0;
        this.sprayLifes[idx] = 0.42 + Math.random() * 0.46;
        this.spraySizes[idx] = 0.34 + Math.random() * 0.52 * (0.7 + physics.sprayIntensity * 0.6);
      }
    }

    // Integrate active powder particles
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
      // Billow slightly larger as plume expands & fades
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

    for (let i = 0; i < SNOW_VOLUME_COUNT; i++) {
      const p3 = i * 3;
      const seed = this.airSeeds[i];

      let x = this.airPositions[p3] + Math.sin(elapsed * 1.1 + seed * 19.0) * 0.75 * dt;
      let y = this.airPositions[p3 + 1] - (1.2 + seed * 1.5) * dt;
      let z = this.airPositions[p3 + 2] + Math.cos(elapsed * 0.9 + seed * 13.0) * 0.55 * dt;

      // Wrap relative to camera center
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
