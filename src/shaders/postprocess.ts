import * as THREE from 'three';
import { GraphicsQuality } from '../core/types';

export const VISOR_FLAKE_COUNT = 10;

export interface PostProcessState {
  time: number;
  speedKmh: number;
  nearMissFlash: number; // 0..1 transient CA + adrenaline exposure spike
  distortion: number; // 0..1 user GoPro barrel distortion slider
  bloomScale: number; // 0..1 user bloom intensity slider
  filmGrain: number; // 0..1 user film grain slider
  gogglesEnabled: boolean;
  visorSnow: number;
  goggleFrost: number; // 0..1 delicate corner frost buildup
  visorFlakes: THREE.Vector4[]; // 6 delicate wet snow specks/droplets (uvX, uvY, radius, alpha)
  bloomStrength: number;
  bloomThreshold: number;
  exposure: number;
  gradeTint: THREE.Color;
}

/**
 * Custom zero-allocation HDR WebGL2 optical post-processing pipeline:
 * 1. HalfFloatType multisampled scene RenderTarget (supports Dynamic Resolution Scaling!)
 * 2. Half-res Karis-averaged selective HDR bright extraction (sun, snow sparkles, streetlamps, chalet windows)
 * 3. Two-level progressive circular Gaussian bloom (1/4 + 1/8 on Ultra/High; 1/4 only on Performance)
 * 4. Unified GoPro optical composite: exact-corner Brown-Conrady barrel distortion, delicate realistic
 *    refracting wet snow specks & corner frost on visor (bleeds off with wind/melt in 2-4s),
 *    subtle radial CA (+ Near-Miss spike), speed-driven peripheral radial motion blur (>65 km/h),
 *    ACES Filmic tone mapping, dynamic film grain, soft vignette, and razor-thin ski-goggles frame.
 */
export class AlpinePostProcessor {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly quadScene = new THREE.Scene();
  private readonly quadCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly quadMesh: THREE.Mesh;

  private sceneTarget: THREE.WebGLRenderTarget;
  private brightTarget: THREE.WebGLRenderTarget;
  private blurQ1: THREE.WebGLRenderTarget;
  private blurQ2: THREE.WebGLRenderTarget;
  private blurE1: THREE.WebGLRenderTarget;
  private blurE2: THREE.WebGLRenderTarget;

  private readonly brightMat: THREE.ShaderMaterial;
  private readonly blurMat: THREE.ShaderMaterial;
  private readonly compositeMat: THREE.ShaderMaterial;

  private readonly texelSizeBright = new THREE.Vector2(1 / 640, 1 / 360);
  private readonly texelSizeQ = new THREE.Vector2(1 / 320, 1 / 180);
  private readonly texelSizeE = new THREE.Vector2(1 / 160, 1 / 90);
  private quality: GraphicsQuality = 'high';
  private readonly isSoftwareGpu: boolean;

  constructor(renderer: THREE.WebGLRenderer, width: number, height: number) {
    this.renderer = renderer;

    const gl = renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '') : '';
    this.isSoftwareGpu = /swiftshader|llvmpipe|software/i.test(rendererStr);

    const maxSamples =
      renderer.capabilities.isWebGL2 && !this.isSoftwareGpu
        ? Math.min(2, renderer.capabilities.maxSamples || 0)
        : 0;

    this.sceneTarget = new THREE.WebGLRenderTarget(width, height, {
      type: THREE.HalfFloatType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: true,
      samples: maxSamples,
    });

    const bw = Math.max(2, Math.floor(width * 0.5));
    const bh = Math.max(2, Math.floor(height * 0.5));
    this.brightTarget = new THREE.WebGLRenderTarget(bw, bh, {
      type: THREE.HalfFloatType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: false,
    });

    const qw = Math.max(2, Math.floor(width * 0.25));
    const qh = Math.max(2, Math.floor(height * 0.25));
    this.blurQ1 = new THREE.WebGLRenderTarget(qw, qh, {
      type: THREE.HalfFloatType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: false,
    });
    this.blurQ2 = new THREE.WebGLRenderTarget(qw, qh, {
      type: THREE.HalfFloatType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: false,
    });

    const ew = Math.max(2, Math.floor(width * 0.125));
    const eh = Math.max(2, Math.floor(height * 0.125));
    this.blurE1 = new THREE.WebGLRenderTarget(ew, eh, {
      type: THREE.HalfFloatType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: false,
    });
    this.blurE2 = new THREE.WebGLRenderTarget(ew, eh, {
      type: THREE.HalfFloatType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: false,
    });

    this.texelSizeBright.set(1 / Math.max(1, width), 1 / Math.max(1, height));
    this.texelSizeQ.set(1 / qw, 1 / qh);
    this.texelSizeE.set(1 / ew, 1 / eh);

    const fullScreenVert = /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `;

    // 1. Karis-weighted 5-tap Selective HDR Bright Extraction
    this.brightMat = new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tInput: { value: this.sceneTarget.texture },
        uTexelSize: { value: this.texelSizeBright },
        uThreshold: { value: 1.15 },
      },
      vertexShader: fullScreenVert,
      fragmentShader: /* glsl */ `
        uniform sampler2D tInput;
        uniform vec2 uTexelSize;
        uniform float uThreshold;
        varying vec2 vUv;

        vec3 extractBright(vec3 c) {
          float luma = dot(c, vec3(0.2126, 0.7152, 0.0722));
          float knee = uThreshold * 0.32;
          float soft = clamp(luma - uThreshold + knee, 0.0, 2.0 * knee);
          soft = (soft * soft) / max(4.0 * knee, 0.0001);
          float contrib = max(soft, luma - uThreshold) / max(luma, 0.0001);
          return min(c * contrib, vec3(6.5));
        }

        float karisW(vec3 c) {
          float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
          return 1.0 / (1.0 + l * 0.45);
        }

        void main() {
          vec2 d = uTexelSize * 0.75;
          vec3 c0 = extractBright(texture2D(tInput, vUv).rgb);
          vec3 c1 = extractBright(texture2D(tInput, vUv + vec2(-d.x, -d.y)).rgb);
          vec3 c2 = extractBright(texture2D(tInput, vUv + vec2( d.x, -d.y)).rgb);
          vec3 c3 = extractBright(texture2D(tInput, vUv + vec2(-d.x,  d.y)).rgb);
          vec3 c4 = extractBright(texture2D(tInput, vUv + vec2( d.x,  d.y)).rgb);

          float w0 = karisW(c0) * 1.4;
          float w1 = karisW(c1);
          float w2 = karisW(c2);
          float w3 = karisW(c3);
          float w4 = karisW(c4);

          vec3 avg = (c0 * w0 + c1 * w1 + c2 * w2 + c3 * w3 + c4 * w4) / max(w0 + w1 + w2 + w3 + w4, 0.0001);
          gl_FragColor = vec4(avg, 1.0);
        }
      `,
    });

    // 2. Zero-Gap Smooth Separable Gaussian Blur (eliminates 3x3 dot-grid bloom halos)
    this.blurMat = new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tInput: { value: null },
        uDirection: { value: new THREE.Vector2(1, 0) },
      },
      vertexShader: fullScreenVert,
      fragmentShader: /* glsl */ `
        uniform sampler2D tInput;
        uniform vec2 uDirection;
        varying vec2 vUv;

        void main() {
          vec3 sum = texture2D(tInput, vUv).rgb * 0.28;
          sum += texture2D(tInput, vUv + uDirection * 1.18).rgb * 0.25;
          sum += texture2D(tInput, vUv - uDirection * 1.18).rgb * 0.25;
          sum += texture2D(tInput, vUv + uDirection * 2.55).rgb * 0.11;
          sum += texture2D(tInput, vUv - uDirection * 2.55).rgb * 0.11;
          gl_FragColor = vec4(sum, 1.0);
        }
      `,
    });

    const initFlakes: THREE.Vector4[] = [];
    for (let i = 0; i < VISOR_FLAKE_COUNT; i++) {
      initFlakes.push(new THREE.Vector4(0, 0, 0.01, 0));
    }

    // 3. Unified GoPro Optical + Delicate Visor Snow + ACES Filmic Composite Shader
    this.compositeMat = new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tScene: { value: this.sceneTarget.texture },
        tBloomTight: { value: this.blurQ2.texture },
        tBloomWide: { value: this.blurE2.texture },
        uHasWideBloom: { value: 1.0 },
        uBlurTier: { value: 1.0 }, // 0 = Performance (4 taps), 1 = High (6 taps), 2 = Ultra (8 taps)
        uAspect: { value: width / Math.max(1, height) },
        uTime: { value: 0 },
        uDistortion: { value: 0.55 },
        uMotionBlur: { value: 0 },
        uChromatic: { value: 0.001 },
        uBloomStrength: { value: 0.48 },
        uFilmGrain: { value: 0.32 },
        uExposure: { value: 1.02 },
        uGradeTint: { value: new THREE.Color(1, 1, 1) },
        uGogglesEnabled: { value: 1.0 },
        uGoggleFrost: { value: 0.0 },
        uVisorSnow: { value: 1.0 },
        uVisorFlakes: { value: initFlakes },
        uNearMissFlash: { value: 0.0 },
      },
      vertexShader: fullScreenVert,
      fragmentShader: /* glsl */ `
        #define FLAKE_COUNT ${VISOR_FLAKE_COUNT}

        uniform sampler2D tScene;
        uniform sampler2D tBloomTight;
        uniform sampler2D tBloomWide;
        uniform float uHasWideBloom;
        uniform float uBlurTier;
        uniform float uAspect;
        uniform float uTime;
        uniform float uDistortion;
        uniform float uMotionBlur;
        uniform float uChromatic;
        uniform float uBloomStrength;
        uniform float uFilmGrain;
        uniform float uExposure;
        uniform vec3 uGradeTint;
        uniform float uGogglesEnabled;
        uniform float uGoggleFrost;
        uniform float uVisorSnow;
        uniform vec4 uVisorFlakes[FLAKE_COUNT]; // (uvX, uvY, radius, alpha)
        uniform float uNearMissFlash;

        varying vec2 vUv;

        float hash12(vec2 p) {
          vec3 p3 = fract(vec3(p.xyx) * 0.1031);
          p3 += dot(p3, p3.yzx + 33.33);
          return fract((p3.x + p3.y) * p3.z);
        }

        float frostNoise(vec2 p) {
          vec2 i = floor(p);
          vec2 f = fract(p);
          vec2 u = f * f * (3.0 - 2.0 * f);
          return mix(
            mix(hash12(i), hash12(i + vec2(1.0, 0.0)), u.x),
            mix(hash12(i + vec2(0.0, 1.0)), hash12(i + vec2(1.0, 1.0)), u.x),
            u.y
          );
        }

        vec3 acesFilmic(vec3 x) {
          const float a = 2.51;
          const float b = 0.03;
          const float c = 2.43;
          const float d = 0.59;
          const float e = 0.14;
          return clamp((x * (a * x + b)) / (x * (c * x + d) + e), 0.0, 1.0);
        }

        vec3 linearToSrgb(vec3 c) {
          vec3 lo = c * 12.92;
          vec3 hi = 1.055 * pow(max(c, vec3(0.0)), vec3(1.0 / 2.4)) - 0.055;
          return mix(lo, hi, step(vec3(0.0031308), c));
        }

        vec2 distortUv(vec2 uv, float k) {
          vec2 p = uv * 2.0 - 1.0;
          float scaleX = min(uAspect, 1.85) / 1.35;
          vec2 aspectP = vec2(p.x * scaleX, p.y);
          float r2 = dot(aspectP, aspectP);
          float k1 = k * 0.14;
          float k2 = k * 0.032;
          float maxR2 = scaleX * scaleX + 1.0;
          float zoom = 1.0 / (1.0 + k1 * maxR2 + k2 * maxR2 * maxR2);
          vec2 distorted = p * zoom * (1.0 + k1 * r2 + k2 * r2 * r2);
          return distorted * 0.5 + 0.5;
        }

        void main() {
          vec2 centered = vUv * 2.0 - 1.0;
          vec2 aspectCentered = vec2(centered.x * min(uAspect, 1.8) * 0.58, centered.y);
          float r = length(aspectCentered);
          float r2 = r * r;

          // 1. GoPro Wide-Angle Barrel Distortion
          vec2 baseUv = distortUv(vUv, uDistortion);

          // 2. Delicate Realistic Snow & Corner Frost on Goggle Visor (never obstructs center view!)
          float cornerFrost = 0.0;
          float flakeFrost = 0.0;
          float flakeSpec = 0.0;

          if (uGogglesEnabled > 0.5) {
            vec2 fUv = vUv * vec2(uAspect, 1.0);

            // Barely-perceptible ice frost tucked strictly into outer bezel corners
            if (uGoggleFrost > 0.015) {
              float n1 = frostNoise(fUv * 18.0);
              float n2 = frostNoise(fUv * 48.0 + vec2(3.7, 8.1));
              float crystal = n1 * 0.55 + n2 * 0.45;
              float cornerStart = 0.90 - uGoggleFrost * 0.22;
              float rimEdge = smoothstep(cornerStart, 1.24, r + (crystal - 0.5) * 0.24);
              cornerFrost = clamp(rimEdge * uGoggleFrost * 0.72 * uVisorSnow, 0.0, 0.52);
              baseUv += (vec2(n1, n2) - 0.5) * (cornerFrost * 0.0085);
            }

            // 6 discrete tiny translucent refracting wet snowflakes / droplets on the visor!
            vec2 aspectVec = vec2(uAspect, 1.0);
            for (int i = 0; i < FLAKE_COUNT; i++) {
              vec4 fl = uVisorFlakes[i];
              if (fl.w <= 0.01) continue;
              vec2 delta = (vUv - fl.xy) * aspectVec;
              float d = length(delta);
              float rad = fl.z;
              if (d < rad * 1.45) {
                // Organic slightly irregular wet snowflake/droplet rim
                float ang = atan(delta.y, delta.x);
                float wobble = 0.88 + 0.14 * sin(ang * 3.0 + float(i) * 2.1) + 0.08 * cos(ang * 5.0 - float(i));
                float effR = rad * wobble;
                float mask = smoothstep(effR, effR * 0.35, d) * fl.w;
                if (mask > 0.005) {
                  // Spherical convex optical refraction bending the world subtly through the wet drop
                  vec2 dropN = delta / max(effR, 0.0001);
                  baseUv -= dropN * (mask * 0.011 * (0.75 + uVisorSnow * 0.25));
                  // Translucent icy crystal interior (delicate, lets background shine through!)
                  flakeFrost = max(flakeFrost, mask * (0.20 + uVisorSnow * 0.08));
                  // Crisp tiny specular highlight on upper rim of melting snow droplet
                  float rimGlint = pow(clamp(dot(normalize(vec3(dropN, 0.65)), normalize(vec3(-0.35, 0.65, 0.7))), 0.0, 1.0), 18.0);
                  flakeSpec += rimGlint * mask * 0.55;
                }
              }
            }
            baseUv = clamp(baseUv, vec2(0.001), vec2(0.999));
          }

          // 3. Peripheral Radial Motion Blur (center 36% crystal sharp; outer edges stream > 65 km/h)
          float edgeMask = smoothstep(0.36, 1.15, r);
          float blurAmt = uMotionBlur * edgeMask * 0.074;

          // 4. Subtle Photorealistic Radial Chromatic Aberration (+ adrenaline flash on Near-Miss)
          vec2 radialDir = centered / max(length(centered), 0.0001);
          float caShift = smoothstep(0.18, 1.25, r2) * (uChromatic + uNearMissFlash * 0.0095);

          vec3 sceneColor;
          if (blurAmt > 0.0008) {
            vec3 acc = vec3(0.0);
            float wSum = 0.0;
            if (uBlurTier > 1.5) {
              const int TAPS_U = 8;
              for (int i = 0; i < TAPS_U; i++) {
                float fi = float(i) / float(TAPS_U - 1);
                float w = 1.0 - fi * 0.45;
                vec2 tapUv = baseUv - centered * (fi * blurAmt);
                acc.r += texture2D(tScene, clamp(tapUv + radialDir * caShift, vec2(0.001), vec2(0.999))).r * w;
                acc.g += texture2D(tScene, clamp(tapUv, vec2(0.001), vec2(0.999))).g * w;
                acc.b += texture2D(tScene, clamp(tapUv - radialDir * caShift, vec2(0.001), vec2(0.999))).b * w;
                wSum += w;
              }
            } else if (uBlurTier > 0.5) {
              const int TAPS_H = 6;
              for (int i = 0; i < TAPS_H; i++) {
                float fi = float(i) / float(TAPS_H - 1);
                float w = 1.0 - fi * 0.42;
                vec2 tapUv = baseUv - centered * (fi * blurAmt);
                acc.r += texture2D(tScene, clamp(tapUv + radialDir * caShift, vec2(0.001), vec2(0.999))).r * w;
                acc.g += texture2D(tScene, clamp(tapUv, vec2(0.001), vec2(0.999))).g * w;
                acc.b += texture2D(tScene, clamp(tapUv - radialDir * caShift, vec2(0.001), vec2(0.999))).b * w;
                wSum += w;
              }
            } else {
              const int TAPS_P = 4;
              for (int i = 0; i < TAPS_P; i++) {
                float fi = float(i) / float(TAPS_P - 1);
                float w = 1.0 - fi * 0.38;
                vec2 tapUv = baseUv - centered * (fi * blurAmt);
                acc.r += texture2D(tScene, clamp(tapUv + radialDir * caShift, vec2(0.001), vec2(0.999))).r * w;
                acc.g += texture2D(tScene, clamp(tapUv, vec2(0.001), vec2(0.999))).g * w;
                acc.b += texture2D(tScene, clamp(tapUv - radialDir * caShift, vec2(0.001), vec2(0.999))).b * w;
                wSum += w;
              }
            }
            sceneColor = acc / wSum;
          } else {
            sceneColor = vec3(
              texture2D(tScene, clamp(baseUv + radialDir * caShift, vec2(0.001), vec2(0.999))).r,
              texture2D(tScene, clamp(baseUv, vec2(0.001), vec2(0.999))).g,
              texture2D(tScene, clamp(baseUv - radialDir * caShift, vec2(0.001), vec2(0.999))).b
            );
          }

          // 5. Two-Level Circular Selective HDR Bloom Composite
          vec2 bloomUv = clamp(baseUv, vec2(0.001), vec2(0.999));
          vec3 bloomTight = texture2D(tBloomTight, bloomUv).rgb;
          vec3 bloom = bloomTight;
          if (uHasWideBloom > 0.5) {
            vec3 bloomWide = texture2D(tBloomWide, bloomUv).rgb;
            bloom = bloomTight * 0.56 + bloomWide * 0.44;
          }
          vec3 hdr = sceneColor + bloom * uBloomStrength;

          hdr *= uExposure * (1.0 + uNearMissFlash * 0.14);
          hdr *= uGradeTint;

          // 6. Delicate Visor Anti-Reflective Sheen, Translucent Snow Specks & Corner Frost
          if (uGogglesEnabled > 0.5) {
            float sheenArc = exp(-pow(length(centered - vec2(0.66, 0.78)) * 2.4, 2.0));
            hdr += vec3(0.055, 0.085, 0.13) * sheenArc * 0.20;

            float totalFrost = clamp(cornerFrost * 0.48 + flakeFrost, 0.0, 0.54);
            if (totalFrost > 0.001 || flakeSpec > 0.001) {
              vec3 frostTint = vec3(0.78, 0.88, 0.99) * (0.62 + dot(bloom, vec3(0.33)) * 0.55);
              hdr = mix(hdr, frostTint, totalFrost);
              hdr += vec3(0.95, 1.0, 1.12) * flakeSpec;
            }
          }

          // 7. ACES Filmic Tone Mapping
          vec3 color = acesFilmic(hdr);

          // 8. Soft Optical Vignette + Razor-Thin Sleek Ski-Goggles Frame
          float lensVig = 1.0 - smoothstep(0.68, 1.52, r) * 0.25;
          color *= lensVig;

          if (uGogglesEnabled > 0.5) {
            vec2 gPos = abs(centered);
            float noseBridge = exp(-pow(centered.x * 5.8, 2.0)) * smoothstep(-0.84, -1.03, centered.y) * 0.14;
            float superE = pow(pow(gPos.x * 0.995, 5.2) + pow(gPos.y * 1.015, 5.2), 1.0 / 5.2) + noseBridge;
            float frameEdge = smoothstep(0.974, 1.028, superE);
            float microBevel = smoothstep(0.964, 0.975, superE) * (1.0 - frameEdge);
            color += vec3(0.005, 0.007, 0.011) * microBevel;
            color = mix(color, vec3(0.008, 0.011, 0.016), frameEdge * 0.94);
          }

          // 9. Luminance-Weighted Dynamic Cinema Film Grain
          if (uFilmGrain > 0.001) {
            float gNoise = hash12(gl_FragCoord.xy + fract(uTime * 19.7) * 310.0) - 0.5;
            float luma = dot(color, vec3(0.299, 0.587, 0.114));
            float grainWeight = mix(0.65, 1.0, 1.0 - luma * 0.45);
            color += gNoise * (uFilmGrain * 0.036) * grainWeight;
          }

          // 10. Linear to sRGB Display Encoding
          color = linearToSrgb(clamp(color, 0.0, 1.0));
          gl_FragColor = vec4(color, 1.0);
        }
      `,
    });

    this.quadMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), this.compositeMat);
    this.quadMesh.frustumCulled = false;
    this.quadScene.add(this.quadMesh);
  }

  public setQuality(quality: GraphicsQuality): void {
    this.quality = quality;
    this.compositeMat.uniforms.uHasWideBloom.value = quality === 'performance' ? 0.0 : 1.0;
    this.compositeMat.uniforms.uBlurTier.value =
      quality === 'ultra' ? 2.0 : quality === 'high' ? 1.0 : 0.0;

    // Update MSAA sample count cleanly on hardware GPUs
    if (this.renderer.capabilities.isWebGL2 && !this.isSoftwareGpu) {
      const wantSamples = quality === 'performance' ? 0 : Math.min(2, this.renderer.capabilities.maxSamples || 0);
      if (this.sceneTarget.samples !== wantSamples) {
        const w = this.sceneTarget.width;
        const h = this.sceneTarget.height;
        this.sceneTarget.dispose();
        this.sceneTarget = new THREE.WebGLRenderTarget(w, h, {
          type: THREE.HalfFloatType,
          minFilter: THREE.LinearFilter,
          magFilter: THREE.LinearFilter,
          depthBuffer: true,
          samples: wantSamples,
        });
      }
    }
  }

  public resize(width: number, height: number): void {
    const w = Math.max(2, Math.floor(width));
    const h = Math.max(2, Math.floor(height));
    const bw = Math.max(2, Math.floor(w * 0.5));
    const bh = Math.max(2, Math.floor(h * 0.5));
    const qw = Math.max(2, Math.floor(w * 0.25));
    const qh = Math.max(2, Math.floor(h * 0.25));
    const ew = Math.max(2, Math.floor(w * 0.125));
    const eh = Math.max(2, Math.floor(h * 0.125));

    this.sceneTarget.setSize(w, h);
    this.brightTarget.setSize(bw, bh);
    this.blurQ1.setSize(qw, qh);
    this.blurQ2.setSize(qw, qh);
    this.blurE1.setSize(ew, eh);
    this.blurE2.setSize(ew, eh);

    this.texelSizeBright.set(1 / w, 1 / h);
    this.texelSizeQ.set(1 / qw, 1 / qh);
    this.texelSizeE.set(1 / ew, 1 / eh);
    this.compositeMat.uniforms.uAspect.value = w / h;
  }

  public lastDrawCalls = 0;
  public lastSceneDrawCalls = 0;

  public render(scene: THREE.Scene, camera: THREE.Camera, state: PostProcessState): void {
    let totalCalls = 0;
    this.renderer.setRenderTarget(this.sceneTarget);
    this.renderer.render(scene, camera);
    this.lastSceneDrawCalls = this.renderer.info.render.calls;
    totalCalls += this.lastSceneDrawCalls;

    const effectiveBloom = state.bloomStrength * state.bloomScale;

    if (effectiveBloom > 0.004) {
      this.brightMat.uniforms.tInput.value = this.sceneTarget.texture;
      this.brightMat.uniforms.uThreshold.value = state.bloomThreshold;
      this.quadMesh.material = this.brightMat;
      this.renderer.setRenderTarget(this.brightTarget);
      this.renderer.render(this.quadScene, this.quadCamera);
      totalCalls += this.renderer.info.render.calls;

      this.quadMesh.material = this.blurMat;
      this.blurMat.uniforms.tInput.value = this.brightTarget.texture;
      this.blurMat.uniforms.uDirection.value.set(this.texelSizeQ.x, 0);
      this.renderer.setRenderTarget(this.blurQ1);
      this.renderer.render(this.quadScene, this.quadCamera);
      totalCalls += this.renderer.info.render.calls;

      this.blurMat.uniforms.tInput.value = this.blurQ1.texture;
      this.blurMat.uniforms.uDirection.value.set(0, this.texelSizeQ.y);
      this.renderer.setRenderTarget(this.blurQ2);
      this.renderer.render(this.quadScene, this.quadCamera);
      totalCalls += this.renderer.info.render.calls;

      if (this.quality !== 'performance') {
        this.blurMat.uniforms.tInput.value = this.blurQ2.texture;
        this.blurMat.uniforms.uDirection.value.set(this.texelSizeE.x, 0);
        this.renderer.setRenderTarget(this.blurE1);
        this.renderer.render(this.quadScene, this.quadCamera);
        totalCalls += this.renderer.info.render.calls;

        this.blurMat.uniforms.tInput.value = this.blurE1.texture;
        this.blurMat.uniforms.uDirection.value.set(0, this.texelSizeE.y);
        this.renderer.setRenderTarget(this.blurE2);
        this.renderer.render(this.quadScene, this.quadCamera);
        totalCalls += this.renderer.info.render.calls;
      }
    }

    const speedBlur = Math.max(0, Math.min(1, (state.speedKmh - 50) / 76));
    const speedNorm = Math.max(0, Math.min(1, state.speedKmh / 130));

    const cu = this.compositeMat.uniforms;
    cu.tScene.value = this.sceneTarget.texture;
    cu.tBloomTight.value = this.blurQ2.texture;
    cu.tBloomWide.value = this.blurE2.texture;
    cu.uTime.value = state.time;
    cu.uDistortion.value = state.distortion;
    cu.uMotionBlur.value = speedBlur;
    cu.uChromatic.value = 0.00045 + speedNorm * 0.00155;
    cu.uBloomStrength.value = effectiveBloom;
    cu.uFilmGrain.value = state.filmGrain;
    cu.uExposure.value = state.exposure;
    cu.uGradeTint.value.copy(state.gradeTint);
    cu.uGogglesEnabled.value = state.gogglesEnabled ? 1.0 : 0.0;
    cu.uVisorSnow.value = state.visorSnow;
    cu.uGoggleFrost.value = state.goggleFrost;
    cu.uVisorFlakes.value = state.visorFlakes;
    cu.uNearMissFlash.value = state.nearMissFlash;

    this.quadMesh.material = this.compositeMat;
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.quadScene, this.quadCamera);
    totalCalls += this.renderer.info.render.calls;
    this.lastDrawCalls = totalCalls;
  }

  public dispose(): void {
    this.sceneTarget.dispose();
    this.brightTarget.dispose();
    this.blurQ1.dispose();
    this.blurQ2.dispose();
    this.blurE1.dispose();
    this.blurE2.dispose();
    this.brightMat.dispose();
    this.blurMat.dispose();
    this.compositeMat.dispose();
    this.quadMesh.geometry.dispose();
  }
}
