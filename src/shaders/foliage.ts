import * as THREE from 'three';
import { AtmosphereUniforms } from '../world/atmosphere';
import { ALPINE_COMMON_GLSL } from './atmosphereGlsl';

/**
 * Custom GLSL Instanced Northern Spruce shader:
 * - Vertex wind sway on upper boughs
 * - Snow blanket mask on upward-facing needles (worldNormal.y + procedural noise)
 * - Per-instance color variation via instanceColor
 * - Wrap lighting, rim translucency, night headlamp, and Mie height fog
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
    },
    vertexShader: /* glsl */ `
      uniform float uTime;

      attribute float aPartMask; // 0 = bark trunk, 1 = conifer boughs

      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying vec3 vInstColor;
      varying float vPartMask;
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
        // Extract approximate instance world anchor for coherent wind gusts
        vec3 instOrigin = (modelMatrix * instMat * vec4(0.0, 0.0, 0.0, 1.0)).xyz;

        // Soft alpine wind sway scaling with tree height (top tiers flex gracefully)
        float heightNorm = clamp(pos.y / 11.0, 0.0, 1.0);
        float swayPhase = uTime * 1.65 + instOrigin.x * 0.19 + instOrigin.z * 0.14;
        float gust = sin(swayPhase) * 0.65 + sin(swayPhase * 2.3 + 1.1) * 0.35;
        float swayAmp = heightNorm * heightNorm * 0.36;
        pos.x += gust * swayAmp;
        pos.z += cos(swayPhase * 0.85) * swayAmp * 0.55;

        vec4 worldPos = modelMatrix * instMat * vec4(pos, 1.0);
        vWorldPos = worldPos.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * mat3(instMat) * normal);
        vInstColor = instCol;
        vPartMask = aPartMask;
        vLocalY = pos.y;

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
      uniform float uHeightFalloff;
      uniform float uMieStrength;
      uniform vec3 uHeadlampPos;
      uniform vec3 uHeadlampDir;
      uniform float uHeadlampIntensity;

      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying vec3 vInstColor;
      varying float vPartMask;
      varying float vLocalY;

      ${ALPINE_COMMON_GLSL}

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 L = normalize(uSunDir);
        vec3 V = normalize(cameraPosition - vWorldPos);

        // Bark vs deep boreal spruce foliage
        float nDetail = valueNoise2(vWorldPos.xz * 2.2 + vec2(vLocalY * 1.4));
        vec3 barkCol = vec3(0.075, 0.052, 0.042) * (0.8 + 0.4 * nDetail);
        vec3 needleCol = vec3(0.038, 0.088, 0.064) * vInstColor * (0.78 + 0.44 * nDetail);

        // Snow accumulation blanket on upward-facing conifer boughs (normal.y mask + breakup noise)
        float snowThreshold = 0.26 + (nDetail - 0.5) * 0.24;
        float snowMask = smoothstep(snowThreshold, snowThreshold + 0.34, N.y) * vPartMask;
        // Slightly heavier snow load on upper exposed boughs
        snowMask = clamp(snowMask * (0.78 + 0.35 * clamp(vLocalY / 9.0, 0.0, 1.0)), 0.0, 1.0);

        vec3 baseAlbedo = mix(barkCol, needleCol, vPartMask);
        vec3 snowAlbedo = vec3(0.92, 0.96, 1.0);
        vec3 albedo = mix(baseAlbedo, snowAlbedo, snowMask);

        // Vertical self-occlusion: lower inner branches sit deeper in shadow
        float treeAO = mix(0.46, 1.0, clamp(vLocalY / 7.5, 0.0, 1.0));

        float wrapDiff = clamp((dot(N, L) + 0.32) / 1.32, 0.0, 1.0);
        vec3 ambient = uSkyShadowColor * (0.52 + 0.45 * clamp(N.y * 0.5 + 0.5, 0.0, 1.0)) * treeAO;
        vec3 sunLight = uSunColor * wrapDiff * 0.58 * treeAO;

        // Crisp backlit rim glow on frosted spruce tips
        float rim = pow(1.0 - max(dot(N, V), 0.0), 3.2) * max(dot(V, -L) * 0.5 + 0.5, 0.0);
        vec3 rimGlow = uSssColor * rim * (0.18 + 0.42 * snowMask);

        // Night headlamp illumination
        float lampMask = 0.0;
        vec3 toLamp = vec3(0.0, 1.0, 0.0);
        vec3 lampLight = evalHeadlamp(
          vWorldPos, N, uHeadlampPos, uHeadlampDir, uHeadlampIntensity, lampMask, toLamp
        );

        vec3 color = albedo * (ambient + sunLight + lampLight * treeAO) + rimGlow;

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
 * Custom GLSL Instanced Alpine Rock shader:
 * Faceted dark slate/granite with snow resting naturally on horizontal ledges (normal.y).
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
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying vec3 vInstColor;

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
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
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

      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying vec3 vInstColor;

      ${ALPINE_COMMON_GLSL}

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 L = normalize(uSunDir);

        float rockNoise = fbm2(vWorldPos.xz * 1.45 + vec2(vWorldPos.y * 1.9));
        vec3 granite = vec3(0.11, 0.125, 0.148) * vInstColor * (0.68 + 0.65 * rockNoise);

        // Snow cap sticking to horizontal rock ledges
        float snowMask = smoothstep(0.48, 0.72, N.y + (rockNoise - 0.5) * 0.28);
        vec3 albedo = mix(granite, vec3(0.94, 0.97, 1.0), snowMask);

        float wrapDiff = clamp((dot(N, L) + 0.25) / 1.25, 0.0, 1.0);
        vec3 ambient = uSkyShadowColor * (0.58 + 0.4 * clamp(N.y, 0.0, 1.0));
        vec3 sunLight = uSunColor * wrapDiff * 0.62;

        float lampMask = 0.0;
        vec3 toLamp = vec3(0.0, 1.0, 0.0);
        vec3 lampLight = evalHeadlamp(
          vWorldPos, N, uHeadlampPos, uHeadlampDir, uHeadlampIntensity, lampMask, toLamp
        );

        vec3 color = albedo * (ambient + sunLight + lampLight);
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
 * Soft Ground Contact Shadow / Ambient Occlusion decal rendered on snow underneath
 * every spruce tree, rock, kicker, and ski-lift pylon so objects feel truly grounded.
 */
export function createContactAoMaterial(atmo: AtmosphereUniforms): THREE.ShaderMaterial {
  return new THREE.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -2,
    polygonOffsetUnits: -2,
    uniforms: {
      uSkyShadowColor: atmo.uSkyShadowColor,
      uFogColor: atmo.uFogColor,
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
      uniform vec3 uFogColor;
      uniform float uFogDensity;
      varying vec2 vUv;
      varying float vCamDist;

      void main() {
        vec2 c = (vUv - 0.5) * 2.0;
        float r2 = dot(c, c);
        if (r2 > 1.0) discard;
        // Soft natural contact shadow falloff
        float alpha = pow(1.0 - r2, 1.85) * 0.62;
        // Fade cleanly into distance fog so AO discs never float in thick -34° mist
        float fogFade = exp(-vCamDist * uFogDensity * 1.45);
        alpha *= fogFade;
        vec3 shadowCol = uSkyShadowColor * 0.24;
        gl_FragColor = vec4(shadowCol, alpha);
      }
    `,
  });
}

/**
 * Custom GLSL shader for wooden ski kickers, orange piste poles, steel lift pylons, and finish banner.
 * Shares exact Mie height fog + night headlamp illumination with the snow terrain.
 */
export function createAlpinePropMaterial(
  atmo: AtmosphereUniforms,
  options: {
    baseColor?: THREE.Color;
    snowTop?: number;
    emissive?: number;
    vertexColors?: boolean;
  } = {}
): THREE.ShaderMaterial {
  const baseCol = options.baseColor ?? new THREE.Color(0xffffff);
  return new THREE.ShaderMaterial({
    vertexColors: options.vertexColors ?? false,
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
    },
    vertexShader: /* glsl */ `
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying vec3 vColor;
      varying vec2 vUv;

      void main() {
        vUv = uv;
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
          vWorldNormal = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
        #else
          vec4 worldPos = modelMatrix * vec4(position, 1.0);
          vWorldNormal = normalize(mat3(modelMatrix) * normal);
        #endif
        vWorldPos = worldPos.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPos;
      }
    `,
    fragmentShader: /* glsl */ `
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

      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying vec3 vColor;
      varying vec2 vUv;

      ${ALPINE_COMMON_GLSL}

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 L = normalize(uSunDir);

        vec3 albedo = uBaseColor * vColor;
        if (uSnowTop > 0.01) {
          float sMask = smoothstep(0.68, 0.9, N.y) * uSnowTop;
          albedo = mix(albedo, vec3(0.93, 0.97, 1.0), sMask);
        }

        float wrapDiff = clamp((dot(N, L) + 0.28) / 1.28, 0.0, 1.0);
        vec3 ambient = uSkyShadowColor * 0.65;
        vec3 sunLight = uSunColor * wrapDiff * 0.62;

        float lampMask = 0.0;
        vec3 toLamp = vec3(0.0, 1.0, 0.0);
        vec3 lampLight = evalHeadlamp(
          vWorldPos, N, uHeadlampPos, uHeadlampDir, uHeadlampIntensity, lampMask, toLamp
        );

        vec3 color = albedo * (ambient + sunLight + lampLight) + albedo * uEmissive;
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
 * Distant Alpine Mountain Peaks silhouette ring shaded with jagged snow ridges,
 * dark exposed granite cliffs, sunset Alpenglow rim glow, and strong Mie aerial perspective.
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
      varying vec3 vWorldPos;
      varying vec3 vWorldNormal;
      varying float vElev;

      void main() {
        vec4 worldPos = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPos.xyz;
        vWorldNormal = normalize(mat3(modelMatrix) * normal);
        vElev = position.y;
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

      ${ALPINE_COMMON_GLSL}

      void main() {
        vec3 N = normalize(vWorldNormal);
        vec3 L = normalize(uSunDir);
        vec3 V = normalize(cameraPosition - vWorldPos);

        float ridgeNoise = fbm2(vWorldPos.xz * 0.0085);
        // Steep sheer cliff facets expose dark alpine granite; gentler ridges hold bright snow
        float snowLine = smoothstep(0.36, 0.66, N.y + (ridgeNoise - 0.45) * 0.35 + smoothstep(60.0, 260.0, vElev) * 0.16);
        vec3 rockCol = vec3(0.08, 0.10, 0.14);
        vec3 snowCol = vec3(0.94, 0.96, 1.0);
        vec3 albedo = mix(rockCol, snowCol, clamp(snowLine, 0.0, 1.0));

        float ndl = max(dot(N, L), 0.0);
        float wrap = clamp((dot(N, L) + 0.22) / 1.22, 0.0, 1.0);
        // Alpenglow bathes the highest sunlit mountain peaks in rich rose-gold HDR light
        float peakHeightMask = smoothstep(80.0, 310.0, vElev);
        vec3 alpenglowBoost = uSssColor * ndl * peakHeightMask * 0.75;

        vec3 color = albedo * (uSkyShadowColor * 0.72 + uSunColor * wrap * 0.58) + alpenglowBoost;

        // Aerial perspective dissolving base of mountain range into valley mist
        float sunCos = max(dot(-V, L), 0.0);
        vec3 aerialCol = mix(
          uFogColor,
          uSunMieColor,
          clamp((pow(sunCos, 4.0) * 0.6 + pow(sunCos, 18.0) * 0.85) * uMieStrength, 0.0, 1.0)
        );
        float baseHaze = 1.0 - smoothstep(-80.0, 220.0, vElev);
        float distFog = clamp(0.42 + uFogDensity * 52.0 + baseHaze * 0.55, 0.0, 0.985);
        color = mix(color, aerialCol, distFog);

        gl_FragColor = vec4(color, 1.0);
      }
    `,
  });
}
