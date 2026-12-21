import * as THREE from 'three';
import { clamp } from '../core/rng';
import { WeatherPresetId } from '../core/types';
import { HelmetCamera } from '../camera/helmetCamera';

export interface WeatherPresetConfig {
  id: WeatherPresetId;
  label: string;
  sunDir: THREE.Vector3;
  sunColor: THREE.Color; // Linear HDR
  skyShadowColor: THREE.Color; // Saturated blue shadow tint
  sssColor: THREE.Color; // Two-tone snow subsurface tint
  fogColor: THREE.Color;
  sunMieColor: THREE.Color;
  skyZenithColor: THREE.Color;
  skyHorizonColor: THREE.Color;
  fogDensity: number;
  heightFalloff: number;
  mieStrength: number;
  headlampFactor: number;
  starIntensity: number;
  diamondDustFactor: number; // Extra airborne shimmering crystals in -34 frost
  gradeTint: THREE.Color; // Post-process color grading multiplier
  bloomStrength: number;
  bloomThreshold: number;
  exposure: number;
}

/**
 * Shared uniform bag referenced by snow, foliage, rocks, peaks, and particle shaders.
 * Mutated in place every frame (zero allocations).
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
}

export const WEATHER_ORDER: WeatherPresetId[] = ['alpenglow', 'frost34', 'night'];

export const WEATHER_PRESETS: Record<WeatherPresetId, WeatherPresetConfig> = {
  alpenglow: {
    id: 'alpenglow',
    label: 'ALPENGLOW',
    sunDir: new THREE.Vector3(-0.48, 0.175, -0.86).normalize(),
    sunColor: new THREE.Color().setRGB(2.65, 1.68, 1.08),
    skyShadowColor: new THREE.Color().setRGB(0.14, 0.30, 0.64),
    sssColor: new THREE.Color().setRGB(1.15, 0.56, 0.40),
    fogColor: new THREE.Color().setRGB(0.38, 0.50, 0.74),
    sunMieColor: new THREE.Color().setRGB(2.15, 1.02, 0.62),
    skyZenithColor: new THREE.Color().setRGB(0.055, 0.14, 0.38),
    skyHorizonColor: new THREE.Color().setRGB(0.56, 0.52, 0.68),
    fogDensity: 0.0028,
    heightFalloff: 0.011,
    mieStrength: 0.96,
    headlampFactor: 0.0,
    starIntensity: 0.0,
    diamondDustFactor: 0.25,
    gradeTint: new THREE.Color().setRGB(1.03, 0.99, 0.97),
    bloomStrength: 0.52,
    bloomThreshold: 1.08,
    exposure: 1.06,
  },
  frost34: {
    id: 'frost34',
    label: 'МОРОЗ −34°',
    sunDir: new THREE.Vector3(0.32, 0.23, -0.92).normalize(),
    sunColor: new THREE.Color().setRGB(1.55, 1.72, 1.92),
    skyShadowColor: new THREE.Color().setRGB(0.16, 0.31, 0.48),
    sssColor: new THREE.Color().setRGB(0.55, 0.85, 1.05),
    fogColor: new THREE.Color().setRGB(0.54, 0.66, 0.78),
    sunMieColor: new THREE.Color().setRGB(1.32, 1.44, 1.58),
    skyZenithColor: new THREE.Color().setRGB(0.22, 0.34, 0.48),
    skyHorizonColor: new THREE.Color().setRGB(0.62, 0.73, 0.84),
    fogDensity: 0.0112,
    heightFalloff: 0.008,
    mieStrength: 0.62,
    headlampFactor: 0.0,
    starIntensity: 0.0,
    diamondDustFactor: 1.0,
    gradeTint: new THREE.Color().setRGB(0.92, 0.99, 1.07),
    bloomStrength: 0.48,
    bloomThreshold: 1.12,
    exposure: 1.02,
  },
  night: {
    id: 'night',
    label: 'НОЧЬ',
    sunDir: new THREE.Vector3(-0.36, 0.48, -0.80).normalize(),
    sunColor: new THREE.Color().setRGB(0.17, 0.27, 0.48),
    skyShadowColor: new THREE.Color().setRGB(0.022, 0.045, 0.115),
    sssColor: new THREE.Color().setRGB(0.09, 0.18, 0.38),
    fogColor: new THREE.Color().setRGB(0.028, 0.055, 0.125),
    sunMieColor: new THREE.Color().setRGB(0.11, 0.20, 0.38),
    skyZenithColor: new THREE.Color().setRGB(0.008, 0.016, 0.045),
    skyHorizonColor: new THREE.Color().setRGB(0.036, 0.072, 0.16),
    fogDensity: 0.0054,
    heightFalloff: 0.012,
    mieStrength: 0.45,
    headlampFactor: 1.0,
    starIntensity: 1.0,
    diamondDustFactor: 0.55,
    gradeTint: new THREE.Color().setRGB(0.94, 0.98, 1.06),
    bloomStrength: 0.64,
    bloomThreshold: 0.96,
    exposure: 1.12,
  },
};

/**
 * Manages the procedural atmospheric sky dome, scene directional/hemisphere lights,
 * smooth preset transitions across Alpenglow / Frost -34° / Night, and shared shader uniforms.
 */
export class AlpineAtmosphere {
  public readonly uniforms: AtmosphereUniforms;
  public readonly skyMesh: THREE.Mesh;
  public readonly dirLight: THREE.DirectionalLight;
  public readonly hemiLight: THREE.HemisphereLight;

  public currentPresetId: WeatherPresetId = 'alpenglow';
  public currentGradeTint = new THREE.Color(1, 1, 1);
  public currentBloomStrength = 0.52;
  public currentBloomThreshold = 1.08;
  public currentExposure = 1.06;
  public currentNightFactor = 0;

  private readonly skyMat: THREE.ShaderMaterial;
  private readonly skyZenithUniform = new THREE.Color();
  private readonly skyHorizonUniform = new THREE.Color();
  private starIntensity = 0;

  constructor() {
    const initial = WEATHER_PRESETS.alpenglow;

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
    };

    this.skyZenithUniform.copy(initial.skyZenithColor);
    this.skyHorizonUniform.copy(initial.skyHorizonColor);
    this.currentGradeTint.copy(initial.gradeTint);

    // Three.js lights for standard PBR objects (3D skis, poles, metallic edges, finish gantry)
    this.dirLight = new THREE.DirectionalLight(0xffdcb8, 3.2);
    this.hemiLight = new THREE.HemisphereLight(0x4b78c2, 0x263a5c, 1.15);

    // Procedural HDR Sky Dome with Mie solar aureole, crisp sun disc, and alpine night stars
    const skyGeo = new THREE.SphereGeometry(1450, 32, 20);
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
        uniform float uTime;
        varying vec3 vDir;

        float starHash(vec3 p) {
          p = fract(p * 0.3183099 + 0.1);
          p *= 17.0;
          return fract(p.x * p.y * p.z * (p.x + p.y + p.z));
        }

        void main() {
          vec3 dir = normalize(vDir);
          float h = clamp(dir.y, 0.0, 1.0);

          // Rayleigh vertical atmospheric gradient
          float horizonPow = pow(1.0 - h, 2.65);
          vec3 sky = mix(uZenithColor, uHorizonColor, horizonPow);

          // Lower hemisphere blends smoothly into horizon fog
          if (dir.y < 0.0) {
            sky = mix(uHorizonColor, uHorizonColor * 0.65, clamp(-dir.y * 2.5, 0.0, 1.0));
          }

          // Mie solar scattering & HDR sun disc
          float sunCos = max(dot(dir, normalize(uSunDir)), 0.0);
          float mieHalo = pow(sunCos, 5.5) * 0.55 + pow(sunCos, 36.0) * 1.15;
          float sunDisc = smoothstep(0.9991, 0.99975, sunCos);

          sky += uSunMieColor * mieHalo * uMieStrength;
          // Bright HDR sun disc (>4.0) caught cleanly by selective bloom
          sky += uSunMieColor * sunDisc * (3.6 * uMieStrength + 0.6);

          // Crisp alpine night stars in dark zenith sky
          if (uStarIntensity > 0.01 && dir.y > 0.05) {
            vec3 starCell = floor(dir * 260.0);
            float rnd = starHash(starCell);
            if (rnd > 0.9965) {
              vec3 cellCenter = normalize(starCell + 0.5);
              float d = length(dir - cellCenter) * 260.0;
              float twinkle = 0.72 + 0.28 * sin(uTime * 2.5 + rnd * 90.0);
              float starBright = smoothstep(0.42, 0.06, d) * twinkle * smoothstep(0.05, 0.3, dir.y);
              sky += vec3(0.85, 0.92, 1.15) * starBright * 2.4 * uStarIntensity;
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
    }
  }

  public cyclePreset(): WeatherPresetId {
    const idx = WEATHER_ORDER.indexOf(this.currentPresetId);
    const next = WEATHER_ORDER[(idx + 1) % WEATHER_ORDER.length];
    this.setPreset(next, false);
    return next;
  }

  public update(dt: number, elapsed: number, helmetCam: HelmetCamera): void {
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

    // Sync headlamp uniforms for all custom GLSL shaders
    this.uniforms.uHeadlampPos.value.copy(helmetCam.headlampPos);
    this.uniforms.uHeadlampDir.value.copy(helmetCam.headlampDir);
    this.uniforms.uHeadlampIntensity.value = helmetCam.headlampIntensity;

    // Keep sky dome centered on camera
    this.skyMesh.position.copy(helmetCam.camera.position);

    // Sync PBR directional & hemisphere lights for 3D skis, poles, and metallic edges
    const camPos = helmetCam.camera.position;
    this.dirLight.position
      .copy(camPos)
      .addScaledVector(this.uniforms.uSunDir.value, 60.0);
    this.dirLight.target.position.copy(camPos);
    this.dirLight.target.updateMatrixWorld();

    this.dirLight.color.setRGB(
      clamp(this.uniforms.uSunColor.value.r * 0.5, 0, 1.5),
      clamp(this.uniforms.uSunColor.value.g * 0.5, 0, 1.5),
      clamp(this.uniforms.uSunColor.value.b * 0.5, 0, 1.5)
    );
    this.dirLight.intensity = 2.4 * (1.0 - this.currentNightFactor * 0.82);

    this.hemiLight.color.copy(this.skyHorizonUniform);
    this.hemiLight.groundColor.copy(this.uniforms.uSkyShadowColor.value);
    this.hemiLight.intensity = 1.15 * (1.0 - this.currentNightFactor * 0.72);
  }
}
