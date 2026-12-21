/**
 * Shared GLSL chunks for physically grounded Mie height/distance atmospheric scattering,
 * dual-zone night helmet SpotLight illumination, analytic-gradient FBM noise, and deterministic hashes.
 * All world shaders output linear HDR color (tone-mapped once in post-processing).
 */
export const ALPINE_COMMON_GLSL = /* glsl */ `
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

/**
 * Analytic value noise + exact spatial derivatives vec3(val, d/dx, d/dz) in a single lookup.
 */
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

/**
 * 3-octave FBM with analytic derivatives vec3(val, d/dx, d/dz) for deep wind-sculpted powder.
 */
vec3 fbm2Grad3(vec2 p) {
  vec3 n1 = noise2Grad(p);
  mat2 r = mat2(0.8, 0.6, -0.6, 0.8);
  vec2 p2 = r * p * 2.04 + vec2(13.7, 29.1);
  vec3 n2 = noise2Grad(p2);
  vec2 g2 = transpose(r) * n2.yz * 2.04;

  vec2 p3 = r * p2 * 2.06 + vec2(31.3, 17.9);
  vec3 n3 = noise2Grad(p3);
  vec2 g3 = transpose(r) * (transpose(r) * n3.yz) * (2.04 * 2.06);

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

/**
 * Henyey-Greenstein Mie forward scattering phase function (normalized artistic lobe).
 */
float miePhase(float cosTheta, float g) {
  float g2 = g * g;
  float denom = max(1.0 + g2 - 2.0 * g * cosTheta, 0.05);
  return (1.0 - g2) / (4.0 * 3.14159265 * pow(denom, 1.5));
}

/**
 * Shared height + distance atmospheric fog with Henyey-Greenstein Mie in-scattering
 * around the sun disc so distant terrain, spruce slopes, and Alps dissolve smoothly.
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

  // Valley mist is denser below camera elevation and clears smoothly on upper alpine ridges
  float relHeight = worldPos.y - (camPos.y - 4.0);
  float heightMod = exp(-clamp(relHeight, -28.0, 140.0) * heightFalloff);
  // Subtle near-field clarity so foreground 15m stays razor-crisp even in -34° frost
  float nearClear = smoothstep(4.0, 26.0, dist);
  float opticalDepth = dist * fogDensity * mix(0.55, 1.0, nearClear) * clamp(heightMod, 0.28, 1.65);

  float fogAmount = 1.0 - exp(-opticalDepth * 0.82 - opticalDepth * opticalDepth * 0.28);
  fogAmount = clamp(fogAmount, 0.0, 0.992);

  // Physical Mie forward-scatter aureole around sun
  float sunCos = dot(viewDir, sunDir);
  float mieBroad = clamp(miePhase(sunCos, 0.58) * 1.35, 0.0, 1.0);
  float mieCore = clamp(miePhase(sunCos, 0.84) * 0.32, 0.0, 1.2);
  float mieMix = clamp((mieBroad * 0.65 + mieCore * 0.85) * mieStrength, 0.0, 1.0);
  vec3 scatterColor = mix(fogColor, sunMieColor, mieMix);

  return mix(color, scatterColor, fogAmount);
}

/**
 * Evaluates dual-zone helmet-mounted LED SpotLight illumination for Night preset:
 * intense narrow high-beam hotspot + smooth wide spill cone reaching 145m downhill.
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
  // Wide peripheral spill (~32 deg half-angle) + bright focused center hotspot (~13 deg half-angle)
  float spill = smoothstep(0.82, 0.94, cosAngle);
  float hotspot = smoothstep(0.945, 0.992, cosAngle);
  float cone = spill * 0.42 + hotspot * 1.15;
  if (cone <= 0.001) return vec3(0.0);

  // Physically inspired falloff tuned for 100+ km/h downhill visibility without near-field blowout
  float atten = 1.0 / (1.0 + 0.018 * dist + 0.00048 * dist * dist);
  float rangeFade = 1.0 - smoothstep(100.0, 155.0, dist);
  float mask = cone * atten * rangeFade * lampIntensity;
  beamMask = mask;

  // Tighter normal response so snow ridges, corduroy ribs, and tree trunks sculpt dramatically in the beam
  float diff = clamp((dot(N, toLampDir) + 0.16) / 1.16, 0.0, 1.0);
  vec3 lampColor = vec3(0.84, 0.94, 1.14) * 2.55;
  return lampColor * diff * mask;
}
`;
