import * as THREE from 'three';
import { TRAIL_BUFFER_SIZE } from '../physics/skiPhysics';
import { AtmosphereUniforms } from '../world/atmosphere';
import { ALPINE_COMMON_GLSL } from './atmosphereGlsl';

/**
 * Custom HDR GLSL Snow Material:
 * - Stochastic ice-crystal micro-sparkle BRDF (HDR luminance > 1.5 caught by selective bloom)
 * - Wrap lighting + two-tone subsurface scattering (deep azure sky shadows + warm sunlit highlights)
 * - Procedural corduroy snowcat grooves in groomed center transitioning to deep powder pillows on flanks
 * - Live ring-buffer twin ski-edge carving tracks with depressed darkened grooves & raised snow lips
 * - Night headlamp spotlight illumination & specular sparkles + shared Mie height/distance fog
 */
export function createAlpineSnowMaterial(
  atmo: AtmosphereUniforms,
  trailA: THREE.Vector4[],
  trailB: THREE.Vector4[]
): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uTime: atmo.uTime,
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
      uDiamondDust: atmo.uDiamondDust,
      uTrailA: { value: trailA },
      uTrailB: { value: trailB },
    },
    vertexShader: /* glsl */ `
      attribute float aGroom;
      attribute vec2 aTrackTangent;

      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying float vGroom;
      varying vec2 vTrackTangent;

      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        vGroom = aGroom;
        vTrackTangent = normalize(aTrackTangent);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      #define TRAIL_COUNT ${TRAIL_BUFFER_SIZE}

      uniform float uTime;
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
      uniform float uDiamondDust;

      uniform vec4 uTrailA[TRAIL_COUNT];
      uniform vec4 uTrailB[TRAIL_COUNT];

      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying float vGroom;
      varying vec2 vTrackTangent;

      ${ALPINE_COMMON_GLSL}

      /**
       * Evaluates stochastic ice-crystal sparkle BRDF at a given world cell frequency.
       */
      float evalCrystalSparkle(vec2 xz, vec3 baseN, vec3 H, float freq) {
        vec2 cell = floor(xz * freq);
        vec3 rnd = hash32(cell + vec2(freq * 3.17, freq * 1.91));
        // Random ice crystal micro-facet tilted around surface normal
        vec3 microN = normalize(baseN + (rnd - 0.5) * 0.72);
        float ndh = max(dot(microN, H), 0.0);
        // Very sharp lobe so only aligned individual crystals flash brilliantly
        float glint = pow(ndh, 190.0);
        // Gate sparse crystal density so sparkles look like crisp diamonds, not noisy static
        float crystalGate = smoothstep(0.56, 0.95, rnd.z);
        return glint * crystalGate;
      }

      void main() {
        vec3 V = normalize(cameraPosition - vWorldPos);
        float camDist = length(cameraPosition - vWorldPos);
        vec3 N = normalize(vWorldNormal);

        // Local curve-aligned orthonormal basis on the snow surface
        vec2 tanXZ = normalize(vTrackTangent);
        vec2 rightXZ = vec2(-tanXZ.y, tanXZ.x); // Perpendicular across the piste

        float acrossCoord = dot(vWorldPos.xz, rightXZ);
        float alongCoord = dot(vWorldPos.xz, tanXZ);

        // 1. PROCEDURAL MICRO-RELIEF NORMALS: Corduroy snowcat ribs vs Deep powder pillows
        // Fade ultra-high-frequency corduroy gently with distance to avoid aliasing shimmer
        float cordFade = 1.0 - smoothstep(26.0, 95.0, camDist);
        float cordPhase = acrossCoord * 19.5;
        // Sharp snowcat ridge derivative + fine secondary micro-groove
        float cordDeriv = (cos(cordPhase) * 0.145 + cos(cordPhase * 2.0 + 0.4) * 0.045) * cordFade;
        // Subtle snowcat tiller seam variation every ~4.5m across piste
        float tillerSeam = sin(acrossCoord * 1.45) * 0.025 * cordFade;

        // Multi-layered deep powder pillows & wind-sculpted sastrugi outside groomed zone
        float n0 = fbm2(vWorldPos.xz * 0.38);
        float nX = fbm2((vWorldPos.xz + vec2(0.28, 0.0)) * 0.38);
        float nZ = fbm2((vWorldPos.xz + vec2(0.0, 0.28)) * 0.38);
        vec2 powderGrad = vec2(nX - n0, nZ - n0) * 1.65;

        // Fine grainy snow micro-bump everywhere close to camera
        float fineFade = 1.0 - smoothstep(10.0, 48.0, camDist);
        float fn0 = valueNoise2(vWorldPos.xz * 3.8);
        float fnX = valueNoise2((vWorldPos.xz + vec2(0.09, 0.0)) * 3.8);
        float fnZ = valueNoise2((vWorldPos.xz + vec2(0.0, 0.09)) * 3.8);
        vec2 fineGrad = vec2(fnX - fn0, fnZ - fn0) * 0.38 * fineFade;

        float groom = clamp(vGroom, 0.0, 1.0);
        vec3 cordPerturb = vec3(rightXZ.x, 0.0, rightXZ.y) * (cordDeriv + tillerSeam);
        vec3 powderPerturb = vec3(powderGrad.x, 0.0, powderGrad.y) * (1.0 - groom * 0.85);
        vec3 finePerturb = vec3(fineGrad.x, 0.0, fineGrad.y);

        N = normalize(N + cordPerturb * groom + powderPerturb + finePerturb);

        // 2. LIVE SKI-EDGE CARVING TRAIL RING BUFFER (twin depressed dark grooves + lip normals)
        float trailDepression = 0.0;
        vec2 trailLipGrad = vec2(0.0);
        if (camDist < 68.0) {
          vec2 p = vWorldPos.xz;
          for (int i = 0; i < TRAIL_COUNT; i++) {
            vec4 b = uTrailB[i];
            if (b.z < 0.5) continue;
            vec4 a = uTrailA[i];
            // Fast bounding reject around midpoint
            vec2 mid = 0.5 * (a.xy + a.zw);
            vec2 dMid = p - mid;
            if (dot(dMid, dMid) > 2.2) continue;

            float w = b.y;
            // Distance to left ski rail and right ski rail
            vec2 dL = p - a.xy;
            vec2 dR = p - a.zw;
            float distL = length(dL);
            float distR = length(dR);

            float gL = 1.0 - smoothstep(w * 0.35, w * 1.15, distL);
            float gR = 1.0 - smoothstep(w * 0.35, w * 1.15, distR);
            float hit = max(gL, gR) * b.x;

            if (hit > trailDepression) {
              trailDepression = hit;
              // Compute raised snow bank normal push at groove edge
              vec2 gradDir = distL < distR ? dL / max(distL, 0.01) : dR / max(distR, 0.01);
              float edgeBand = smoothstep(w * 0.25, w * 0.75, min(distL, distR)) *
                               (1.0 - smoothstep(w * 0.75, w * 1.35, min(distL, distR)));
              trailLipGrad = gradDir * edgeBand * b.x * 0.75;
            }
          }
        }
        N = normalize(N + vec3(trailLipGrad.x, 0.0, trailLipGrad.y));

        // 3. WRAP LIGHTING + TWO-TONE SUBSURFACE SCATTERING (no muddy grey shadows!)
        vec3 L = normalize(uSunDir);
        float rawNdotL = dot(N, L);
        float wrapDiff = clamp((rawNdotL + 0.36) / 1.36, 0.0, 1.0);
        float directSun = smoothstep(-0.08, 0.78, rawNdotL);

        // Rich snow albedo slightly brighter on pristine powder, subtly cooler/compacted on corduroy
        vec3 snowAlbedo = mix(vec3(0.95, 0.97, 1.0), vec3(0.89, 0.93, 0.98), groom * 0.65);

        // Corduroy micro-occlusion inside grooves + ski carving groove deep blue-shadow depression
        float cordAO = 1.0 - groom * (0.5 - 0.5 * sin(cordPhase)) * 0.11 * cordFade;
        float powderMacro = 0.94 + 0.09 * n0 * (1.0 - groom);
        float trackAO = 1.0 - trailDepression * 0.44;
        float surfaceAO = cordAO * powderMacro * trackAO;

        // Sky hemisphere fill: deep azure-cobalt shadows, lifting slightly on upward-facing snow
        float skyUp = clamp(N.y * 0.5 + 0.5, 0.0, 1.0);
        vec3 ambientSky = uSkyShadowColor * (0.72 + 0.42 * skyUp) * surfaceAO;

        // Warm sunlit direct bounce
        vec3 sunBounce = uSunColor * wrapDiff * surfaceAO * 0.58;

        // Two-tone Subsurface Scattering: warm sunset/glacial glow bleeding through snow crests
        float sssBack = pow(clamp(dot(V, -L + N * 0.45), 0.0, 1.0), 2.6);
        float sssWrap = clamp(1.0 - abs(rawNdotL), 0.0, 1.0) * 0.48;
        vec3 sssContrib = uSssColor * (sssBack * 0.42 + sssWrap * 0.32) * (0.4 + 0.6 * directSun);

        // Broad icy specular sheen + Fresnel sky reflection at grazing angles
        vec3 H = normalize(L + V);
        float ndh = max(dot(N, H), 0.0);
        float broadSpec = pow(ndh, mix(24.0, 48.0, groom)) * mix(0.24, 0.42, groom);
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 4.2);

        // 4. STOCHASTIC MICRO-SPARKLE BRDF (HDR luminance > 1.5 -> picked up by selective bloom!)
        float nearSparkleMask = 1.0 - smoothstep(14.0, 58.0, camDist);
        float midSparkleMask = (1.0 - smoothstep(32.0, 115.0, camDist)) * 0.65;

        float sparkleSun =
          evalCrystalSparkle(vWorldPos.xz, N, H, 13.5) * nearSparkleMask +
          evalCrystalSparkle(vWorldPos.xz + vec2(4.2, -7.1), N, H, 6.2) * midSparkleMask;

        // Boost sparkles on sunlit faces & in freezing -34 frost
        float sparkleEnergy = (0.35 + 0.65 * directSun) * (1.0 + uDiamondDust * 0.55);
        vec3 sparkleColor = (uSunColor * 1.45 + vec3(0.9, 1.0, 1.2)) * sparkleSun * 5.2 * sparkleEnergy;

        // 5. NIGHT HEADLAMP SPOTLIGHT & HEADLAMP SNOW SPARKLES
        float lampMask = 0.0;
        vec3 toLamp = vec3(0.0, 1.0, 0.0);
        vec3 lampDiffuse = evalHeadlamp(
          vWorldPos, N, uHeadlampPos, uHeadlampDir, uHeadlampIntensity, lampMask, toLamp
        );
        vec3 lampSpec = vec3(0.0);
        if (lampMask > 0.002) {
          vec3 Hlamp = normalize(toLamp + V);
          float lampSheen = pow(max(dot(N, Hlamp), 0.0), 34.0) * 0.45;
          float lampSparkle =
            evalCrystalSparkle(vWorldPos.xz, N, Hlamp, 12.0) * nearSparkleMask +
            evalCrystalSparkle(vWorldPos.xz, N, Hlamp, 5.5) * midSparkleMask;
          lampSpec = vec3(0.95, 1.05, 1.25) * (lampSheen + lampSparkle * 6.5) * lampMask * 2.2;
        }

        // Combine linear HDR snow radiance
        vec3 color = snowAlbedo * (ambientSky + sunBounce + lampDiffuse * surfaceAO)
          + sssContrib
          + uSunColor * broadSpec * 0.45
          + uSkyShadowColor * fresnel * 0.45
          + sparkleColor
          + lampSpec;

        // Deepen carved ski track with rich cold blue shadow inside recessed trench
        color = mix(color, uSkyShadowColor * 0.68, trailDepression * 0.42);

        // 6. SHARED MIE HEIGHT & DISTANCE ATMOSPHERIC FOG
        color = applyAlpineFog(
          color,
          vWorldPos,
          cameraPosition,
          L,
          uFogColor,
          uSunMieColor,
          uFogDensity,
          uHeightFalloff,
          uMieStrength
        );

        gl_FragColor = vec4(color, 1.0);
      }
    `,
  });
}
