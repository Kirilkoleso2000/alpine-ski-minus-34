import * as THREE from 'three';
import { TRAIL_BUFFER_SIZE } from '../physics/skiPhysics';
import { AtmosphereUniforms } from '../world/atmosphere';
import { ALPINE_COMMON_GLSL } from './atmosphereGlsl';

/**
 * Photorealistic HDR GLSL Snow Material:
 * - Calibrated HDR diffuse energy (0.58-0.92 linear) so snow NEVER clips to flat white;
 *   only pinpoint micro-crystal sparkles (>1.8 HDR) ignite selective optical bloom!
 * - Multi-scale sub-cell pinpoint stochastic Sparkle BRDF with view-parallax twinkling
 * - Sculptural two-tone Wrap Lighting + Subsurface Scattering (deep cobalt sky shadows + warm sunlit crests)
 * - Procedural corduroy snowcat ribs in groomed center smoothly transitioning into 3-octave FBM deep powder
 * - Live twin ski-edge carving tracks from ring buffer with recessed shadow trenches & snow lips
 * - Dual-zone night helmet headlamp illumination + headlamp diamond sparkles + shared Mie height fog
 */
export function createAlpineSnowMaterial(
  atmo: AtmosphereUniforms,
  trailA: THREE.Vector4[],
  trailB: THREE.Vector4[],
  trailBounds: THREE.Vector4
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
      uTrailBounds: { value: trailBounds },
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
      uniform vec4 uTrailBounds; // minX, maxX, minZ, maxZ

      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying float vGroom;
      varying vec2 vTrackTangent;

      ${ALPINE_COMMON_GLSL}

      /**
       * Sub-cell pinpoint stochastic ice-crystal sparkle BRDF.
       * Places one randomly jittered microscopic crystal inside each world cell with a circular
       * pinpoint footprint (never chunky square tiles!) and view-dependent specular micro-facet normal.
       */
      float evalCrystalSparkle(vec2 xz, vec3 baseN, vec3 H, vec3 V, float freq, float pinRadius) {
        vec2 uv = xz * freq;
        vec2 cell = floor(uv);
        vec2 f = fract(uv);

        vec3 rnd = hash32(cell + vec2(freq * 4.13, freq * 2.37));
        // Random crystal position inside cell [0.2 .. 0.8] so crystals never align in a grid
        vec2 crystalPos = 0.2 + rnd.xy * 0.6;
        float distInCell = length(f - crystalPos);
        float pinMask = smoothstep(pinRadius, pinRadius * 0.18, distInCell);
        if (pinMask <= 0.001) return 0.0;

        // Random micro-facet orientation with slight view-parallax shimmer as camera moves
        vec3 rnd2 = hash32(cell * 1.37 + vec2(19.4, 7.2) + floor(V.xz * 2.5) * 0.01);
        vec3 microOffset = (rnd2 - 0.5) * vec3(1.15, 0.35, 1.15);
        vec3 microN = normalize(baseN + microOffset);

        // Ultra-sharp ice mirror reflection lobe
        float ndh = max(dot(microN, H), 0.0);
        float glint = pow(ndh, 240.0);

        // Sparse luxury crystal gate so individual diamonds flash brightly against velvet snow
        float densityGate = smoothstep(0.42, 0.92, rnd.z);
        return glint * pinMask * densityGate;
      }

      void main() {
        vec3 relCam = cameraPosition - vWorldPos;
        float camDist = length(relCam);
        vec3 V = relCam / max(camDist, 0.0001);
        vec3 N = normalize(vWorldNormal);

        // Local curve-aligned orthonormal basis on the snow surface
        vec2 tanXZ = normalize(vTrackTangent);
        vec2 rightXZ = vec2(-tanXZ.y, tanXZ.x); // Perpendicular across the piste
        float acrossCoord = dot(vWorldPos.xz, rightXZ);
        float alongCoord = dot(vWorldPos.xz, tanXZ);

        // 1. PROCEDURAL MICRO-RELIEF NORMALS: Crisp corduroy snowcat ribs vs 3-octave FBM deep powder
        float groom = clamp(vGroom, 0.0, 1.0);
        float cordFade = 1.0 - smoothstep(24.0, 88.0, camDist);

        // Dual-harmonic snowcat tiller ribs (distinctive longitudinal corduroy texture)
        float cordPhase = acrossCoord * 17.5;
        float cordWave = sin(cordPhase);
        float cordDeriv = (cos(cordPhase) * 0.24 + cos(cordPhase * 2.0 + 0.5) * 0.075) * cordFade;
        // Subtle 4.2m snowcat pass seam + light skier traffic chatter along the groomed center
        float passSeam = cos(acrossCoord * 1.52) * 0.045 * cordFade;
        float wornTrack = sin(acrossCoord * 3.1 + sin(alongCoord * 0.14) * 1.8) * 0.032 * cordFade;

        // Multi-layered 3-octave analytic FBM for fluffy wind-sculpted powder pillows & sastrugi
        vec3 powFbm = fbm2Grad3(vWorldPos.xz * 0.28);
        vec2 powderGrad = powFbm.yz * 0.42;

        // Crisp fine granular snow micro-bump close to camera
        float fineFade = 1.0 - smoothstep(8.0, 38.0, camDist);
        vec2 fineGrad = vec2(0.0);
        if (fineFade > 0.01) {
          fineGrad = noise2Grad(vWorldPos.xz * 4.8).yz * 0.26 * fineFade;
        }

        vec3 cordPerturb = vec3(rightXZ.x, 0.0, rightXZ.y) * (cordDeriv + passSeam + wornTrack);
        vec3 powderPerturb = vec3(powderGrad.x, 0.0, powderGrad.y) * (1.0 - groom * 0.86);
        vec3 finePerturb = vec3(fineGrad.x, 0.0, fineGrad.y);

        N = normalize(N + cordPerturb * groom + powderPerturb + finePerturb);

        // 2. LIVE SKI-EDGE CARVING TRAIL RING BUFFER (twin dark trenches + raised snow lips)
        float trailDepression = 0.0;
        vec2 trailLipGrad = vec2(0.0);
        vec2 p = vWorldPos.xz;
        if (
          camDist < 48.0 &&
          p.x >= uTrailBounds.x && p.x <= uTrailBounds.y &&
          p.y >= uTrailBounds.z && p.y <= uTrailBounds.w
        ) {
          for (int i = 0; i < TRAIL_COUNT; i++) {
            vec4 b = uTrailB[i];
            if (b.z < 0.5) continue;
            vec4 a = uTrailA[i];
            vec2 mid = 0.5 * (a.xy + a.zw);
            vec2 dMid = p - mid;
            if (dot(dMid, dMid) > 2.4) continue;

            float w = b.y;
            vec2 dL = p - a.xy;
            vec2 dR = p - a.zw;
            float distL = length(dL);
            float distR = length(dR);

            float gL = 1.0 - smoothstep(w * 0.28, w * 1.12, distL);
            float gR = 1.0 - smoothstep(w * 0.28, w * 1.12, distR);
            float hit = max(gL, gR) * b.x;

            if (hit > trailDepression) {
              trailDepression = hit;
              vec2 gradDir = distL < distR ? dL / max(distL, 0.01) : dR / max(distR, 0.01);
              float minD = min(distL, distR);
              float edgeBand = smoothstep(w * 0.22, w * 0.72, minD) *
                               (1.0 - smoothstep(w * 0.72, w * 1.42, minD));
              trailLipGrad = gradDir * edgeBand * b.x * 1.15;
            }
          }
        }
        N = normalize(N + vec3(trailLipGrad.x, 0.0, trailLipGrad.y));

        // 3. CALIBRATED WRAP LIGHTING + TWO-TONE SUBSURFACE SCATTERING (never clips to flat white!)
        vec3 L = normalize(uSunDir);
        float rawNdotL = dot(N, L);
        // Sculptural wrap factor: preserves deep cobalt blue shadows on back-slopes & corduroy troughs
        float wrapDiff = clamp((rawNdotL + 0.20) / 1.20, 0.0, 1.0);
        float directSun = smoothstep(-0.04, 0.65, rawNdotL);

        // Subtle macro terrain tonal modulation so large snow bowls never read as uniform plastic
        float macroDrift = 0.91 + 0.14 * powFbm.x;
        vec3 snowAlbedo = mix(vec3(0.92, 0.95, 1.0), vec3(0.84, 0.89, 0.96), groom * 0.65);

        // Corduroy micro-trough ambient occlusion + deep blue carved ski trench occlusion
        float cordTrough = 0.5 - 0.5 * cordWave;
        float cordAO = 1.0 - groom * cordTrough * 0.22 * cordFade;
        float trackAO = 1.0 - trailDepression * 0.58;
        float surfaceAO = cordAO * mix(macroDrift, 1.0, groom * 0.55) * trackAO;

        // Cold cobalt-sapphire sky ambient in shadows (modulated by normal & occlusion)
        float skyUp = clamp(N.y * 0.5 + 0.5, 0.0, 1.0);
        vec3 ambientSky = uSkyShadowColor * (0.68 + 0.42 * skyUp) * surfaceAO;

        // Calibrated sunlit diffuse bounce (keeps normal sunlit snow at ~0.60-0.88 linear)
        vec3 sunBounce = uSunColor * wrapDiff * surfaceAO * 0.46;

        // Two-tone Subsurface Scattering: warm rose-gold/peach glow along grazing backlit crests
        float sssBack = pow(clamp(dot(V, -L + N * 0.42), 0.0, 1.0), 3.0);
        float sssTerminator = exp(-pow((rawNdotL - 0.06) * 3.4, 2.0));
        vec3 sssContrib = uSssColor * (sssBack * 0.34 + sssTerminator * 0.24) * (0.35 + 0.65 * directSun);

        // Icy velvet specular sheen + Fresnel sky grazing reflection
        vec3 H = normalize(L + V);
        float ndh = max(dot(N, H), 0.0);
        float broadSpec = pow(ndh, mix(28.0, 56.0, groom)) * mix(0.14, 0.26, groom);
        float fresnel = pow(1.0 - max(dot(N, V), 0.0), 4.5);

        // 4. PINPOINT STOCHASTIC MICRO-SPARKLE BRDF (HDR luminance > 1.8 -> catches selective bloom!)
        float nearMask = 1.0 - smoothstep(10.0, 34.0, camDist);
        float midMask = smoothstep(6.0, 16.0, camDist) * (1.0 - smoothstep(26.0, 68.0, camDist));
        float farMask = smoothstep(20.0, 40.0, camDist) * (1.0 - smoothstep(60.0, 125.0, camDist));

        float sparkleSun =
          evalCrystalSparkle(vWorldPos.xz, N, H, V, 44.0, 0.26) * nearMask +
          evalCrystalSparkle(vWorldPos.xz + vec2(3.7, -5.9), N, H, V, 20.0, 0.28) * midMask * 0.95 +
          evalCrystalSparkle(vWorldPos.xz + vec2(-9.1, 4.3), N, H, V, 9.5, 0.30) * farMask * 0.72;

        float sparkleEnergy = (0.32 + 0.68 * directSun) * (1.0 + uDiamondDust * 0.85);
        // Individual aligned crystals burst to HDR 2.0-5.0 while surrounding snow remains < 0.95!
        vec3 sparkleColor = (uSunColor * 1.8 + vec3(1.1, 1.2, 1.4)) * sparkleSun * 9.5 * sparkleEnergy;

        // 5. DUAL-ZONE NIGHT HELMET HEADLAMP & PINPOINT HEADLAMP SPARKLES
        float lampMask = 0.0;
        vec3 toLamp = vec3(0.0, 1.0, 0.0);
        vec3 lampDiffuse = evalHeadlamp(
          vWorldPos, N, uHeadlampPos, uHeadlampDir, uHeadlampIntensity, lampMask, toLamp
        );
        vec3 lampSpec = vec3(0.0);
        if (lampMask > 0.002) {
          vec3 Hlamp = normalize(toLamp + V);
          float lampSheen = pow(max(dot(N, Hlamp), 0.0), 42.0) * 0.24;
          float lampSparkle =
            evalCrystalSparkle(vWorldPos.xz, N, Hlamp, V, 40.0, 0.25) * nearMask +
            evalCrystalSparkle(vWorldPos.xz + vec2(2.1, 6.4), N, Hlamp, V, 18.0, 0.28) * midMask;
          lampSpec = vec3(0.95, 1.08, 1.32) * (lampSheen + lampSparkle * 11.5) * lampMask * 1.9;
        }

        // Combine calibrated linear HDR snow radiance
        vec3 color = snowAlbedo * (ambientSky + sunBounce + lampDiffuse * surfaceAO)
          + sssContrib
          + uSunColor * broadSpec * 0.35
          + uSkyShadowColor * fresnel * 0.32
          + sparkleColor
          + lampSpec;

        // Deep cold cobalt recessed shadow inside player ski tracks & corduroy grooves
        color = mix(color, uSkyShadowColor * 0.52, trailDepression * 0.52);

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
