import * as THREE from 'three';
import { GraphicsQuality, WeatherPresetId } from '../core/types';
import { SkiPhysics } from '../physics/skiPhysics';
import { ALPINE_COMMON_GLSL } from '../shaders/atmosphereGlsl';
import { AtmosphereUniforms } from './atmosphere';

const WEATHER_SNOW_INTENSITY: Record<WeatherPresetId, number> = {
  clear: 0, snowfall: 1.2, heavy_snow: 1.5, blizzard: 2.1,
};
const WEATHER_WIND: Record<WeatherPresetId, number> = {
  clear: 0, snowfall: 1.0, heavy_snow: 2.0, blizzard: 13.0,
};

const POWDER_COUNT = 340;
const CHUNK_COUNT = 180;
const SNOW_VOLUME_ULTRA = 3240;
const SNOW_VOLUME_HIGH = 1400;
const SNOW_VOLUME_PERF = 760;
const SNOW_BOX_HALF_X = 32;
const SNOW_BOX_HALF_Y = 17;
const SNOW_BOX_HALF_Z = 38;

/**
 * Triple-layer zero-allocation HDR snow particle system:
 * 1. Backlit Carving / Hockey-Stop / Landing Powder Plumes (reacting to Sun Mie, Night Piste streetlamps & Headlamp)
 * 2. 3D Instanced Tumbling Snow Chunks (faceted snow clods flying off ski edges, hockey-stop walls, & landing fan bursts!)
 * 3. 3D-wrapped Ambient Snowfall, −34° Airborne Diamond Ice Dust, & Floodlight/Headlamp-lit Snowflakes
 */
export class AlpineParticles {
  public readonly group = new THREE.Group();

  // 1. Billowing powder spray ring pool
  private readonly sprayPositions = new Float32Array(POWDER_COUNT * 3);
  private readonly sprayVelocities = new Float32Array(POWDER_COUNT * 3);
  private readonly sprayAges = new Float32Array(POWDER_COUNT);
  private readonly sprayLifes = new Float32Array(POWDER_COUNT);
  private readonly spraySizes = new Float32Array(POWDER_COUNT);
  private readonly sprayAlphas = new Float32Array(POWDER_COUNT);
  private readonly sprayPosAttr: THREE.BufferAttribute;
  private readonly sprayAlphaAttr: THREE.BufferAttribute;
  private readonly spraySizeAttr: THREE.BufferAttribute;
  private readonly sprayPoints: THREE.Points;
  private sprayCursor = 0;
  private emitAccum = 0;

  // 2. 3D Instanced tumbling snow chunks (zero per-frame heap allocations!)
  private readonly chunkMesh: THREE.InstancedMesh;
  private readonly chunkPos = new Float32Array(CHUNK_COUNT * 3);
  private readonly chunkVel = new Float32Array(CHUNK_COUNT * 3);
  private readonly chunkRot = new Float32Array(CHUNK_COUNT * 3);
  private readonly chunkSpin = new Float32Array(CHUNK_COUNT * 3);
  private readonly chunkScale = new Float32Array(CHUNK_COUNT);
  private readonly chunkAge = new Float32Array(CHUNK_COUNT);
  private readonly chunkLife = new Float32Array(CHUNK_COUNT);
  private chunkCursor = 0;
  private chunkEmitAccum = 0;
  private chunkRateScale = 0.85;

  // Zero-alloc scratch transforms for chunk instances
  private readonly tmpMat = new THREE.Matrix4();
  private readonly tmpPos = new THREE.Vector3();
  private readonly tmpQuat = new THREE.Quaternion();
  private readonly tmpEuler = new THREE.Euler();
  private readonly tmpScale = new THREE.Vector3();

  // 3. Ambient snowfall / diamond ice dust volume
  private readonly airPoints: THREE.Points;
  private readonly storm: AtmosphereUniforms['uStorm'];
  private readonly airDrift = new THREE.Vector3();
  private activeAirCount = SNOW_VOLUME_HIGH;
  private qualityAirCount = SNOW_VOLUME_HIGH;
  private snowIntensity = 0.5;
  private windStrength = 0.5;

  constructor(atmo: AtmosphereUniforms) {
    this.storm = atmo.uStorm;
    // ================= 1. BACKLIT POWDER PLUMES =================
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
        uLampPos: atmo.uLampPos,
        uLampCount: atmo.uLampCount,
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
          gl_PointSize = clamp(aSize * (450.0 / max(-mvPos.z, 0.75)), 2.0, 165.0);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: /* glsl */ `
        ${ALPINE_COMMON_GLSL}

        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        uniform vec3 uSkyShadowColor;
        uniform vec3 uSunMieColor;
        uniform vec3 uHeadlampPos;
        uniform vec3 uHeadlampDir;
        uniform float uHeadlampIntensity;
        uniform vec4 uLampPos[MAX_LAMPS];
        uniform float uLampCount;

        varying float vAlpha;
        varying vec3 vWorldPos;

        void main() {
          if (vAlpha <= 0.005) discard;
          vec2 p = gl_PointCoord - 0.5;
          float r2 = dot(p, p);
          if (r2 > 0.25) discard;

          float soft = pow(1.0 - r2 * 4.0, 1.85);
          vec3 V = normalize(vWorldPos - cameraPosition);
          vec3 L = normalize(uSunDir);

          // Strong backlit Henyey-Greenstein Mie scattering so powder glows golden against low sun!
          float backlit = clamp(miePhase(dot(V, L), 0.65) * 1.45, 0.0, 1.8);
          vec3 col = uSkyShadowColor * 0.65 + uSunColor * 0.48 + uSunMieColor * backlit * 0.95;

          // Helmet headlamp + Night Piste streetlamp floodlights illuminating erupting snow clouds!
          float lampMask = 0.0;
          vec3 toLamp = vec3(0.0, 1.0, 0.0);
          col += evalHeadlamp(
            vWorldPos, -V, uHeadlampPos, uHeadlampDir, uHeadlampIntensity, lampMask, toLamp
          ) * 1.2;

          float sMask = 0.0;
          vec3 sDir = vec3(0.0, 1.0, 0.0);
          col += evalStreetLamps(vWorldPos, vec3(0.0, 1.0, 0.0), uLampPos, uLampCount, sMask, sDir) * 0.85;

          gl_FragColor = vec4(min(col, vec3(2.4)), soft * vAlpha * 0.66);
        }
      `,
    });

    this.sprayPoints = new THREE.Points(sprayGeo, sprayMat);
    this.sprayPoints.frustumCulled = false;

    // ================= 2. 3D INSTANCED SNOW CHUNKS =================
    const chunkGeo = new THREE.IcosahedronGeometry(0.056, 1);
    // Slightly roughen chunk vertices once at startup for organic clumped snow clods
    const cPos = chunkGeo.attributes.position;
    for (let i = 0; i < cPos.count; i++) {
      const vx = cPos.getX(i);
      const vy = cPos.getY(i);
      const vz = cPos.getZ(i);
      const n = 0.84 + 0.30 * Math.abs(Math.sin(vx * 43.1 + vy * 57.3 + vz * 31.7));
      cPos.setXYZ(i, vx * n, vy * (n * 0.86), vz * n);
    }
    chunkGeo.computeVertexNormals();

    const chunkMat = new THREE.ShaderMaterial({
      uniforms: {
        uSunDir: atmo.uSunDir,
        uSunColor: atmo.uSunColor,
        uSkyShadowColor: atmo.uSkyShadowColor,
        uSssColor: atmo.uSssColor,
        uFogColor: atmo.uFogColor,
        uSunMieColor: atmo.uSunMieColor,
        uFogDensity: atmo.uFogDensity,
        uHeightFalloff: atmo.uHeightFalloff,
        uMieStrength: atmo.uMieStrength,
        uHeadlampPos: atmo.uHeadlampPos,
        uHeadlampDir: atmo.uHeadlampDir,
        uHeadlampIntensity: atmo.uHeadlampIntensity,
        uLampPos: atmo.uLampPos,
        uLampCount: atmo.uLampCount,
      },
      vertexShader: /* glsl */ `
        varying vec3 vWorldPos;
        varying vec3 vWorldNormal;
        void main() {
          vec4 worldPos = modelMatrix * instanceMatrix * vec4(position, 1.0);
          vWorldPos = worldPos.xyz;
          vWorldNormal = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
          gl_Position = projectionMatrix * viewMatrix * worldPos;
        }
      `,
      fragmentShader: /* glsl */ `
        ${ALPINE_COMMON_GLSL}

        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        uniform vec3 uSkyShadowColor;
        uniform vec3 uSssColor;
        uniform vec3 uFogColor;
        uniform vec3 uSunMieColor;
        uniform float uFogDensity;
        uniform float uHeightFalloff;
        uniform float uMieStrength;
        uniform vec3 uHeadlampPos;
        uniform vec3 uHeadlampDir;
        uniform float uHeadlampIntensity;
        uniform vec4 uLampPos[MAX_LAMPS];
        uniform float uLampCount;

        varying vec3 vWorldPos;
        varying vec3 vWorldNormal;

        void main() {
          vec3 N = normalize(vWorldNormal);
          vec3 L = normalize(uSunDir);
          vec3 V = normalize(cameraPosition - vWorldPos);

          float ndl = dot(N, L);
          float wrap = clamp((ndl + 0.35) / 1.35, 0.0, 1.0);
          float sss = pow(clamp(dot(V, -L) * 0.5 + 0.5, 0.0, 1.0), 2.5) * 0.25;

          vec3 col = uSkyShadowColor * (0.48 + 0.22 * (N.y * 0.5 + 0.5))
            + uSunColor * wrap * 0.72
            + uSssColor * sss * wrap;

          float hMask = 0.0;
          vec3 hDir = vec3(0.0, 1.0, 0.0);
          col += evalHeadlamp(vWorldPos, N, uHeadlampPos, uHeadlampDir, uHeadlampIntensity, hMask, hDir) * 0.95;

          float sMask = 0.0;
          vec3 sDir = vec3(0.0, 1.0, 0.0);
          col += evalStreetLamps(vWorldPos, N, uLampPos, uLampCount, sMask, sDir) * 0.9;

          col = applyAlpineFog(
            col, vWorldPos, cameraPosition, uSunDir,
            uFogColor, uSunMieColor, uFogDensity, uHeightFalloff, uMieStrength
          );
          gl_FragColor = vec4(col, 1.0);
        }
      `,
    });

    this.chunkMesh = new THREE.InstancedMesh(chunkGeo, chunkMat, CHUNK_COUNT);
    this.chunkMesh.frustumCulled = false;
    this.chunkMesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);

    // ================= 3. AMBIENT SNOWFALL & DIAMOND DUST =================
    const airPositions = new Float32Array(SNOW_VOLUME_ULTRA * 3);
    const airSeeds = new Float32Array(SNOW_VOLUME_ULTRA);
    for (let i = 0; i < SNOW_VOLUME_ULTRA; i++) {
      airPositions[i * 3] = (Math.random() * 2 - 1) * SNOW_BOX_HALF_X;
      airPositions[i * 3 + 1] = (Math.random() * 2 - 1) * SNOW_BOX_HALF_Y;
      airPositions[i * 3 + 2] = (Math.random() * 2 - 1) * SNOW_BOX_HALF_Z;
      airSeeds[i] = Math.random();
    }

    const airGeo = new THREE.BufferGeometry();
    airGeo.setAttribute('position', new THREE.BufferAttribute(airPositions, 3));
    airGeo.setAttribute('aSeed', new THREE.BufferAttribute(airSeeds, 1));
    airGeo.setDrawRange(0, this.activeAirCount);

    const airMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: atmo.uTime,
        uStorm: atmo.uStorm,
        uAirDrift: { value: this.airDrift },
        uAirHalfSize: { value: new THREE.Vector3(SNOW_BOX_HALF_X, SNOW_BOX_HALF_Y, SNOW_BOX_HALF_Z) },
        uSunDir: atmo.uSunDir,
        uSunColor: atmo.uSunColor,
        uSkyShadowColor: atmo.uSkyShadowColor,
        uSunMieColor: atmo.uSunMieColor,
        uDiamondDust: atmo.uDiamondDust,
        uHeadlampPos: atmo.uHeadlampPos,
        uHeadlampDir: atmo.uHeadlampDir,
        uHeadlampIntensity: atmo.uHeadlampIntensity,
        uLampPos: atmo.uLampPos,
        uLampCount: atmo.uLampCount,
      },
      vertexShader: /* glsl */ `
        attribute float aSeed;
        uniform float uTime;
        uniform float uStorm;
        uniform vec3 uAirDrift;
        uniform vec3 uAirHalfSize;
        uniform float uDiamondDust;
        uniform float uHeadlampIntensity;
        varying float vSeed;
        varying vec3 vWorldPos;
        varying float vDist;

        void main() {
          vSeed = aSeed;
          // Tile a static point buffer around the camera. A shared wind offset preserves
          // the direction of a gust without streaming thousands of positions each frame.
          float phase = uTime * 1.7 + aSeed * 23.0;
          vec3 flutter = vec3(sin(phase) * 0.85, -aSeed * uTime * 3.2, cos(phase * 0.73) * 0.65);
          vec3 local = mod(position + uAirDrift + flutter - cameraPosition + uAirHalfSize, 2.0 * uAirHalfSize);
          vWorldPos = cameraPosition + local - uAirHalfSize;
          vec4 mvPos = viewMatrix * vec4(vWorldPos, 1.0);
          vDist = -mvPos.z;
          float baseSize = mix(2.2, 5.0, aSeed) * mix(0.9, 1.38, max(uDiamondDust, min(1.0, uHeadlampIntensity * 0.9)));
          gl_PointSize = clamp(baseSize * (18.0 / max(vDist, 1.0)) * (1.0 + 0.22 * uStorm), 1.5, 11.0);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: /* glsl */ `
        ${ALPINE_COMMON_GLSL}

        uniform float uTime;
        uniform float uStorm;
        uniform vec3 uSunDir;
        uniform vec3 uSunColor;
        uniform vec3 uSkyShadowColor;
        uniform vec3 uSunMieColor;
        uniform float uDiamondDust;
        uniform vec3 uHeadlampPos;
        uniform vec3 uHeadlampDir;
        uniform float uHeadlampIntensity;
        uniform vec4 uLampPos[MAX_LAMPS];
        uniform float uLampCount;

        varying float vSeed;
        varying vec3 vWorldPos;
        varying float vDist;

        void main() {
          vec2 p = gl_PointCoord - 0.5;
          float acrossWind = dot(p, vec2(0.38, 0.925));
          float r2 = dot(p, p) + acrossWind * acrossWind * uStorm * 4.2;
          if (r2 > 0.25) discard;

          float edge = 1.0 - r2 * 4.0;
          float soft = edge * edge;
          float core = 1.0 - smoothstep(0.008, 0.055, r2);
          float distFade = smoothstep(2.4, 5.4, vDist) * (1.0 - smoothstep(22.0, 34.0, vDist));

          vec3 V = normalize(vWorldPos - cameraPosition);
          vec3 L = normalize(uSunDir);
          float sunAlign = pow(max(dot(V, L), 0.0), 3.0);
          float twinkle = pow(0.5 + 0.5 * sin(uTime * (7.0 + vSeed * 11.0) + vSeed * 62.8), 5.0);
          float crystalGlint = twinkle * uDiamondDust * (1.4 + sunAlign * 3.5);

          vec3 baseCol = uSkyShadowColor * 0.42 + uSunColor * 0.56 + uSunMieColor * sunAlign * 0.65;
          vec3 col = baseCol * (0.85 + crystalGlint * 1.9) + vec3(1.1, 1.25, 1.5) * core * crystalGlint * 2.1;

          // Helmet headlamp snowflakes
          float lampMask = 0.0;
          vec3 toLamp = vec3(0.0, 1.0, 0.0);
          vec3 lampLight = evalHeadlamp(
            vWorldPos, vec3(0.0, 1.0, 0.0), uHeadlampPos, uHeadlampDir, uHeadlampIntensity, lampMask, toLamp
          );
          col += lampLight * (1.85 + twinkle * 1.4);

          // Night Piste warm floodlight snowflakes glowing inside streetlamp pools!
          float sMask = 0.0;
          vec3 sDir = vec3(0.0, 1.0, 0.0);
          vec3 streetLight = evalStreetLamps(
            vWorldPos, vec3(0.0, 1.0, 0.0), uLampPos, uLampCount, sMask, sDir
          );
          col += streetLight * (1.5 + twinkle * 1.1);

          // Clamp HDR per-flake energy to 2.2 so bloom stays cleanly circular
          col = min(col, vec3(2.2));

          float daylight = clamp(dot(uSunColor, vec3(0.21, 0.72, 0.07)) * 1.5, 0.08, 1.0);
          float alpha = (soft * 0.72 + core * 0.32) * distFade *
            ((0.24 + uDiamondDust * 0.42 + uStorm * 0.9) * daylight + lampMask * 1.45 + sMask * 1.35);
          gl_FragColor = vec4(col, clamp(alpha, 0.0, 0.94));
        }
      `,
    });

    this.airPoints = new THREE.Points(airGeo, airMat);
    this.airPoints.frustumCulled = false;

    this.group.add(this.sprayPoints, this.chunkMesh, this.airPoints);
    this.reset();
  }

  public setQuality(quality: GraphicsQuality): void {
    if (quality === 'ultra') {
      this.qualityAirCount = SNOW_VOLUME_ULTRA;
      this.chunkRateScale = 1.0;
    } else if (quality === 'high') {
      this.qualityAirCount = SNOW_VOLUME_HIGH;
      this.chunkRateScale = 0.85;
    } else {
      this.qualityAirCount = SNOW_VOLUME_PERF;
      this.chunkRateScale = 0.48;
    }
    this.updateAirCount();
  }

  public setWeather(weather: WeatherPresetId): void {
    this.snowIntensity = WEATHER_SNOW_INTENSITY[weather];
    this.windStrength = WEATHER_WIND[weather];
    this.updateAirCount();
  }

  private updateAirCount(): void {
    this.activeAirCount = Math.min(
      SNOW_VOLUME_ULTRA,
      Math.round(this.qualityAirCount * this.snowIntensity)
    );
    this.airPoints.geometry.setDrawRange(0, this.activeAirCount);
    this.airPoints.visible = this.activeAirCount > 0;
  }

  public reset(): void {
    this.sprayPoints.visible = false;
    this.chunkMesh.visible = false;
    this.emitAccum = 0;
    this.chunkEmitAccum = 0;
    for (let i = 0; i < POWDER_COUNT; i++) {
      this.sprayAges[i] = 999;
      this.sprayLifes[i] = 1;
      this.sprayAlphas[i] = 0;
    }
    this.sprayAlphaAttr.needsUpdate = true;

    this.tmpScale.set(0, 0, 0);
    this.tmpPos.set(0, -9999, 0);
    this.tmpQuat.identity();
    this.tmpMat.compose(this.tmpPos, this.tmpQuat, this.tmpScale);
    for (let i = 0; i < CHUNK_COUNT; i++) {
      this.chunkAge[i] = 999;
      this.chunkLife[i] = 1;
      this.chunkScale[i] = 0;
      this.chunkMesh.setMatrixAt(i, this.tmpMat);
    }
    this.chunkMesh.instanceMatrix.needsUpdate = true;

    this.airDrift.set(0, 0, 0);
  }

  /**
   * Radial fan-burst of 3D tumbling snow chunks & backlit powder clouds erupting on jump landing!
   */
  public emitLandingBurst(
    x: number,
    y: number,
    z: number,
    vx: number,
    vz: number,
    yaw: number,
    impact: number,
    groomFactor: number
  ): void {
    const rightX = Math.cos(yaw);
    const rightZ = -Math.sin(yaw);
    const fwdX = -Math.sin(yaw);
    const fwdZ = -Math.cos(yaw);
    const powderBoost = 1.0 + (1.0 - groomFactor) * 0.7;

    // Fan of billowing backlit powder plumes forward & outward from both skis
    const sprayCount = Math.round((18 + impact * 28) * this.chunkRateScale);
    for (let i = 0; i < sprayCount; i++) {
      const ang = ((i / Math.max(1, sprayCount - 1)) - 0.5) * Math.PI * 1.25;
      const side = Math.sin(ang);
      const fwd = Math.cos(ang);
      const speedOut = (3.2 + Math.random() * 5.2) * (0.65 + impact * 0.7) * powderBoost;

      this.spawnSpray(
        x + rightX * side * 0.45 + fwdX * (0.2 + Math.random() * 0.6),
        y + 0.08 + Math.random() * 0.18,
        z + rightZ * side * 0.45 + fwdZ * (0.2 + Math.random() * 0.6),
        vx * 0.62 + rightX * side * speedOut + fwdX * fwd * speedOut * 0.75,
        1.8 + Math.random() * (3.6 * impact + 1.2),
        vz * 0.62 + rightZ * side * speedOut + fwdZ * fwd * speedOut * 0.75,
        0.48 + Math.random() * 0.46,
        0.52 + Math.random() * 0.65 * impact * powderBoost
      );
    }

    // Fan of 3D tumbling snow clods leaping past the ski tips
    const chunkCount = Math.round((14 + impact * 22) * this.chunkRateScale);
    for (let i = 0; i < chunkCount; i++) {
      const ang = ((Math.random() - 0.5) * Math.PI * 1.35);
      const side = Math.sin(ang);
      const fwd = Math.cos(ang);
      const speedOut = (3.5 + Math.random() * 6.0) * (0.7 + impact * 0.65);

      this.spawnChunk(
        x + rightX * side * 0.42 + fwdX * (0.35 + Math.random() * 0.55),
        y + 0.09 + Math.random() * 0.16,
        z + rightZ * side * 0.42 + fwdZ * (0.35 + Math.random() * 0.55),
        vx * 0.7 + rightX * side * speedOut + fwdX * fwd * speedOut * 0.85,
        2.6 + Math.random() * (4.4 * impact + 1.2),
        vz * 0.7 + rightZ * side * speedOut + fwdZ * fwd * speedOut * 0.85,
        0.55 + Math.random() * 0.95 * powderBoost,
        0.52 + Math.random() * 0.48
      );
    }
  }

  private spawnSpray(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    life: number,
    size: number
  ): void {
    const idx = this.sprayCursor;
    this.sprayCursor = (this.sprayCursor + 1) % POWDER_COUNT;
    const p3 = idx * 3;
    this.sprayPositions[p3] = x;
    this.sprayPositions[p3 + 1] = y;
    this.sprayPositions[p3 + 2] = z;
    this.sprayVelocities[p3] = vx;
    this.sprayVelocities[p3 + 1] = vy;
    this.sprayVelocities[p3 + 2] = vz;
    this.sprayAges[idx] = 0;
    this.sprayLifes[idx] = life;
    this.spraySizes[idx] = size;
  }

  private spawnChunk(
    x: number,
    y: number,
    z: number,
    vx: number,
    vy: number,
    vz: number,
    scale: number,
    life: number
  ): void {
    const idx = this.chunkCursor;
    this.chunkCursor = (this.chunkCursor + 1) % CHUNK_COUNT;
    const p3 = idx * 3;
    this.chunkPos[p3] = x;
    this.chunkPos[p3 + 1] = y;
    this.chunkPos[p3 + 2] = z;
    this.chunkVel[p3] = vx;
    this.chunkVel[p3 + 1] = vy;
    this.chunkVel[p3 + 2] = vz;
    this.chunkRot[p3] = Math.random() * Math.PI * 2;
    this.chunkRot[p3 + 1] = Math.random() * Math.PI * 2;
    this.chunkRot[p3 + 2] = Math.random() * Math.PI * 2;
    this.chunkSpin[p3] = (Math.random() - 0.5) * 14.0;
    this.chunkSpin[p3 + 1] = (Math.random() - 0.5) * 14.0;
    this.chunkSpin[p3 + 2] = (Math.random() - 0.5) * 14.0;
    this.chunkScale[idx] = scale;
    this.chunkAge[idx] = 0;
    this.chunkLife[idx] = life;
  }

  public update(dt: number, physics: SkiPhysics): void {
    // 1. Emit continuous carving fountains & towering hockey-stop snow walls
    if (!physics.isAirborne && physics.sprayIntensity > 0.14 && physics.speed > 4.5) {
      const rightX = Math.cos(physics.yaw);
      const rightZ = -Math.sin(physics.yaw);
      const fwdX = -Math.sin(physics.yaw);
      const fwdZ = -Math.cos(physics.yaw);
      const sprayDir = physics.edgeAngle >= 0 ? -1 : 1;
      const hockeyWall = physics.hockeyStopWall;
      const powderBoost = 1.0 + (1.0 - physics.groomFactor) * 0.85;

      // Powder plumes
      const rate = (physics.sprayIntensity * 145.0 + hockeyWall * 120.0) * this.chunkRateScale;
      this.emitAccum += rate * dt;
      while (this.emitAccum >= 1.0) {
        this.emitAccum -= 1.0;
        const isBrake = hockeyWall > 0.25 && Math.random() < 0.72;
        const sideOffset = isBrake
          ? (Math.random() - 0.5) * 1.15
          : (Math.random() - 0.5) * 0.52 + sprayDir * 0.28;
        const fwdOffset = isBrake ? 0.45 + Math.random() * 0.75 : -Math.random() * 0.65;
        const outSpeed = (2.6 + Math.random() * 4.6) * (0.6 + physics.sprayIntensity * 0.78);
        // Hockey-stop throws a tall wall of swirling snow right past the lower lens!
        const upSpeed = isBrake
          ? 2.6 + Math.random() * (3.8 + hockeyWall * 2.4)
          : 1.5 + Math.random() * 3.0 * (0.6 + physics.sprayIntensity * 0.6);

        this.spawnSpray(
          physics.x + rightX * sideOffset + fwdX * fwdOffset,
          physics.y + 0.08 + Math.random() * (isBrake ? 0.35 : 0.22),
          physics.z + rightZ * sideOffset + fwdZ * fwdOffset,
          physics.vx * (isBrake ? 0.72 : 0.48) +
            rightX * (isBrake ? (Math.random() - 0.5) * 4.5 : sprayDir * outSpeed) +
            fwdX * (isBrake ? 2.5 + Math.random() * 3.5 : 0),
          upSpeed,
          physics.vz * (isBrake ? 0.72 : 0.48) +
            rightZ * (isBrake ? (Math.random() - 0.5) * 4.5 : sprayDir * outSpeed) +
            fwdZ * (isBrake ? 2.5 + Math.random() * 3.5 : 0),
          0.44 + Math.random() * (isBrake ? 0.56 : 0.44),
          (0.38 + Math.random() * 0.58 * (0.7 + physics.sprayIntensity * 0.65)) *
            (isBrake ? 1.32 : 1.0)
        );
      }

      // 3D tumbling snow chunks flying from outer carving edge or hockey-stop snow wall!
      const chunkRate =
        (physics.carveIntensity * 42.0 * powderBoost + hockeyWall * 92.0) * this.chunkRateScale;
      this.chunkEmitAccum += chunkRate * dt;
      while (this.chunkEmitAccum >= 1.0) {
        this.chunkEmitAccum -= 1.0;
        const isBrake = hockeyWall > 0.25 && Math.random() < 0.78;
        const sideOffset = isBrake
          ? (Math.random() - 0.5) * 1.1
          : sprayDir * (0.28 + Math.random() * 0.32);
        const fwdOffset = isBrake ? 0.35 + Math.random() * 0.75 : 0.1 - Math.random() * 0.5;
        const outSpeed = (3.0 + Math.random() * 4.8) * (0.65 + physics.sprayIntensity * 0.65);

        this.spawnChunk(
          physics.x + rightX * sideOffset + fwdX * fwdOffset,
          physics.y + 0.1 + Math.random() * 0.2,
          physics.z + rightZ * sideOffset + fwdZ * fwdOffset,
          physics.vx * (isBrake ? 0.76 : 0.56) +
            rightX * (isBrake ? (Math.random() - 0.5) * 5.2 : sprayDir * outSpeed) +
            fwdX * (isBrake ? 2.6 + Math.random() * 4.2 : 0),
          (isBrake ? 3.0 + Math.random() * 4.2 : 2.1 + Math.random() * 3.2),
          physics.vz * (isBrake ? 0.76 : 0.56) +
            rightZ * (isBrake ? (Math.random() - 0.5) * 5.2 : sprayDir * outSpeed) +
            fwdZ * (isBrake ? 2.6 + Math.random() * 4.2 : 0),
          (0.45 + Math.random() * 0.85) * (isBrake ? 1.28 : 0.92),
          0.46 + Math.random() * 0.45
        );
      }
    }

    // Integrate powder plumes
    const drag = Math.exp(-2.8 * dt);
    let anySprayAlive = false;
    for (let i = 0; i < POWDER_COUNT; i++) {
      const age = this.sprayAges[i] + dt;
      this.sprayAges[i] = age;
      const life = this.sprayLifes[i];
      if (age >= life) {
        this.sprayAlphas[i] = 0;
        continue;
      }

      const p3 = i * 3;
      anySprayAlive = true;
      this.sprayVelocities[p3] *= drag;
      this.sprayVelocities[p3 + 1] = (this.sprayVelocities[p3 + 1] - 6.8 * dt) * drag;
      this.sprayVelocities[p3 + 2] *= drag;

      this.sprayPositions[p3] += this.sprayVelocities[p3] * dt;
      this.sprayPositions[p3 + 1] += this.sprayVelocities[p3 + 1] * dt;
      this.sprayPositions[p3 + 2] += this.sprayVelocities[p3 + 2] * dt;

      const t = age / life;
      this.spraySizes[i] += dt * 0.68;
      this.sprayAlphas[i] = Math.sin(t * Math.PI) * (1.0 - t * 0.35);
    }

    this.sprayPoints.visible = anySprayAlive;
    if (anySprayAlive) {
      this.sprayPosAttr.needsUpdate = true;
      this.sprayAlphaAttr.needsUpdate = true;
      this.spraySizeAttr.needsUpdate = true;
    }

    // Integrate 3D tumbling snow chunks (zero allocations!)
    const chunkDrag = Math.exp(-1.35 * dt);
    let anyChunkAlive = false;
    let matricesChanged = false;
    for (let i = 0; i < CHUNK_COUNT; i++) {
      const age = this.chunkAge[i] + dt;
      this.chunkAge[i] = age;
      const life = this.chunkLife[i];
      if (age >= life) {
        if (this.chunkScale[i] !== 0) {
          this.chunkScale[i] = 0;
          this.tmpScale.set(0, 0, 0);
          this.tmpPos.set(0, -9999, 0);
          this.tmpMat.compose(this.tmpPos, this.tmpQuat, this.tmpScale);
          this.chunkMesh.setMatrixAt(i, this.tmpMat);
          matricesChanged = true;
        }
        continue;
      }

      anyChunkAlive = true;
      const p3 = i * 3;
      this.chunkVel[p3] *= chunkDrag;
      this.chunkVel[p3 + 1] -= 15.8 * dt;
      this.chunkVel[p3 + 2] *= chunkDrag;

      this.chunkPos[p3] += this.chunkVel[p3] * dt;
      this.chunkPos[p3 + 1] += this.chunkVel[p3 + 1] * dt;
      this.chunkPos[p3 + 2] += this.chunkVel[p3 + 2] * dt;

      this.chunkRot[p3] += this.chunkSpin[p3] * dt;
      this.chunkRot[p3 + 1] += this.chunkSpin[p3 + 1] * dt;
      this.chunkRot[p3 + 2] += this.chunkSpin[p3 + 2] * dt;

      const t = age / life;
      const s = this.chunkScale[i] * Math.sin(Math.min(1, t * 4.5) * Math.PI * 0.5) * (1.0 - t * 0.72);
      this.tmpPos.set(this.chunkPos[p3], this.chunkPos[p3 + 1], this.chunkPos[p3 + 2]);
      this.tmpEuler.set(this.chunkRot[p3], this.chunkRot[p3 + 1], this.chunkRot[p3 + 2]);
      this.tmpQuat.setFromEuler(this.tmpEuler);
      this.tmpScale.set(s, s * 0.82, s * 1.15);
      this.tmpMat.compose(this.tmpPos, this.tmpQuat, this.tmpScale);
      this.chunkMesh.setMatrixAt(i, this.tmpMat);
    }
    this.chunkMesh.visible = anyChunkAlive;
    if (anyChunkAlive || matricesChanged) {
      this.chunkMesh.instanceMatrix.needsUpdate = true;
    }

    this.updateAir(dt);
  }

  public updateAir(dt: number): void {
    if (this.activeAirCount === 0) return;
    const wind = this.windStrength * (1 + this.storm.value * 1.7) * dt;
    this.airDrift.x = (this.airDrift.x + wind) % (SNOW_BOX_HALF_X * 2);
    this.airDrift.y = (this.airDrift.y - (2.2 + this.snowIntensity * 1.9) * dt) % (SNOW_BOX_HALF_Y * 2);
    this.airDrift.z = (this.airDrift.z + wind * 0.52) % (SNOW_BOX_HALF_Z * 2);
  }

  public dispose(): void {
    this.sprayPoints.geometry.dispose();
    (this.sprayPoints.material as THREE.Material).dispose();
    this.chunkMesh.geometry.dispose();
    (this.chunkMesh.material as THREE.Material).dispose();
    this.airPoints.geometry.dispose();
    (this.airPoints.material as THREE.Material).dispose();
  }
}
