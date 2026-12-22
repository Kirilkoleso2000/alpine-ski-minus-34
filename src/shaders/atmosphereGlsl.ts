import { MAX_ACTIVE_LAMPS } from '../core/types';

/**
 * Shared GLSL chunks for:
 * - Henyey-Greenstein Mie height/distance atmospheric fog
 * - Dual-zone Night helmet SpotLight
 * - Analytical 12-lamp Night Piste floodlight pools (diffuse + specular + half-vector for snow sparkles!)
 * - Analytic 3-octave FBM noise and fast hashes
 * All world shaders output linear HDR color (tone-mapped once in post-processing).
 */
export const ALPINE_COMMON_GLSL = /* glsl */ `
#ifndef MAX_LAMPS
#define MAX_LAMPS ${MAX_ACTIVE_LAMPS}
#endif

float hash12(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

vec3 hash32(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yxz + 33.33);
  return fract((p3.xxy + p3.yzz) * p3.zyx);
}

float valueNoise2(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  float a = hash12(i);
  float b = hash12(i + vec2(1.0, 0.0));
  float c = hash12(i + vec2(0.0, 1.0));
  float d = hash12(i + vec2(1.0, 1.0));
  return mix(mix(a, b, u.x), mix(c, d, u.x), u.y);
}

vec3 noise2Grad(vec2 p) {
  vec2 i = floor(p);
  vec2 f = fract(p);
  vec2 u = f * f * (3.0 - 2.0 * f);
  vec2 du = 6.0 * f * (1.0 - f);
  float a = hash12(i);
  float b = hash12(i + vec2(1.0, 0.0));
  float c = hash12(i + vec2(0.0, 1.0));
  float d = hash12(i + vec2(1.0, 1.0));
  float k0 = a;
  float k1 = b - a;
  float k2 = c - a;
  float k3 = a - b - c + d;
  return vec3(
    k0 + k1 * u.x + k2 * u.y + k3 * u.x * u.y,
    du.x * (k1 + k3 * u.y),
    du.y * (k2 + k3 * u.x)
  );
}

vec3 fbm2Grad3(vec2 p) {
  vec3 n1 = noise2Grad(p);
  mat2 r = mat2(0.8, 0.6, -0.6, 0.8);
  mat2 rt = mat2(0.8, -0.6, 0.6, 0.8);
  vec2 p2 = r * p * 2.04 + vec2(13.7, 29.1);
  vec3 n2 = noise2Grad(p2);
  vec2 g2 = rt * n2.yz * 2.04;

  vec2 p3 = r * p2 * 2.06 + vec2(31.3, 17.9);
  vec3 n3 = noise2Grad(p3);
  vec2 g3 = rt * (rt * n3.yz) * (2.04 * 2.06);

  return vec3(
    n1.x * 0.56 + n2.x * 0.29 + n3.x * 0.15,
    n1.yz * 0.56 + g2 * 0.29 + g3 * 0.15
  );
}

float fbm2(vec2 p) {
  float v = 0.0;
  float amp = 0.5;
  mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 3; i++) {
    v += amp * valueNoise2(p);
    p = rot * p * 2.03 + vec2(17.1, 31.7);
    amp *= 0.5;
  }
  return v;
}

float miePhase(float cosTheta, float g) {
  float g2 = g * g;
  float denom = max(1.0 + g2 - 2.0 * g * cosTheta, 0.05);
  return (1.0 - g2) / (4.0 * 3.14159265 * pow(denom, 1.5));
}

/**
 * Shared height + distance atmospheric fog with Henyey-Greenstein Mie in-scattering.
 */
vec3 applyAlpineFog(
  vec3 color,
  vec3 worldPos,
  vec3 camPos,
  vec3 sunDir,
  vec3 fogColor,
  vec3 sunMieColor,
  float fogDensity,
  float heightFalloff,
  float mieStrength
) {
  vec3 rel = worldPos - camPos;
  float dist = length(rel);
  vec3 viewDir = rel / max(dist, 0.0001);

  float relHeight = worldPos.y - (camPos.y - 4.0);
  float heightMod = exp(-clamp(relHeight, -28.0, 140.0) * heightFalloff);
  float nearClear = smoothstep(4.0, 26.0, dist);
  float opticalDepth = dist * fogDensity * mix(0.55, 1.0, nearClear) * clamp(heightMod, 0.28, 1.65);

  float fogAmount = 1.0 - exp(-opticalDepth * 0.82 - opticalDepth * opticalDepth * 0.28);
  fogAmount = clamp(fogAmount, 0.0, 0.992);

  float sunCos = dot(viewDir, sunDir);
  float mieBroad = clamp(miePhase(sunCos, 0.58) * 1.35, 0.0, 1.0);
  float mieCore = clamp(miePhase(sunCos, 0.84) * 0.32, 0.0, 1.2);
  float mieMix = clamp((mieBroad * 0.65 + mieCore * 0.85) * mieStrength, 0.0, 1.0);
  vec3 scatterColor = mix(fogColor, sunMieColor, mieMix);

  return mix(color, scatterColor, fogAmount);
}

/**
 * Evaluates dual-zone helmet-mounted LED SpotLight illumination.
 */
vec3 evalHeadlamp(
  vec3 worldPos,
  vec3 N,
  vec3 lampPos,
  vec3 lampDir,
  float lampIntensity,
  out float beamMask,
  out vec3 toLampDir
) {
  beamMask = 0.0;
  toLampDir = vec3(0.0, 1.0, 0.0);
  if (lampIntensity <= 0.001) return vec3(0.0);

  vec3 toFrag = worldPos - lampPos;
  float dist = length(toFrag);
  if (dist > 155.0) return vec3(0.0);

  vec3 fragDir = toFrag / max(dist, 0.001);
  toLampDir = -fragDir;

  float cosAngle = dot(fragDir, lampDir);
  float spill = smoothstep(0.82, 0.94, cosAngle);
  float hotspot = smoothstep(0.945, 0.992, cosAngle);
  float cone = spill * 0.42 + hotspot * 1.15;
  if (cone <= 0.001) return vec3(0.0);

  float atten = 1.0 / (1.0 + 0.018 * dist + 0.00048 * dist * dist);
  float rangeFade = 1.0 - smoothstep(100.0, 155.0, dist);
  float mask = cone * atten * rangeFade * lampIntensity;
  beamMask = mask;

  float diff = clamp((dot(N, toLampDir) + 0.16) / 1.16, 0.0, 1.0);
  vec3 lampColor = vec3(0.84, 0.94, 1.14) * 2.55;
  return lampColor * diff * mask;
}

/**
 * Evaluates analytical warm floodlight pools from up to 12 nearby Night Piste streetlamp masts
 * at virtually zero GPU cost (replaces 50+ expensive real SpotLights for locked 60 FPS!).
 * Outputs strongest lamp direction + mask so snow ice-crystals sparkle under every floodlight!
 */
vec3 evalStreetLamps(
  vec3 worldPos,
  vec3 N,
  vec4 lamps[MAX_LAMPS],
  float lampCount,
  out float bestMask,
  out vec3 bestToLamp
) {
  bestMask = 0.0;
  bestToLamp = vec3(0.0, 1.0, 0.0);
  if (lampCount < 0.5) return vec3(0.0);

  vec3 accum = vec3(0.0);
  vec3 warmFlood = vec3(1.42, 1.02, 0.58) * 2.55;

  for (int i = 0; i < MAX_LAMPS; i++) {
    vec4 lp = lamps[i];
    if (lp.w <= 0.01) continue;

    vec3 diff = worldPos - lp.xyz;
    float d2 = dot(diff, diff);
    // Fast radial reject (~30m light reach per floodlight mast)
    if (d2 > 900.0) continue;

    float invD = inversesqrt(max(d2, 0.25));
    vec3 fragDir = diff * invD;
    vec3 toBulb = -fragDir;

    // Downward stadium-floodlight cone aimed gently toward the slope
    float downCos = -fragDir.y;
    float cone = smoothstep(0.12, 0.62, downCos);
    if (cone <= 0.002) continue;

    // Smooth inverse-square pool with soft outer edge cutoff
    float atten = 1.0 / (1.0 + 0.0065 * d2);
    float edgeFade = 1.0 - smoothstep(460.0, 900.0, d2);
    float m = cone * atten * edgeFade * lp.w;

    float ndl = clamp((dot(N, toBulb) + 0.24) / 1.24, 0.0, 1.0);
    accum += warmFlood * ndl * m;

    if (m > bestMask) {
      bestMask = m;
      bestToLamp = toBulb;
    }
  }

  return accum;
}
`;
