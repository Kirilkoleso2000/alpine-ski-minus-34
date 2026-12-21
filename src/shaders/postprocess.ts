import * as THREE from 'three';

export interface PostProcessState {
  time: number;
  speedKmh: number;
  nearMissFlash: number; // 0..1 transient CA + intensity spike
  distortion: number; // 0..1 user slider
  gogglesEnabled: boolean;
  goggleFrost: number; // 0..1 dynamic powder spray + frost on lens rim
  bloomStrength: number;
  bloomThreshold: number;
  exposure: number;
  gradeTint: THREE.Color;
}

/**
 * Custom zero-allocation HDR WebGL2 optical post-processing pipeline:
 * 1. HalfFloatType multisampled scene RenderTarget
 * 2. Half-res soft-threshold bright extraction (targets HDR snow sparkles > 1.5, sun, headlamp)
 * 3. Quarter-res dual-pass separable Gaussian bloom
 * 4. Unified optical composite: Brown-Conrady GoPro barrel distortion, speed/near-miss radial
 *    chromatic aberration, peripheral radial motion blur (>65 km/h), ACES Filmic tone mapping,
 *    dynamic film grain, lens vignette, and toggleable ski-goggles with dynamic powder frost.
 */
export class AlpinePostProcessor {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly quadScene = new THREE.Scene();
  private readonly quadCamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
  private readonly quadMesh: THREE.Mesh;

  private sceneTarget: THREE.WebGLRenderTarget;
  private brightTarget: THREE.WebGLRenderTarget;
  private blurTargetH: THREE.WebGLRenderTarget;
  private blurTargetV: THREE.WebGLRenderTarget;

  private readonly brightMat: THREE.ShaderMaterial;
  private readonly blurMat: THREE.ShaderMaterial;
  private readonly compositeMat: THREE.ShaderMaterial;

  private readonly texelSizeBright = new THREE.Vector2(1 / 640, 1 / 360);
  private readonly texelSizeBlur = new THREE.Vector2(1 / 320, 1 / 180);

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
    this.blurTargetH = new THREE.WebGLRenderTarget(qw, qh, {
      type: THREE.HalfFloatType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: false,
    });
    this.blurTargetV = new THREE.WebGLRenderTarget(qw, qh, {
      type: THREE.HalfFloatType,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      depthBuffer: false,
    });

    this.texelSizeBright.set(1 / Math.max(1, width), 1 / Math.max(1, height));
    this.texelSizeBlur.set(1 / qw, 1 / qh);

    const fullScreenVert = /* glsl */ `
      varying vec2 vUv;
      void main() {
        vUv = uv;
        gl_Position = vec4(position.xy, 0.0, 1.0);
      }
    `;

    // 1. Selective HDR Bright Extraction (4-tap box filter prevents single-pixel sparkle aliasing)
    this.brightMat = new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tInput: { value: this.sceneTarget.texture },
        uTexelSize: { value: this.texelSizeBright },
        uThreshold: { value: 1.08 },
      },
      vertexShader: fullScreenVert,
      fragmentShader: /* glsl */ `
        uniform sampler2D tInput;
        uniform vec2 uTexelSize;
        uniform float uThreshold;
        varying vec2 vUv;

        vec3 extractBright(vec3 c) {
          float luma = dot(c, vec3(0.2126, 0.7152, 0.0722));
          float knee = uThreshold * 0.35;
          float soft = clamp(luma - uThreshold + knee, 0.0, 2.0 * knee);
          soft = (soft * soft) / max(4.0 * knee, 0.0001);
          float contrib = max(soft, luma - uThreshold) / max(luma, 0.0001);
          // Clamp runaway values to avoid firefly artifacts
          return min(c * contrib, vec3(8.0));
        }

        void main() {
          vec2 d = uTexelSize * 0.5;
          vec3 c0 = extractBright(texture2D(tInput, vUv + vec2(-d.x, -d.y)).rgb);
          vec3 c1 = extractBright(texture2D(tInput, vUv + vec2( d.x, -d.y)).rgb);
          vec3 c2 = extractBright(texture2D(tInput, vUv + vec2(-d.x,  d.y)).rgb);
          vec3 c3 = extractBright(texture2D(tInput, vUv + vec2( d.x,  d.y)).rgb);
          gl_FragColor = vec4((c0 + c1 + c2 + c3) * 0.25, 1.0);
        }
      `,
    });

    // 2. Dual-Pass Separable 9-tap Gaussian Blur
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

    // 3. Unified GoPro Action-Cam + Ski-Goggles + ACES Filmic Composite Shader
    this.compositeMat = new THREE.ShaderMaterial({
      depthTest: false,
      depthWrite: false,
      uniforms: {
        tScene: { value: this.sceneTarget.texture },
        tBloom: { value: this.blurTargetV.texture },
        uAspect: { value: width / Math.max(1, height) },
        uTime: { value: 0 },
        uDistortion: { value: 0.55 },
        uMotionBlur: { value: 0 },
        uChromatic: { value: 0.0025 },
        uBloomStrength: { value: 0.52 },
        uExposure: { value: 1.06 },
        uGradeTint: { value: new THREE.Color(1, 1, 1) },
        uGogglesEnabled: { value: 1.0 },
        uGoggleFrost: { value: 0.0 },
        uNearMissFlash: { value: 0.0 },
      },
      vertexShader: fullScreenVert,
      fragmentShader: /* glsl */ `
        uniform sampler2D tScene;
        uniform sampler2D tBloom;
        uniform float uAspect;
        uniform float uTime;
        uniform float uDistortion;
        uniform float uMotionBlur;
        uniform float uChromatic;
        uniform float uBloomStrength;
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

        // Brown-Conrady wide-angle GoPro barrel distortion with exact corner zoom compensation
        vec2 distortUv(vec2 uv, float k) {
          vec2 p = uv * 2.0 - 1.0;
          float scaleX = min(uAspect, 1.85) / 1.35;
          vec2 aspectP = vec2(p.x * scaleX, p.y);
          float r2 = dot(aspectP, aspectP);
          float k1 = k * 0.14;
          float k2 = k * 0.032;
          // Exact maximum corner r2 guarantees distorted UV stays strictly inside [0, 1] (zero edge streaking)
          float maxR2 = scaleX * scaleX + 1.0;
          float zoom = 1.0 / (1.0 + k1 * maxR2 + k2 * maxR2 * maxR2);
          vec2 distorted = p * zoom * (1.0 + k1 * r2 + k2 * r2 * r2);
          return distorted * 0.5 + 0.5;
        }

        void main() {
          vec2 centered = vUv * 2.0 - 1.0;
          vec2 aspectCentered = vec2(centered.x * min(uAspect, 1.8) * 0.62, centered.y);
          float r = length(aspectCentered);
          float r2 = r * r;

          // 1. GoPro Barrel Distortion
          vec2 baseUv = distortUv(vUv, uDistortion);

          // 2. Dynamic snow-spray & ice frost refraction around outer rim of ski goggles
          float frostMask = 0.0;
          float dropletMask = 0.0;
          if (uGogglesEnabled > 0.5 && uGoggleFrost > 0.01) {
            vec2 fUv = vUv * vec2(uAspect, 1.0);
            float n1 = frostNoise(fUv * 12.0);
            float n2 = frostNoise(fUv * 34.0 + vec2(3.7, 8.1));
            float crystal = n1 * 0.6 + n2 * 0.4;

            // Frost creeps inward from lens edges during hockey-stops & powder sprays
            float rimEdge = smoothstep(0.55 - uGoggleFrost * 0.34, 1.08, r + (crystal - 0.5) * 0.32);
            frostMask = clamp(rimEdge * uGoggleFrost * 1.15, 0.0, 0.92);

            // Discrete frozen powder droplets speckled on the glass
            vec2 dropCell = floor(fUv * 16.0);
            vec2 dropFrac = fract(fUv * 16.0) - 0.5;
            float dropRnd = hash12(dropCell);
            if (dropRnd > 0.78) {
              float dLen = length(dropFrac);
              float dRad = 0.10 + (dropRnd - 0.78) * 0.65;
              dropletMask = smoothstep(dRad, dRad * 0.45, dLen) * smoothstep(0.28, 0.75, r) * uGoggleFrost;
            }

            // Subtle icy optical refraction offset through frost/droplets
            vec2 refractOff = (vec2(n1, n2) - 0.5) * (frostMask * 0.014 + dropletMask * 0.018);
            baseUv += refractOff;
          }

          // 3. Peripheral Radial Motion Blur (center stays crystal sharp; edges streak >65 km/h)
          float edgeMask = smoothstep(0.30, 1.12, r);
          float blurAmt = uMotionBlur * edgeMask * 0.036;

          // 4. Radial Chromatic Aberration (scales with r^2, speed, and Near-Miss flash)
          vec2 radialDir = centered / max(length(centered), 0.0001);
          float caShift = r2 * (uChromatic + uNearMissFlash * 0.018);

          vec3 sceneColor;
          if (blurAmt > 0.0008) {
            vec3 acc = vec3(0.0);
            const int TAPS = 6;
            for (int i = 0; i < TAPS; i++) {
              float fi = float(i) / float(TAPS - 1);
              vec2 tapUv = baseUv - centered * (fi * blurAmt);
              vec2 uvR = clamp(tapUv + radialDir * caShift, vec2(0.001), vec2(0.999));
              vec2 uvG = clamp(tapUv, vec2(0.001), vec2(0.999));
              vec2 uvB = clamp(tapUv - radialDir * caShift, vec2(0.001), vec2(0.999));
              acc.r += texture2D(tScene, uvR).r;
              acc.g += texture2D(tScene, uvG).g;
              acc.b += texture2D(tScene, uvB).b;
            }
            sceneColor = acc / float(TAPS);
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

          // 5. Selective HDR Bloom Composite
          vec3 bloom = texture2D(tBloom, clamp(baseUv, vec2(0.001), vec2(0.999))).rgb;
          vec3 hdr = sceneColor + bloom * uBloomStrength;

          // Subtle Near-Miss adrenaline exposure punch
          hdr *= uExposure * (1.0 + uNearMissFlash * 0.16);
          hdr *= uGradeTint;

          // 6. Ski-Goggles Glass Frost, Powder Droplets & Faint Lens Reflection (in HDR before tone map)
          if (uGogglesEnabled > 0.5) {
            // Subtle curved ski-lens anti-reflective reflection arc in upper-right corner
            float sheenCurve = exp(-pow(length(centered - vec2(0.62, 0.72)) * 1.9, 2.0));
            hdr += vec3(0.11, 0.15, 0.22) * sheenCurve * 0.26;

            // Frosted rim & frozen snow spray catch ambient cold sky light
            if (frostMask > 0.001 || dropletMask > 0.001) {
              vec3 frostTint = vec3(0.84, 0.93, 1.05) * (0.75 + dot(bloom, vec3(0.33)) * 0.8);
              hdr = mix(hdr, frostTint, clamp(frostMask * 0.52 + dropletMask * 0.45, 0.0, 0.68));
            }
          }

          // 7. ACES Filmic Tone Mapping
          vec3 color = acesFilmic(hdr);

          // 8. Natural Optical Vignette + Toggleable Curved Ski-Goggles Frame Rim
          float lensVig = 1.0 - smoothstep(0.62, 1.48, r) * 0.34;
          color *= lensVig;

          if (uGogglesEnabled > 0.5) {
            // Superellipse ski-goggle curved outer bezel (keeps center 90% totally unobstructed)
            vec2 gPos = abs(centered);
            // Subtle nose-bridge contour at very bottom center
            float noseBridge = exp(-pow(centered.x * 5.2, 2.0)) * smoothstep(-0.78, -1.02, centered.y) * 0.18;
            float superE = pow(pow(gPos.x * 1.01, 4.4) + pow(gPos.y * 1.03, 4.4), 1.0 / 4.4) + noseBridge;
            float frameEdge = smoothstep(0.96, 1.045, superE);
            // Dark rubberized frame silhouette + faint inner bevel rim highlight
            float bevel = smoothstep(0.93, 0.965, superE) * (1.0 - frameEdge);
            color += vec3(0.06, 0.08, 0.11) * bevel;
            color = mix(color, vec3(0.015, 0.02, 0.028), frameEdge * 0.92);
          }

          // 9. Fine Dynamic Cinema Film Grain
          float grain = hash12(gl_FragCoord.xy + fract(uTime * 17.3) * 250.0) - 0.5;
          color += grain * 0.018;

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

  public resize(width: number, height: number): void {
    const w = Math.max(2, Math.floor(width));
    const h = Math.max(2, Math.floor(height));
    const bw = Math.max(2, Math.floor(w * 0.5));
    const bh = Math.max(2, Math.floor(h * 0.5));
    const qw = Math.max(2, Math.floor(w * 0.25));
    const qh = Math.max(2, Math.floor(h * 0.25));

    this.sceneTarget.setSize(w, h);
    this.brightTarget.setSize(bw, bh);
    this.blurTargetH.setSize(qw, qh);
    this.blurTargetV.setSize(qw, qh);

    this.texelSizeBright.set(1 / w, 1 / h);
    this.texelSizeBlur.set(1 / qw, 1 / qh);
    this.compositeMat.uniforms.uAspect.value = w / h;
  }

  public render(scene: THREE.Scene, camera: THREE.Camera, state: PostProcessState): void {
    // 1. Render main 3D scene into multisampled HalfFloatType HDR buffer
    this.renderer.setRenderTarget(this.sceneTarget);
    this.renderer.render(scene, camera);

    // 2. Half-res selective HDR bright pass
    this.brightMat.uniforms.tInput.value = this.sceneTarget.texture;
    this.brightMat.uniforms.uThreshold.value = state.bloomThreshold;
    this.quadMesh.material = this.brightMat;
    this.renderer.setRenderTarget(this.brightTarget);
    this.renderer.render(this.quadScene, this.quadCamera);

    // 3. Quarter-res dual-pass separable Gaussian blur (H -> V)
    this.quadMesh.material = this.blurMat;
    this.blurMat.uniforms.tInput.value = this.brightTarget.texture;
    this.blurMat.uniforms.uDirection.value.set(this.texelSizeBlur.x * 1.45, 0);
    this.renderer.setRenderTarget(this.blurTargetH);
    this.renderer.render(this.quadScene, this.quadCamera);

    this.blurMat.uniforms.tInput.value = this.blurTargetH.texture;
    this.blurMat.uniforms.uDirection.value.set(0, this.texelSizeBlur.y * 1.45);
    this.renderer.setRenderTarget(this.blurTargetV);
    this.renderer.render(this.quadScene, this.quadCamera);

    // 4. Unified optical composite to screen
    const speedBlur = Math.max(0, Math.min(1, (state.speedKmh - 65) / 72));
    const speedNorm = Math.max(0, Math.min(1, state.speedKmh / 130));

    const cu = this.compositeMat.uniforms;
    cu.tScene.value = this.sceneTarget.texture;
    cu.tBloom.value = this.blurTargetV.texture;
    cu.uTime.value = state.time;
    cu.uDistortion.value = state.distortion;
    cu.uMotionBlur.value = speedBlur;
    cu.uChromatic.value = 0.0018 + speedNorm * 0.0048;
    cu.uBloomStrength.value = state.bloomStrength;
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
    this.blurTargetH.dispose();
    this.blurTargetV.dispose();
    this.brightMat.dispose();
    this.blurMat.dispose();
    this.compositeMat.dispose();
    this.quadMesh.geometry.dispose();
  }
}
