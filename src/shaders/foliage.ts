import * as THREE from 'three';
import { AtmosphereUniforms } from '../world/atmosphere';
import { ALPINE_COMMON_GLSL } from './atmosphereGlsl';

/**
 * Custom GLSL Instanced Northern Spruce shader (shared across Near & Far LOD pools):
 * - Vertex wind sway + bough-tip flutter
 * - Per-vertex inner-canopy occlusion (aOcclusion) + bark/foliage mask (aPartMask)
 * - Snow blanket accumulation mask on upper boughs (normal.y + noise breakup)
 * - Reacts to Sun, 12 analytical Night Piste Streetlamps, Helmet Headlamp, and shared Mie height fog
 */
export function createSpruceMaterial(atmo: AtmosphereUniforms): THREE.ShaderMaterial {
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
      uLampPos: atmo.uLampPos,
      uLampCount: atmo.uLampCount,
    },
    vertexShader: /* glsl */ `
      uniform float uTime;

      attribute float aPartMask; // 0 = bark trunk, 1 = conifer boughs
      attribute float aOcclusion; // 0.35 deep inner core .. 1.0 outer tips

      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying vec3 vInstColor;
      varying float vPartMask;
      varying float vOcclusion;
      varying float vLocalY;

      void main() {
        #ifdef USE_INSTANCING
          mat4 instMat = instanceMatrix;
        #else
          mat4 instMat = mat4(1.0);
        #endif
        #ifdef USE_INSTANCING_COLOR
          vec3 instCol = instanceColor;
        #else
          vec3 instCol = vec3(1.0);
        #endif

        vec3 pos = position;
        vec3 instOrigin = (modelMatrix * instMat * vec4(0.0, 0.0, 0.0, 1.0)).xyz;

        float heightNorm = clamp(pos.y / 11.2, 0.0, 1.0);
        float swayPhase = uTime * 1.55 + instOrigin.x * 0.17 + instOrigin.z * 0.13;
        float gust = sin(swayPhase) * 0.65 + sin(swayPhase * 2.1 + 1.2) * 0.35;
        float tipFlutter = sin(uTime * 3.8 + pos.x * 2.1 + pos.z * 2.3) * 0.035 * aPartMask * aOcclusion;
        float swayAmp = heightNorm * heightNorm * 0.34;
        pos.x += gust * swayAmp + tipFlutter;
        pos.z += cos(swayPhase * 0.85) * swayAmp * 0.52;

        vec4 worldPos = modelMatrix * instMat * vec4(pos, 1.0);
        vWorldPos = worldPos.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * mat3(instMat) * normal);
        vInstColor = instCol;
        vPartMask = aPartMask;
        vOcclusion = aOcclusion;
        vLocalY = pos.y;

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
      varying vec3 vInstColor;
      varying float vPartMask;
      varying float vOcclusion;
      varying float vLocalY;

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 L = normalize(uSunDir);
        vec3 V = normalize(cameraPosition - vWorldPos);

        // Bark vertical fissures vs dense boreal pine needles
        float barkGrain = valueNoise2(vec2(vWorldPos.x * 8.0 + vWorldPos.z * 8.0, vLocalY * 2.4));
        float nCoarse = valueNoise2(vWorldPos.xz * 1.65 + vec2(vLocalY * 1.2));
        float nFine = valueNoise2(vWorldPos.xz * 5.2 - vec2(vLocalY * 3.1));
        float detail = nCoarse * 0.65 + nFine * 0.35;

        vec3 barkCol = vec3(0.068, 0.044, 0.032) * (0.65 + 0.65 * barkGrain);
        vec3 needleCol = vec3(0.026, 0.066, 0.048) * vInstColor * (0.72 + 0.56 * detail);

        float snowThreshold = 0.24 + (detail - 0.5) * 0.30;
        float snowMask = smoothstep(snowThreshold, snowThreshold + 0.30, N.y) * vPartMask;
        snowMask *= smoothstep(0.32, 0.78, vOcclusion);
        snowMask = clamp(snowMask * (0.78 + 0.34 * clamp(vLocalY / 9.5, 0.0, 1.0)), 0.0, 1.0);

        vec3 baseAlbedo = mix(barkCol, needleCol, vPartMask);
        vec3 snowAlbedo = vec3(0.90, 0.94, 0.99);
        vec3 albedo = mix(baseAlbedo, snowAlbedo, snowMask);

        float heightAO = mix(0.45, 1.0, clamp(vLocalY / 8.0, 0.0, 1.0));
        float treeAO = mix(0.38, 1.0, vOcclusion) * heightAO;

        float wrapDiff = clamp((dot(N, L) + 0.22) / 1.22, 0.0, 1.0);
        vec3 ambient = uSkyShadowColor * (0.52 + 0.46 * clamp(N.y * 0.5 + 0.5, 0.0, 1.0)) * treeAO;
        vec3 sunLight = uSunColor * wrapDiff * 0.48 * treeAO;

        float rim = pow(1.0 - max(dot(N, V), 0.0), 3.0) * max(dot(V, -L) * 0.5 + 0.5, 0.0);
        vec3 rimGlow = uSssColor * rim * (0.12 + 0.32 * snowMask) * vOcclusion;

        // Analytical Night Piste streetlamps + helmet headlamp
        float streetMask = 0.0;
        vec3 toStreet = vec3(0.0, 1.0, 0.0);
        vec3 streetLight = evalStreetLamps(
          vWorldPos, N, uLampPos, uLampCount, streetMask, toStreet
        );

        float lampMask = 0.0;
        vec3 toLamp = vec3(0.0, 1.0, 0.0);
        vec3 lampLight = evalHeadlamp(
          vWorldPos, N, uHeadlampPos, uHeadlampDir, uHeadlampIntensity, lampMask, toLamp
        );

        vec3 color = albedo * (ambient + sunLight + (streetLight + lampLight) * treeAO) + rimGlow;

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

/**
 * Custom GLSL Instanced Alpine Rock shader with stratified granite veins, base snow-drift skirt,
 * snow caps on ledges, Night Piste streetlamps, and Mie height fog.
 */
export function createAlpineRockMaterial(atmo: AtmosphereUniforms): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uSunDir: atmo.uSunDir,
      uSunColor: atmo.uSunColor,
      uSkyShadowColor: atmo.uSkyShadowColor,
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
      varying vec3 vInstColor;
      varying float vLocalY;

      void main() {
        #ifdef USE_INSTANCING
          mat4 instMat = instanceMatrix;
        #else
          mat4 instMat = mat4(1.0);
        #endif
        #ifdef USE_INSTANCING_COLOR
          vec3 instCol = instanceColor;
        #else
          vec3 instCol = vec3(1.0);
        #endif
        vec4 worldPos = modelMatrix * instMat * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * mat3(instMat) * normal);
        vInstColor = instCol;
        vLocalY = position.y;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      ${ALPINE_COMMON_GLSL}

      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uSkyShadowColor;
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
      varying vec3 vInstColor;
      varying float vLocalY;

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 L = normalize(uSunDir);

        float strata = sin(vWorldPos.y * 5.2 + valueNoise2(vWorldPos.xz * 1.1) * 3.4) * 0.5 + 0.5;
        float rockNoise = fbm2(vWorldPos.xz * 1.55 + vec2(vWorldPos.y * 2.1));
        vec3 granite = vec3(0.088, 0.102, 0.125) * vInstColor * (0.58 + 0.52 * rockNoise + 0.22 * strata);

        float ledgeSnow = smoothstep(0.46, 0.70, N.y + (rockNoise - 0.5) * 0.28);
        float baseDrift = 1.0 - smoothstep(-0.08, 0.30 + rockNoise * 0.14, vLocalY);
        float snowMask = clamp(max(ledgeSnow, baseDrift * 0.85), 0.0, 1.0);
        vec3 albedo = mix(granite, vec3(0.91, 0.95, 0.99), snowMask);

        float baseAO = mix(0.68, 1.0, smoothstep(-0.1, 0.55, vLocalY));
        float wrapDiff = clamp((dot(N, L) + 0.18) / 1.18, 0.0, 1.0);
        vec3 ambient = uSkyShadowColor * (0.56 + 0.42 * clamp(N.y, 0.0, 1.0)) * baseAO;
        vec3 sunLight = uSunColor * wrapDiff * 0.50 * baseAO;

        float streetMask = 0.0;
        vec3 toStreet = vec3(0.0, 1.0, 0.0);
        vec3 streetLight = evalStreetLamps(vWorldPos, N, uLampPos, uLampCount, streetMask, toStreet);

        float lampMask = 0.0;
        vec3 toLamp = vec3(0.0, 1.0, 0.0);
        vec3 lampLight = evalHeadlamp(
          vWorldPos, N, uHeadlampPos, uHeadlampDir, uHeadlampIntensity, lampMask, toLamp
        );

        vec3 color = albedo * (ambient + sunLight + streetLight + lampLight);
        color = applyAlpineFog(
          color, vWorldPos, cameraPosition, L,
          uFogColor, uSunMieColor, uFogDensity, uHeightFalloff, uMieStrength
        );
        gl_FragColor = vec4(color, 1.0);
      }
    `,
  });
}

/**
 * Ground Contact Shadow (Ground AO) rendered under every spruce, rock, chalet, kicker, cannon, and pole.
 */
export function createContactAoMaterial(atmo: AtmosphereUniforms): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -4,
    polygonOffsetUnits: -4,
    uniforms: {
      uSkyShadowColor: atmo.uSkyShadowColor,
      uFogDensity: atmo.uFogDensity,
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying float vCamDist;
      void main() {
        vUv = uv;
        #ifdef USE_INSTANCING
          vec4 worldPos = modelMatrix * instanceMatrix * vec4(position, 1.0);
        #else
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
        #endif
        vCamDist = length(cameraPosition - worldPos.xyz);
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uSkyShadowColor;
      uniform float uFogDensity;
      varying vec2 vUv;
      varying float vCamDist;

      void main() {
        vec2 c = (vUv - 0.5) * 2.0;
        float r2 = dot(c, c);
        if (r2 > 1.0) discard;

        float core = exp(-r2 * 4.2) * 0.45;
        float skirt = pow(1.0 - r2, 1.75) * 0.52;
        float alpha = clamp(core + skirt, 0.0, 0.80);
        float fogFade = exp(-vCamDist * uFogDensity * 1.15);
        alpha *= fogFade;

        vec3 shadowCol = uSkyShadowColor * 0.16;
        gl_FragColor = vec4(shadowCol, alpha);
      }
    `,
  });
}

/**
 * Custom GLSL shader for wooden kickers, snow cannons, streetlamp masts,
 * and alpine timber chalets with HDR emissive elements (aEmissiveMask > 0 for glowing lamp bulbs
 * and cozy warm golden chalet windows picked up cleanly by Selective Bloom!).
 */
export function createAlpinePropMaterial(
  atmo: AtmosphereUniforms,
  options: {
    baseColor?: THREE.Color;
    snowTop?: number;
    emissive?: number;
    vertexColors?: boolean;
    useEmissiveAttr?: boolean;
  } = {}
): THREE.ShaderMaterial {
  const baseCol = options.baseColor ?? new THREE.Color(0xffffff);
  return new THREE.ShaderMaterial({
    vertexColors: options.vertexColors ?? false,
    defines: {
      ...(options.useEmissiveAttr ? { USE_EMISSIVE_ATTR: 1 } : {}),
    },
    uniforms: {
      uBaseColor: { value: baseCol },
      uSnowTop: { value: options.snowTop ?? 0.35 },
      uEmissive: { value: options.emissive ?? 0.0 },
      uSunDir: atmo.uSunDir,
      uSunColor: atmo.uSunColor,
      uSkyShadowColor: atmo.uSkyShadowColor,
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
      #ifdef USE_EMISSIVE_ATTR
        attribute float aEmissive;
      #endif
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying vec3 vColor;
      varying float vEmissive;

      void main() {
        #ifdef USE_EMISSIVE_ATTR
          vEmissive = aEmissive;
        #else
          vEmissive = 0.0;
        #endif
        #ifdef USE_COLOR
          vColor = color;
        #else
          vColor = vec3(1.0);
        #endif
        #ifdef USE_INSTANCING
          #ifdef USE_INSTANCING_COLOR
            vColor *= instanceColor;
          #endif
          vec4 worldPos = modelMatrix * instanceMatrix * vec4(position, 1.0);
          // Cofactor columns give the inverse-transpose direction, including ramp shear.
          mat3 m = mat3(modelMatrix * instanceMatrix);
          mat3 cofactors = mat3(cross(m[1], m[2]), cross(m[2], m[0]), cross(m[0], m[1]));
          vWorldNormal = normalize(cofactors * normal);
        #else
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
          vWorldNormal = normalize(mat3(modelMatrix) * normal);
        #endif
        vWorldPos = worldPos.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      ${ALPINE_COMMON_GLSL}

      uniform vec3 uBaseColor;
      uniform float uSnowTop;
      uniform float uEmissive;
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uSkyShadowColor;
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
      varying vec3 vColor;
      varying float vEmissive;

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 L = normalize(uSunDir);

        vec3 albedo = uBaseColor * vColor;
        // Subtle procedural timber / metal grain variation
        float grain = 0.90 + 0.18 * valueNoise2(vWorldPos.xz * 2.8 + vec2(vWorldPos.y * 4.5));
        albedo *= mix(grain, 1.0, clamp(vEmissive, 0.0, 1.0));

        if (uSnowTop > 0.01 && vEmissive < 0.1) {
          float sMask = smoothstep(0.66, 0.88, N.y) * uSnowTop;
          albedo = mix(albedo, vec3(0.91, 0.95, 0.99), sMask);
        }

        float wrapDiff = clamp((dot(N, L) + 0.22) / 1.22, 0.0, 1.0);
        vec3 ambient = uSkyShadowColor * 0.62;
        vec3 sunLight = uSunColor * wrapDiff * 0.52;

        float streetMask = 0.0;
        vec3 toStreet = vec3(0.0, 1.0, 0.0);
        vec3 streetLight = evalStreetLamps(vWorldPos, N, uLampPos, uLampCount, streetMask, toStreet);

        float lampMask = 0.0;
        vec3 toLamp = vec3(0.0, 1.0, 0.0);
        vec3 lampLight = evalHeadlamp(
          vWorldPos, N, uHeadlampPos, uHeadlampDir, uHeadlampIntensity, lampMask, toLamp
        );

        // Emissive HDR glow (glowing chalet warm windows & blazing Night Piste streetlamp bulbs!)
        float totalEmissive = uEmissive + vEmissive;
        vec3 color = albedo * (ambient + sunLight + streetLight + lampLight) + albedo * totalEmissive;

        color = applyAlpineFog(
          color, vWorldPos, cameraPosition, L,
          uFogColor, uSunMieColor, uFogDensity, uHeightFalloff, uMieStrength
        );
        gl_FragColor = vec4(color, 1.0);
      }
    `,
  });
}

/**
 * Instanced translucent additive volumetric light cones hanging under Night Piste floodlight masts
 * so every streetlamp visibly projects a warm golden beam through the freezing night alpine mist!
 */
export function createStreetLampConeMaterial(atmo: AtmosphereUniforms): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    uniforms: {
      uTime: atmo.uTime,
      uFogDensity: atmo.uFogDensity,
    },
    vertexShader: /* glsl */ `
      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      varying float vCamDist;

      void main() {
        vUv = uv; // uv.y = 1 at bulb apex, 0 at snow base
        vec4 worldPos = modelMatrix * instanceMatrix * vec4(position, 1.0);
        vec4 mvPos = viewMatrix * worldPos;
        vViewPos = -mvPos.xyz;
        vNormalView = normalize(mat3(viewMatrix) * mat3(modelMatrix) * mat3(instanceMatrix) * normal);
        vCamDist = length(vViewPos);
        gl_Position = projectionMatrix * mvPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform float uTime;
      uniform float uFogDensity;

      varying vec2 vUv;
      varying vec3 vNormalView;
      varying vec3 vViewPos;
      varying float vCamDist;

      void main() {
        // vUv.y = 1 near luminaire bulb -> 0 near snow surface
        float topFade = smoothstep(1.0, 0.86, vUv.y);
        float bottomFade = smoothstep(0.0, 0.55, vUv.y);
        float heightCurve = pow(vUv.y, 1.45);

        vec3 V = normalize(vViewPos);
        float edge = abs(dot(normalize(vNormalView), V));
        float softEdge = pow(edge, 1.55);

        // Fade smoothly right next to camera lens & into distant horizon fog
        float nearFade = smoothstep(3.5, 11.0, vCamDist);
        float farFade = exp(-vCamDist * uFogDensity * 0.95) * (1.0 - smoothstep(170.0, 260.0, vCamDist));

        float alpha = topFade * bottomFade * (0.28 + 0.72 * heightCurve) * softEdge * nearFade * farFade * 0.19;
        if (alpha <= 0.002) discard;

        // Warm sodium-amber top fading gently to cool frosted mist below
        vec3 beamCol = mix(vec3(0.76, 0.88, 1.05), vec3(1.45, 1.06, 0.62), vUv.y);
        gl_FragColor = vec4(beamCol * alpha * 1.4, alpha);
      }
    `,
  });
}

/**
 * Multi-layered Fractal Alpine Mountain Range Shader.
 */
export function createAlpinePeaksMaterial(atmo: AtmosphereUniforms): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    uniforms: {
      uSunDir: atmo.uSunDir,
      uSunColor: atmo.uSunColor,
      uSkyShadowColor: atmo.uSkyShadowColor,
      uSssColor: atmo.uSssColor,
      uFogColor: atmo.uFogColor,
      uSunMieColor: atmo.uSunMieColor,
      uFogDensity: atmo.uFogDensity,
      uMieStrength: atmo.uMieStrength,
    },
    vertexShader: /* glsl */ `
      attribute float aRangeLayer;

      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying float vElev;
      varying float vLayer;

      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        vElev = position.y;
        vLayer = aRangeLayer;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uSunDir;
      uniform vec3 uSunColor;
      uniform vec3 uSkyShadowColor;
      uniform vec3 uSssColor;
      uniform vec3 uFogColor;
      uniform vec3 uSunMieColor;
      uniform float uFogDensity;
      uniform float uMieStrength;

      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying float vElev;
      varying float vLayer;

      ${ALPINE_COMMON_GLSL}

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 L = normalize(uSunDir);
        vec3 rel = vWorldPos - cameraPosition;
        vec3 viewDir = normalize(rel);

        float ridgeNoise = fbm2(vWorldPos.xz * 0.011 + vec2(vElev * 0.015));
        float fineCrag = valueNoise2(vWorldPos.xz * 0.036);

        float elevBoost = smoothstep(45.0, 210.0, vElev) * 0.24;
        float snowLine = smoothstep(0.32, 0.62, N.y + (ridgeNoise - 0.45) * 0.42 + (fineCrag - 0.5) * 0.16 + elevBoost);

        vec3 graniteCol = vec3(0.065, 0.082, 0.118) * (0.72 + 0.55 * fineCrag);
        vec3 snowCol = vec3(0.90, 0.94, 0.99);
        vec3 albedo = mix(graniteCol, snowCol, clamp(snowLine, 0.0, 1.0));

        float ndl = max(dot(N, L), 0.0);
        float wrap = clamp((dot(N, L) + 0.16) / 1.16, 0.0, 1.0);

        float peakGlowMask = smoothstep(65.0, 215.0, vElev) * smoothstep(0.05, 0.55, ndl);
        vec3 alpenglow = uSssColor * peakGlowMask * 0.92;

        vec3 color = albedo * (uSkyShadowColor * 0.78 + uSunColor * wrap * 0.48) + alpenglow;

        float sunCos = dot(viewDir, L);
        float mieMix = clamp(
          (miePhase(sunCos, 0.56) * 0.85 + miePhase(sunCos, 0.82) * 0.28) * uMieStrength,
          0.0,
          1.0
        );
        vec3 aerialCol = mix(uFogColor, uSunMieColor, mieMix);

        float layerFog = mix(0.28, 0.56, vLayer);
        float baseHaze = 1.0 - smoothstep(-60.0, 135.0, vElev);
        float fogAmount = clamp(layerFog + uFogDensity * 48.0 + baseHaze * 0.58, 0.0, 0.985);
        color = mix(color, aerialCol, fogAmount);

        gl_FragColor = vec4(color, 1.0);
      }
    `,
  });
}
