import * as THREE from 'three';
import { clamp } from '../core/rng';
import { MAX_ACTIVE_LAMPS, WeatherPresetId } from '../core/types';
import { HelmetCamera } from '../camera/helmetCamera';
import { AlpineTrack } from './track';

export interface WeatherPresetConfig {
  id: WeatherPresetId;
  label: string;
  sunDir: THREE.Vector3;
  sunColor: THREE.Color; // Linear HDR
  skyShadowColor: THREE.Color; // Deep saturated alpine shadow tint
  sssColor: THREE.Color;
  fogColor: THREE.Color;
  sunMieColor: THREE.Color;
  skyZenithColor: THREE.Color;
  skyHorizonColor: THREE.Color;
  fogDensity: number;
  heightFalloff: number;
  mieStrength: number;
  headlampFactor: number;
  starIntensity: number;
  diamondDustFactor: number;
  gradeTint: THREE.Color;
  bloomStrength: number;
  bloomThreshold: number;
  exposure: number;
}

/**
 * Shared uniform bag referenced by snow, foliage, rocks, chalets, peaks, shadows, and particle shaders.
 * Includes the 12-entry analytical streetlamp ring buffer for Track 2 (NIGHT PISTE // ФОНАРИ).
 * Mutated in place every frame (strictly zero allocations).
 */
export interface AtmosphereUniforms {
  uTime: { value: number };
  uSunDir: { value: THREE.Vector3 };
  uSunColor: { value: THREE.Color };
  uSkyShadowColor: { value: THREE.Color };
  uSssColor: { value: THREE.Color };
  uFogColor: { value: THREE.Color };
  uSunMieColor: { value: THREE.Color };
  uFogDensity: { value: number };
  uHeightFalloff: { value: number };
  uMieStrength: { value: number };
  uHeadlampPos: { value: THREE.Vector3 };
  uHeadlampDir: { value: THREE.Vector3 };
  uHeadlampIntensity: { value: number };
  uDiamondDust: { value: number };
  uLampPos: { value: THREE.Vector4[] };
  uLampCount: { value: number };
}

export const WEATHER_ORDER: WeatherPresetId[] = [
  'alpenglow', 'frost34', 'night', 'snowfall', 'heavy_snow', 'blizzard',
];

export const WEATHER_PRESETS: Record<WeatherPresetId, WeatherPresetConfig> = {
  alpenglow: {
    id: 'alpenglow',
    label: 'ALPENGLOW',
    sunDir: new THREE.Vector3(-0.54, 0.145, -0.83).normalize(),
    sunColor: new THREE.Color().setRGB(1.62, 1.04, 0.68),
    skyShadowColor: new THREE.Color().setRGB(0.095, 0.215, 0.48),
    sssColor: new THREE.Color().setRGB(0.96, 0.44, 0.34),
    fogColor: new THREE.Color().setRGB(0.28, 0.38, 0.62),
    sunMieColor: new THREE.Color().setRGB(1.78, 0.84, 0.48),
    skyZenithColor: new THREE.Color().setRGB(0.032, 0.095, 0.28),
    skyHorizonColor: new THREE.Color().setRGB(0.48, 0.40, 0.56),
    fogDensity: 0.0024,
    heightFalloff: 0.013,
    mieStrength: 0.94,
    headlampFactor: 0.0,
    starIntensity: 0.0,
    diamondDustFactor: 0.32,
    gradeTint: new THREE.Color().setRGB(1.03, 0.99, 0.97),
    bloomStrength: 0.48,
    bloomThreshold: 1.16,
    exposure: 1.02,
  },
  frost34: {
    id: 'frost34',
    label: 'FROST −34°',
    sunDir: new THREE.Vector3(0.42, 0.175, -0.89).normalize(),
    sunColor: new THREE.Color().setRGB(1.04, 1.18, 1.34),
    skyShadowColor: new THREE.Color().setRGB(0.095, 0.195, 0.34),
    sssColor: new THREE.Color().setRGB(0.36, 0.64, 0.86),
    fogColor: new THREE.Color().setRGB(0.34, 0.44, 0.56),
    sunMieColor: new THREE.Color().setRGB(0.92, 1.04, 1.18),
    skyZenithColor: new THREE.Color().setRGB(0.11, 0.19, 0.31),
    skyHorizonColor: new THREE.Color().setRGB(0.41, 0.50, 0.60),
    fogDensity: 0.0068,
    heightFalloff: 0.010,
    mieStrength: 0.72,
    headlampFactor: 0.0,
    starIntensity: 0.0,
    diamondDustFactor: 1.0,
    gradeTint: new THREE.Color().setRGB(0.88, 0.97, 1.09),
    bloomStrength: 0.46,
    bloomThreshold: 1.16,
    exposure: 1.0,
  },
  night: {
    id: 'night',
    label: 'NIGHT',
    sunDir: new THREE.Vector3(-0.34, 0.52, -0.78).normalize(),
    sunColor: new THREE.Color().setRGB(0.030, 0.056, 0.125),
    skyShadowColor: new THREE.Color().setRGB(0.0038, 0.0088, 0.024),
    sssColor: new THREE.Color().setRGB(0.015, 0.036, 0.088),
    fogColor: new THREE.Color().setRGB(0.0052, 0.011, 0.028),
    sunMieColor: new THREE.Color().setRGB(0.028, 0.058, 0.13),
    skyZenithColor: new THREE.Color().setRGB(0.0014, 0.0036, 0.012),
    skyHorizonColor: new THREE.Color().setRGB(0.0085, 0.018, 0.044),
    fogDensity: 0.0048,
    heightFalloff: 0.013,
    mieStrength: 0.38,
    headlampFactor: 1.0,
    starIntensity: 1.0,
    diamondDustFactor: 0.65,
    gradeTint: new THREE.Color().setRGB(0.93, 0.98, 1.07),
    bloomStrength: 0.54,
    bloomThreshold: 1.08,
    exposure: 1.04,
  },
  snowfall: {
    id: 'snowfall', label: 'SNOWFALL',
    sunDir: new THREE.Vector3(-0.42, 0.21, -0.88).normalize(),
    sunColor: new THREE.Color().setRGB(1.16, 1.25, 1.38),
    skyShadowColor: new THREE.Color().setRGB(0.13, 0.22, 0.36),
    sssColor: new THREE.Color().setRGB(0.48, 0.68, 0.86),
    fogColor: new THREE.Color().setRGB(0.42, 0.51, 0.62),
    sunMieColor: new THREE.Color().setRGB(1.02, 1.16, 1.32),
    skyZenithColor: new THREE.Color().setRGB(0.13, 0.22, 0.34),
    skyHorizonColor: new THREE.Color().setRGB(0.48, 0.58, 0.68),
    fogDensity: 0.009, heightFalloff: 0.009, mieStrength: 0.66,
    headlampFactor: 0, starIntensity: 0, diamondDustFactor: 0.12,
    gradeTint: new THREE.Color().setRGB(0.92, 0.98, 1.06),
    bloomStrength: 0.4, bloomThreshold: 1.2, exposure: 0.96,
  },
  heavy_snow: {
    id: 'heavy_snow', label: 'HEAVY SNOW',
    sunDir: new THREE.Vector3(-0.38, 0.18, -0.9).normalize(),
    sunColor: new THREE.Color().setRGB(1.04, 1.14, 1.28),
    skyShadowColor: new THREE.Color().setRGB(0.16, 0.24, 0.36),
    sssColor: new THREE.Color().setRGB(0.42, 0.62, 0.8),
    fogColor: new THREE.Color().setRGB(0.47, 0.54, 0.62),
    sunMieColor: new THREE.Color().setRGB(0.9, 1.02, 1.16),
    skyZenithColor: new THREE.Color().setRGB(0.18, 0.25, 0.35),
    skyHorizonColor: new THREE.Color().setRGB(0.52, 0.59, 0.66),
    fogDensity: 0.017, heightFalloff: 0.007, mieStrength: 0.48,
    headlampFactor: 0, starIntensity: 0, diamondDustFactor: 0.04,
    gradeTint: new THREE.Color().setRGB(0.94, 0.98, 1.03),
    bloomStrength: 0.34, bloomThreshold: 1.24, exposure: 0.9,
  },
  blizzard: {
    id: 'blizzard', label: 'BLIZZARD',
    sunDir: new THREE.Vector3(-0.3, 0.13, -0.94).normalize(),
    sunColor: new THREE.Color().setRGB(0.9, 1.0, 1.12),
    skyShadowColor: new THREE.Color().setRGB(0.19, 0.25, 0.34),
    sssColor: new THREE.Color().setRGB(0.34, 0.5, 0.68),
    fogColor: new THREE.Color().setRGB(0.52, 0.57, 0.63),
    sunMieColor: new THREE.Color().setRGB(0.78, 0.9, 1.04),
    skyZenithColor: new THREE.Color().setRGB(0.22, 0.28, 0.36),
    skyHorizonColor: new THREE.Color().setRGB(0.57, 0.62, 0.68),
    fogDensity: 0.029, heightFalloff: 0.005, mieStrength: 0.34,
    headlampFactor: 0, starIntensity: 0, diamondDustFactor: 0,
    gradeTint: new THREE.Color().setRGB(0.96, 0.99, 1.02),
    bloomStrength: 0.28, bloomThreshold: 1.28, exposure: 0.84,
  },
};

export const WEATHER_SNOW_INTENSITY: Record<WeatherPresetId, number> = {
  alpenglow: 1.0, frost34: 1.0, night: 1.0,
  snowfall: 1.2, heavy_snow: 1.5, blizzard: 1.8,
};

export const WEATHER_WIND: Record<WeatherPresetId, number> = {
  alpenglow: 0.25, frost34: 0.55, night: 0.35,
  snowfall: 1.0, heavy_snow: 2.0, blizzard: 4.2,
};

/**
 * Manages procedural HDR sky dome, directional/hemisphere PBR lights,
 * hybrid 3-PointLight moving streetlamp pool (for realistic moving reflections on 3D skis & poles
 * under Night Piste floodlights), 12-lamp GLSL analytical array, and smooth weather transitions.
 */
export class AlpineAtmosphere {
  public readonly uniforms: AtmosphereUniforms;
  public readonly skyMesh: THREE.Mesh;
  public readonly dirLight: THREE.DirectionalLight;
  public readonly hemiLight: THREE.HemisphereLight;
  public readonly dynamicLampLights: THREE.PointLight[] = [];

  public currentPresetId: WeatherPresetId = 'alpenglow';
  public currentGradeTint = new THREE.Color(1, 1, 1);
  public currentBloomStrength = 0.48;
  public currentBloomThreshold = 1.16;
  public currentExposure = 1.02;
  public currentNightFactor = 0;

  private readonly skyMat: THREE.ShaderMaterial;
  private readonly skyZenithUniform = new THREE.Color();
  private readonly skyHorizonUniform = new THREE.Color();
  private starIntensity = 0;

  constructor() {
    const initial = WEATHER_PRESETS.alpenglow;
    const lampArray: THREE.Vector4[] = [];
    for (let i = 0; i < MAX_ACTIVE_LAMPS; i++) {
      lampArray.push(new THREE.Vector4(0, -9999, 0, 0));
    }

    this.uniforms = {
      uTime: { value: 0 },
      uSunDir: { value: initial.sunDir.clone() },
      uSunColor: { value: initial.sunColor.clone() },
      uSkyShadowColor: { value: initial.skyShadowColor.clone() },
      uSssColor: { value: initial.sssColor.clone() },
      uFogColor: { value: initial.fogColor.clone() },
      uSunMieColor: { value: initial.sunMieColor.clone() },
      uFogDensity: { value: initial.fogDensity },
      uHeightFalloff: { value: initial.heightFalloff },
      uMieStrength: { value: initial.mieStrength },
      uHeadlampPos: { value: new THREE.Vector3() },
      uHeadlampDir: { value: new THREE.Vector3(0, -0.2, -1) },
      uHeadlampIntensity: { value: 0 },
      uDiamondDust: { value: initial.diamondDustFactor },
      uLampPos: { value: lampArray },
      uLampCount: { value: 0 },
    };

    this.skyZenithUniform.copy(initial.skyZenithColor);
    this.skyHorizonUniform.copy(initial.skyHorizonColor);
    this.currentGradeTint.copy(initial.gradeTint);

    this.dirLight = new THREE.DirectionalLight(0xffdcb8, 2.2);
    this.hemiLight = new THREE.HemisphereLight(0x4b78c2, 0x203254, 0.95);

    // Hybrid pool of 3 real PointLights dynamically reassigned to the 3 nearest streetlamps
    // so 3D PBR skis, metallic edges, poles, and gloves gleam warmly as you pass under each mast!
    for (let i = 0; i < 3; i++) {
      const pl = new THREE.PointLight(0xffcb8a, 0, 42, 1.5);
      this.dynamicLampLights.push(pl);
    }

    const skyGeo = new THREE.SphereGeometry(1550, 40, 24);
    this.skyMat = new THREE.ShaderMaterial({
      side: THREE.BackSide,
      depthWrite: false,
      uniforms: {
        uSunDir: this.uniforms.uSunDir,
        uZenithColor: { value: this.skyZenithUniform },
        uHorizonColor: { value: this.skyHorizonUniform },
        uSunMieColor: this.uniforms.uSunMieColor,
        uMieStrength: this.uniforms.uMieStrength,
        uStarIntensity: { value: 0.0 },
        uNightFactor: { value: 0.0 },
        uTime: this.uniforms.uTime,
      },
      vertexShader: /* glsl */ `
        varying vec3 vDir;
        void main() {
          vDir = normalize(position);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uSunDir;
        uniform vec3 uZenithColor;
        uniform vec3 uHorizonColor;
        uniform vec3 uSunMieColor;
        uniform float uMieStrength;
        uniform float uStarIntensity;
        uniform float uNightFactor;
        uniform float uTime;
        varying vec3 vDir;

        float hash21(vec2 p) {
          vec3 p3 = fract(vec3(p.xyx) * 0.1031);
          p3 += dot(p3, p3.yzx + 33.33);
          return fract((p3.x + p3.y) * p3.z);
        }

        float noise2(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash21(i), hash21(i + vec2(1.0, 0.0)), u.x),
            mix(hash21(i + vec2(0.0, 1.0)), hash21(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }

        float starHash(vec3 p) {
          p = fract(p * 0.3183099 + 0.1);
          p *= 17.0;
          return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
        }

        void main() {
          vec3 dir = normalize(vDir);
          float h = clamp(dir.y, 0.0, 1.0);

          float horizonPow = pow(1.0 - h, 2.85);
          vec3 sky = mix(uZenithColor, uHorizonColor, horizonPow);

          if (dir.y < 0.0) {
            sky = mix(uHorizonColor, uHorizonColor * 0.55, clamp(-dir.y * 2.8, 0.0, 1.0));
          }

          vec3 L = normalize(uSunDir);
          float sunCos = max(dot(dir, L), 0.0);

          if (dir.y > 0.025 && uNightFactor < 0.95) {
            vec2 cloudUv = dir.xz / (dir.y + 0.18) * 1.45 + vec2(uTime * 0.004, -uTime * 0.002);
            float c1 = noise2(cloudUv * vec2(1.6, 0.7));
            float c2 = noise2(cloudUv * vec2(3.8, 1.9) + vec2(5.2, 1.3));
            float wisp = smoothstep(0.56, 0.88, c1 * 0.65 + c2 * 0.35);
            float cloudFade = smoothstep(0.025, 0.18, dir.y) * (1.0 - smoothstep(0.45, 0.85, dir.y));
            vec3 cloudCol = mix(uHorizonColor * 1.08, uSunMieColor * 0.95, pow(sunCos, 2.2) * 0.75 + 0.15);
            sky = mix(sky, cloudCol, wisp * cloudFade * 0.42 * (1.0 - uNightFactor));
          }

          float mieHalo = pow(sunCos, 5.0) * 0.42 + pow(sunCos, 28.0) * 0.88;
          sky += uSunMieColor * mieHalo * uMieStrength;

          float sunDisc = smoothstep(0.9988, 0.9997, sunCos);
          float dayWeight = 1.0 - uNightFactor;
          sky += uSunMieColor * sunDisc * (2.9 * uMieStrength + 0.5) * dayWeight;

          if (uNightFactor > 0.01) {
            float moonDisc = smoothstep(0.9991, 0.99965, sunCos);
            float moonGlow = pow(sunCos, 64.0) * 0.28;
            sky += vec3(0.55, 0.68, 0.95) * (moonDisc * 0.82 + moonGlow) * uNightFactor;

            // Layered aurora curtains with slow motion, vertical folds and a cool violet edge.
            float nightMask = smoothstep(0.38, 0.96, uNightFactor);
            float azimuth = atan(dir.z, dir.x);
            float broadNoise = noise2(vec2(azimuth * 1.7 - uTime * 0.018, 2.4 + uTime * 0.009));
            float ribbonCenter = 0.38
              + sin(azimuth * 2.15 + uTime * 0.052) * 0.12
              + (broadNoise - 0.5) * 0.12;
            float ribbon = exp(-pow((dir.y - ribbonCenter) * 13.0, 2.0));
            float folds = noise2(vec2(azimuth * 13.0 + uTime * 0.035, dir.y * 2.7 - uTime * 0.075));
            float curtain = ribbon * smoothstep(0.31, 0.68, folds) * smoothstep(0.06, 0.20, dir.y);

            float secondCenter = ribbonCenter + 0.105 + sin(azimuth * 3.1 - uTime * 0.035) * 0.035;
            float secondRibbon = exp(-pow((dir.y - secondCenter) * 19.0, 2.0));
            float secondFolds = noise2(vec2(azimuth * 19.0 - uTime * 0.048, dir.y * 3.4 + uTime * 0.06));
            float secondCurtain = secondRibbon * smoothstep(0.36, 0.74, secondFolds);
            vec3 auroraColor = mix(vec3(0.035, 0.72, 0.34), vec3(0.28, 0.18, 0.72),
              smoothstep(0.42, 0.78, noise2(vec2(azimuth * 2.6 + 1.7, uTime * 0.012 + 0.4))));
            sky += auroraColor * (curtain * 0.46 + secondCurtain * 0.20) * nightMask;
          }

          if (uStarIntensity > 0.01 && dir.y > 0.04) {
            vec3 starCell = floor(dir * 290.0);
            float rnd = starHash(starCell);
            if (rnd > 0.9958) {
              vec3 cellCenter = normalize(starCell + 0.5);
              float d = length(dir - cellCenter) * 290.0;
              float twinkle = 0.68 + 0.32 * sin(uTime * 2.2 + rnd * 110.0);
              float starBright = smoothstep(0.36, 0.08, d) * twinkle * smoothstep(0.04, 0.28, dir.y);
              vec3 starHue = mix(vec3(0.75, 0.86, 1.0), vec3(1.0, 0.92, 0.82), fract(rnd * 37.0));
              sky += starHue * starBright * 0.92 * uStarIntensity;
            }
          }

          gl_FragColor = vec4(sky, 1.0);
        }
      `,
    });

    this.skyMesh = new THREE.Mesh(skyGeo, this.skyMat);
    this.skyMesh.frustumCulled = false;
  }

  public addToScene(scene: THREE.Scene): void {
    scene.add(this.skyMesh);
    scene.add(this.dirLight);
    scene.add(this.dirLight.target);
    scene.add(this.hemiLight);
    for (let i = 0; i < this.dynamicLampLights.length; i++) {
      scene.add(this.dynamicLampLights[i]);
    }
  }

  public setPreset(id: WeatherPresetId, instant = false): void {
    this.currentPresetId = id;
    if (instant) {
      const p = WEATHER_PRESETS[id];
      this.uniforms.uSunDir.value.copy(p.sunDir);
      this.uniforms.uSunColor.value.copy(p.sunColor);
      this.uniforms.uSkyShadowColor.value.copy(p.skyShadowColor);
      this.uniforms.uSssColor.value.copy(p.sssColor);
      this.uniforms.uFogColor.value.copy(p.fogColor);
      this.uniforms.uSunMieColor.value.copy(p.sunMieColor);
      this.uniforms.uFogDensity.value = p.fogDensity;
      this.uniforms.uHeightFalloff.value = p.heightFalloff;
      this.uniforms.uMieStrength.value = p.mieStrength;
      this.uniforms.uDiamondDust.value = p.diamondDustFactor;
      this.skyZenithUniform.copy(p.skyZenithColor);
      this.skyHorizonUniform.copy(p.skyHorizonColor);
      this.currentGradeTint.copy(p.gradeTint);
      this.currentBloomStrength = p.bloomStrength;
      this.currentBloomThreshold = p.bloomThreshold;
      this.currentExposure = p.exposure;
      this.currentNightFactor = p.headlampFactor;
      this.starIntensity = p.starIntensity;
      this.skyMat.uniforms.uStarIntensity.value = this.starIntensity;
      this.skyMat.uniforms.uNightFactor.value = this.currentNightFactor;
    }
  }

  public cyclePreset(): WeatherPresetId {
    const idx = WEATHER_ORDER.indexOf(this.currentPresetId);
    const next = WEATHER_ORDER[(idx + 1) % WEATHER_ORDER.length];
    this.setPreset(next, false);
    return next;
  }

  /**
   * Updates atmospheric uniforms, sky dome, and hybrid Night Piste floodlight pools
   * (12 analytical GLSL lamps + 3 dynamic moving PointLights near the player).
   */
  public update(dt: number, elapsed: number, helmetCam: HelmetCamera, track?: AlpineTrack): void {
    const target = WEATHER_PRESETS[this.currentPresetId];
    const t = clamp(dt * 4.5, 0, 1);

    this.uniforms.uTime.value = elapsed;
    this.uniforms.uSunDir.value.lerp(target.sunDir, t).normalize();
    this.uniforms.uSunColor.value.lerp(target.sunColor, t);
    this.uniforms.uSkyShadowColor.value.lerp(target.skyShadowColor, t);
    this.uniforms.uSssColor.value.lerp(target.sssColor, t);
    this.uniforms.uFogColor.value.lerp(target.fogColor, t);
    this.uniforms.uSunMieColor.value.lerp(target.sunMieColor, t);

    this.uniforms.uFogDensity.value += (target.fogDensity - this.uniforms.uFogDensity.value) * t;
    this.uniforms.uHeightFalloff.value +=
      (target.heightFalloff - this.uniforms.uHeightFalloff.value) * t;
    this.uniforms.uMieStrength.value +=
      (target.mieStrength - this.uniforms.uMieStrength.value) * t;
    this.uniforms.uDiamondDust.value +=
      (target.diamondDustFactor - this.uniforms.uDiamondDust.value) * t;

    this.skyZenithUniform.lerp(target.skyZenithColor, t);
    this.skyHorizonUniform.lerp(target.skyHorizonColor, t);
    this.currentGradeTint.lerp(target.gradeTint, t);

    this.currentBloomStrength += (target.bloomStrength - this.currentBloomStrength) * t;
    this.currentBloomThreshold += (target.bloomThreshold - this.currentBloomThreshold) * t;
    this.currentExposure += (target.exposure - this.currentExposure) * t;
    this.currentNightFactor += (target.headlampFactor - this.currentNightFactor) * t;
    this.starIntensity += (target.starIntensity - this.starIntensity) * t;
    this.skyMat.uniforms.uStarIntensity.value = this.starIntensity;
    this.skyMat.uniforms.uNightFactor.value = this.currentNightFactor;

    const camPos = helmetCam.camera.position;

    // Update 12 analytical Night Piste streetlamps & reassign 3 real PointLights to nearest masts
    const lampCount = track
      ? track.fillNearestStreetLamps(camPos.z, this.uniforms.uLampPos.value)
      : 0;
    this.uniforms.uLampCount.value = lampCount;

    // On floodlit Night Piste, keep skier headlamp softer so warm streetlamp pools stay the star!
    const lampScale = lampCount > 0 ? 0.56 : 1.0;
    this.uniforms.uHeadlampPos.value.copy(helmetCam.headlampPos);
    this.uniforms.uHeadlampDir.value.copy(helmetCam.headlampDir);
    this.uniforms.uHeadlampIntensity.value = helmetCam.headlampIntensity * lampScale;

    // Reassign 3 real PointLights to the 3 lamps closest to camera (zero alloc)
    const lamps = this.uniforms.uLampPos.value;
    if (lampCount > 0) {
      // Find the starting index of the lamp nearest to camPos.z (lamps are ordered along -Z)
      let bestStart = 0;
      let bestDist = Infinity;
      for (let i = 0; i < lampCount; i++) {
        const dz = Math.abs(lamps[i].z - camPos.z);
        if (dz < bestDist) {
          bestDist = dz;
          bestStart = i;
        }
      }
      const first = Math.max(0, Math.min(bestStart - 1, lampCount - 3));
      for (let p = 0; p < this.dynamicLampLights.length; p++) {
        const idx = first + p;
        const pl = this.dynamicLampLights[p];
        if (idx < lampCount && lamps[idx].w > 0.01) {
          pl.position.set(lamps[idx].x, lamps[idx].y, lamps[idx].z);
          pl.intensity = 185.0 * lamps[idx].w;
        } else {
          pl.intensity = 0;
        }
      }
    } else {
      for (let p = 0; p < this.dynamicLampLights.length; p++) {
        this.dynamicLampLights[p].intensity = 0;
      }
    }

    this.skyMesh.position.copy(camPos);

    this.dirLight.position.copy(camPos).addScaledVector(this.uniforms.uSunDir.value, 60.0);
    this.dirLight.target.position.copy(camPos);
    this.dirLight.target.updateMatrixWorld();

    this.dirLight.color.setRGB(
      clamp(this.uniforms.uSunColor.value.r * 0.62, 0, 1.4),
      clamp(this.uniforms.uSunColor.value.g * 0.62, 0, 1.4),
      clamp(this.uniforms.uSunColor.value.b * 0.62, 0, 1.4)
    );
    this.dirLight.intensity = 2.1 * (1.0 - this.currentNightFactor * 0.90);

    this.hemiLight.color.copy(this.skyHorizonUniform);
    this.hemiLight.groundColor.copy(this.uniforms.uSkyShadowColor.value);
    this.hemiLight.intensity = 0.95 * (1.0 - this.currentNightFactor * 0.88);
  }

  public dispose(): void {
    this.skyMesh.geometry.dispose();
    this.skyMat.dispose();
  }
}
