import * as THREE from 'three';
import { GraphicsQuality } from '../core/types';

export interface PostProcessState {
  time: number;
  speedKmh: number;
  nearMissFlash: number; // 0..1 transient CA + adrenaline exposure spike
  distortion: number; // 0..1 user GoPro barrel distortion slider
  bloomScale: number; // 0..1 user bloom intensity slider
  filmGrain: number; // 0..1 user film grain slider
  gogglesEnabled: boolean;
  goggleFrost: number; // 0..1 dynamic powder spray + frost on lens corners
  bloomStrength: number; // Weather preset base bloom strength
  bloomThreshold: number; // Weather preset HDR threshold (> 1.0)
  exposure: number;
  gradeTint: THREE.Color;
}

/**
 * Custom zero-allocation HDR WebGL2 optical post-processing pipeline:
 * 1. HalfFloatType multisampled scene RenderTarget
 * 2. Half-res Karis-averaged selective HDR bright extraction (catches snow sparkles >1.5, sun, headlamp)
 * 3. Two-level progressive separable Gaussian bloom pyramid (1/4 res crisp + 1/8 res wide halo on High)
 * 4. Unified GoPro optical composite: exact-corner Brown-Conrady barrel distortion, subtle realistic
 *    radial chromatic aberration (+ Near-Miss spike), peripheral radial motion blur (>65 km/h with
 *    crystal-sharp center), ACES Filmic tone mapping, dynamic film grain, soft vignette, and sleek
 *    toggleable ski-goggles frame with dynamic crystalline frost & powder splashes.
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

  constructor(renderer: THREE.WebGLRenderer, width: number, height: number) {
    this.renderer = renderer;

    const gl = renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    const rendererStr = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '') : '';
    const isSoftwareGpu = /swiftshader|llvmpipe|software/i.test(rendererStr);

    const maxSamples =
      renderer.capabilities.isWebGL2 && !isSoftwareGpu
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

    // 1. Karis-weighted 5-tap Selective HDR Bright Extraction (prevents firefly/square sparkle flicker)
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

    // 2. Smooth 9-tap Separable Gaussian Blur (reused across 1/4-res and 1/8-res pyramid levels)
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
          vec3 sum = texture2D(tInput, vUv).rgb * 0.227027;
          sum += texture2D(tInput, vUv + uDirection * 1.384615).rgb * 0.316216;
          sum += texture2D(tInput, vUv - uDirection * 1.384615).rgb * 0.316216;
          sum += texture2D(tInput, vUv + uDirection * 3.230769).rgb * 0.070270;
          sum += texture2D(tInput, vUv - uDirection * 3.230769).rgb * 0.070270;
          gl_FragColor = vec4(sum, 1.0);
        }
      `,
    });

    // 3. Unified Photorealistic GoPro Optical + Ski-Goggles + ACES Filmic Composite Shader
    this.compositeMat = new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tScene: { value: this.sceneTarget.texture },
        tBloomTight: { value: this.blurQ2.texture },
        tBloomWide: { value: this.blurE2.texture },
        uHasWideBloom: { value: 1.0 },
        uHighQuality: { value: 1.0 },
        uAspect: { value: width / Math.max(1, height) },
        uTime: { value: 0 },
        uDistortion: { value: 0.55 },
        uMotionBlur: { value: 0 },
        uChromatic: { value: 0.001 },
        uBloomStrength: { value: 0.48 },
        uFilmGrain: { value: 0.35 },
        uExposure: { value: 1.02 },
        uGradeTint: { value: new THREE.Color(1, 1, 1) },
        uGogglesEnabled: { value: 1.0 },
        uGoggleFrost: { value: 0.0 },
        uNearMissFlash: { value: 0.0 },
      },
      vertexShader: fullScreenVert,
      fragmentShader: /* glsl */ `
        uniform sampler2D tScene;
        uniform sampler2D tBloomTight;
        uniform sampler2D tBloomWide;
        uniform float uHasWideBloom;
        uniform float uHighQuality;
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

        // Crisp ACES Filmic tone mapping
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

        // Brown-Conrady GoPro barrel distortion with exact corner zoom compensation (zero edge streaking)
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

          // 2. Dynamic Crystalline Ski-Goggles Frost & Powder Splashes (only near outer corners!)
          float frostMask = 0.0;
          float dropletMask = 0.0;
          if (uGogglesEnabled > 0.5 && uGoggleFrost > 0.02) {
            vec2 fUv = vUv * vec2(uAspect, 1.0);
            float n1 = frostNoise(fUv * 16.0);
            float n2 = frostNoise(fUv * 42.0 + vec2(3.7, 8.1));
            float crystal = n1 * 0.55 + n2 * 0.45;

            // Frost crystals stay tightly tucked into lens corners and expand inward during hockey-stop sprays
            float cornerStart = 0.82 - uGoggleFrost * 0.34;
            float rimEdge = smoothstep(cornerStart, 1.18, r + (crystal - 0.5) * 0.26);
            frostMask = clamp(rimEdge * uGoggleFrost * 1.15, 0.0, 0.85);

            // Discrete frozen powder droplets speckled on the glass
            vec2 dropCell = floor(fUv * 18.0);
            vec2 dropFrac = fract(fUv * 18.0) - 0.5;
            float dropRnd = hash12(dropCell);
            if (dropRnd > 0.80) {
              float dLen = length(dropFrac);
              float dRad = 0.08 + (dropRnd - 0.80) * 0.58;
              dropletMask = smoothstep(dRad, dRad * 0.42, dLen) * smoothstep(0.45, 0.85, r) * uGoggleFrost;
            }

            // Crisp optical frost micro-refraction
            vec2 refractOff = (vec2(n1, n2) - 0.5) * (frostMask * 0.011 + dropletMask * 0.016);
            baseUv = clamp(baseUv + refractOff, vec2(0.001), vec2(0.999));
          }

          // 3. Peripheral Radial Motion Blur (center 35% stays razor sharp; edges stream > 65 km/h)
          float edgeMask = smoothstep(0.36, 1.15, r);
          float blurAmt = uMotionBlur * edgeMask * 0.048;

          // 4. Subtle Photorealistic Radial Chromatic Aberration (+ punchy adrenaline flash on Near-Miss)
          vec2 radialDir = centered / max(length(centered), 0.0001);
          float caShift = smoothstep(0.18, 1.25, r2) * (uChromatic + uNearMissFlash * 0.0095);

          vec3 sceneColor;
          if (blurAmt > 0.0008) {
            vec3 acc = vec3(0.0);
            float wSum = 0.0;
            if (uHighQuality > 0.5) {
              const int TAPS_HI = 8;
              for (int i = 0; i < TAPS_HI; i++) {
                float fi = float(i) / float(TAPS_HI - 1);
                float w = 1.0 - fi * 0.45;
                vec2 tapUv = baseUv - centered * (fi * blurAmt);
                vec2 uvR = clamp(tapUv + radialDir * caShift, vec2(0.001), vec2(0.999));
                vec2 uvG = clamp(tapUv, vec2(0.001), vec2(0.999));
                vec2 uvB = clamp(tapUv - radialDir * caShift, vec2(0.001), vec2(0.999));
                acc.r += texture2D(tScene, uvR).r * w;
                acc.g += texture2D(tScene, uvG).g * w;
                acc.b += texture2D(tScene, uvB).b * w;
                wSum += w;
              }
            } else {
              const int TAPS_MED = 4;
              for (int i = 0; i < TAPS_MED; i++) {
                float fi = float(i) / float(TAPS_MED - 1);
                float w = 1.0 - fi * 0.4;
                vec2 tapUv = baseUv - centered * (fi * blurAmt);
                vec2 uvR = clamp(tapUv + radialDir * caShift, vec2(0.001), vec2(0.999));
                vec2 uvG = clamp(tapUv, vec2(0.001), vec2(0.999));
                vec2 uvB = clamp(tapUv - radialDir * caShift, vec2(0.001), vec2(0.999));
                acc.r += texture2D(tScene, uvR).r * w;
                acc.g += texture2D(tScene, uvG).g * w;
                acc.b += texture2D(tScene, uvB).b * w;
                wSum += w;
              }
            }
            sceneColor = acc / wSum;
          } else {
            vec2 uvR = clamp(baseUv + radialDir * caShift, vec2(0.001), vec2(0.999));
            vec2 uvG = clamp(baseUv, vec2(0.001), vec2(0.999));
            vec2 uvB = clamp(baseUv - radialDir * caShift, vec2(0.001), vec2(0.999));
            sceneColor = vec3(
              texture2D(tScene, uvR).r,
              texture2D(tScene, uvG).g,
              texture2D(tScene, uvB).b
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

          // Subtle Near-Miss adrenaline brightness punch & weather color grading
          hdr *= uExposure * (1.0 + uNearMissFlash * 0.14);
          hdr *= uGradeTint;

          // 6. Ski-Goggles Anti-Reflective Lens Sheen & Dynamic Crystalline Frost (in HDR before ACES)
          if (uGogglesEnabled > 0.5) {
            // Very subtle curved ski-goggle anti-reflective lens sheen in upper-right corner
            float sheenArc = exp(-pow(length(centered - vec2(0.66, 0.78)) * 2.3, 2.0));
            hdr += vec3(0.06, 0.09, 0.14) * sheenArc * 0.22;

            if (frostMask > 0.001 || dropletMask > 0.001) {
              vec3 frostTint = vec3(0.76, 0.86, 0.98) * (0.65 + dot(bloom, vec3(0.33)) * 0.65);
              hdr = mix(hdr, frostTint, clamp(frostMask * 0.46 + dropletMask * 0.42, 0.0, 0.62));
            }
          }

          // 7. ACES Filmic Tone Mapping
          vec3 color = acesFilmic(hdr);

          // 8. Soft Natural Optical Vignette + Razor-Thin Sleek Ski-Goggles Frame (NO milky white ring!)
          float lensVig = 1.0 - smoothstep(0.68, 1.52, r) * 0.26;
          color *= lensVig;

          if (uGogglesEnabled > 0.5) {
            vec2 gPos = abs(centered);
            // Subtle ergonomic nose-bridge contour at very bottom center
            float noseBridge = exp(-pow(centered.x * 5.8, 2.0)) * smoothstep(-0.84, -1.03, centered.y) * 0.14;
            float superE = pow(pow(gPos.x * 0.995, 5.2) + pow(gPos.y * 1.015, 5.2), 1.0 / 5.2) + noseBridge;
            // Thin dark rubberized outer bezel hugging only outer ~3-4% perimeter
            float frameEdge = smoothstep(0.972, 1.028, superE);
            // Barely perceptible dark-slate rim edge (0.008 linear -> subtle matte highlight, zero white halo!)
            float microBevel = smoothstep(0.962, 0.974, superE) * (1.0 - frameEdge);
            color += vec3(0.006, 0.008, 0.012) * microBevel;
            color = mix(color, vec3(0.008, 0.011, 0.016), frameEdge * 0.94);
          }

          // 9. Luminance-Weighted Dynamic Cinema Film Grain (controlled live by uFilmGrain slider)
          if (uFilmGrain > 0.001) {
            float gNoise = hash12(gl_FragCoord.xy + fract(uTime * 19.7) * 310.0) - 0.5;
            float luma = dot(color, vec3(0.299, 0.587, 0.114));
            // Slightly cleaner in pure highlights, crisp organic cinema grain in midtones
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
    this.compositeMat.uniforms.uHasWideBloom.value = quality === 'high' ? 1.0 : 0.0;
    this.compositeMat.uniforms.uHighQuality.value = quality === 'high' ? 1.0 : 0.0;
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

  public render(scene: THREE.Scene, camera: THREE.Camera, state: PostProcessState): void {
    // 1. Render main 3D scene into multisampled HalfFloatType HDR buffer
    this.renderer.setRenderTarget(this.sceneTarget);
    this.renderer.render(scene, camera);

    const effectiveBloom = state.bloomStrength * state.bloomScale;

    if (effectiveBloom > 0.004) {
      // 2. Half-res Karis-averaged selective HDR bright pass
      this.brightMat.uniforms.tInput.value = this.sceneTarget.texture;
      this.brightMat.uniforms.uThreshold.value = state.bloomThreshold;
      this.quadMesh.material = this.brightMat;
      this.renderer.setRenderTarget(this.brightTarget);
      this.renderer.render(this.quadScene, this.quadCamera);

      // 3. Quarter-res tight circular bloom (H -> V)
      this.quadMesh.material = this.blurMat;
      this.blurMat.uniforms.tInput.value = this.brightTarget.texture;
      this.blurMat.uniforms.uDirection.value.set(this.texelSizeQ.x * 1.35, 0);
      this.renderer.setRenderTarget(this.blurQ1);
      this.renderer.render(this.quadScene, this.quadCamera);

      this.blurMat.uniforms.tInput.value = this.blurQ1.texture;
      this.blurMat.uniforms.uDirection.value.set(0, this.texelSizeQ.y * 1.35);
      this.renderer.setRenderTarget(this.blurQ2);
      this.renderer.render(this.quadScene, this.quadCamera);

      // 4. Eighth-res wide soft atmospheric bloom halo (High quality)
      if (this.quality === 'high') {
        this.blurMat.uniforms.tInput.value = this.blurQ2.texture;
        this.blurMat.uniforms.uDirection.value.set(this.texelSizeE.x * 1.65, 0);
        this.renderer.setRenderTarget(this.blurE1);
        this.renderer.render(this.quadScene, this.quadCamera);

        this.blurMat.uniforms.tInput.value = this.blurE1.texture;
        this.blurMat.uniforms.uDirection.value.set(0, this.texelSizeE.y * 1.65);
        this.renderer.setRenderTarget(this.blurE2);
        this.renderer.render(this.quadScene, this.quadCamera);
      }
    }

    // 5. Unified optical composite to screen
    const speedBlur = Math.max(0, Math.min(1, (state.speedKmh - 65) / 68));
    const speedNorm = Math.max(0, Math.min(1, state.speedKmh / 130));

    const cu = this.compositeMat.uniforms;
    cu.tScene.value = this.sceneTarget.texture;
    cu.tBloomTight.value = this.blurQ2.texture;
    cu.tBloomWide.value = this.blurE2.texture;
    cu.uTime.value = state.time;
    cu.uDistortion.value = state.distortion;
    cu.uMotionBlur.value = speedBlur;
    // Crisp realistic GoPro glass CA (zero rainbow smearing on side trees!)
    cu.uChromatic.value = 0.00045 + speedNorm * 0.00155;
    cu.uBloomStrength.value = effectiveBloom;
    cu.uFilmGrain.value = state.filmGrain;
    cu.uExposure.value = state.exposure;
    cu.uGradeTint.value.copy(state.gradeTint);
    cu.uGogglesEnabled.value = state.gogglesEnabled ? 1.0 : 0.0;
    cu.uGoggleFrost.value = state.goggleFrost;
    cu.uNearMissFlash.value = state.nearMissFlash;

    this.quadMesh.material = this.compositeMat;
    this.renderer.setRenderTarget(null);
    this.renderer.render(this.quadScene, this.quadCamera);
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
