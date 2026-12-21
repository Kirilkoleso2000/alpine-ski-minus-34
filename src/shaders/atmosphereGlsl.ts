/**
 * Shared GLSL chunks for Mie height/distance atmospheric scattering,
 * night helmet SpotLight illumination, and fast deterministic hashes.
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
 * Computes custom height + distance atmospheric fog with Mie forward in-scattering
 * around the sun disc for seamless mountain/horizon dissolution.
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

  // Height modulation relative to camera elevation (thicker mist in valley basin, clearer higher ridges)
  float relHeight = worldPos.y - (camPos.y - 6.0);
  float heightMod = exp(-max(relHeight, -12.0) * heightFalloff);
  float opticalDepth = dist * fogDensity * clamp(heightMod, 0.35, 1.75);
  float fogAmount = 1.0 - exp(-opticalDepth * opticalDepth * 0.45 - opticalDepth * 0.68);
  fogAmount = clamp(fogAmount, 0.0, 1.0);

  // Henyey-Greenstein / Mie forward in-scattering around the sun
  float sunCos = max(dot(viewDir, sunDir), 0.0);
  float mieWide = pow(sunCos, 4.5) * 0.55;
  float mieTight = pow(sunCos, 22.0) * 0.95;
  vec3 scatterColor = mix(fogColor, sunMieColor, clamp((mieWide + mieTight) * mieStrength, 0.0, 1.0));

  return mix(color, scatterColor, fogAmount);
}

/**
 * Evaluates helmet-mounted night SpotLight illumination for custom GLSL shaders.
 * Returns linear HDR diffuse radiance and outputs beamMask (0..1) for specular/sparkle return.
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
  if (dist > 145.0) return vec3(0.0);

  vec3 fragDir = toFrag / max(dist, 0.001);
  toLampDir = -fragDir;

  // Smooth spotlight cone (inner ~16 deg, outer ~34 deg)
  float cosAngle = dot(fragDir, lampDir);
  float cone = smoothstep(0.81, 0.955, cosAngle);
  if (cone <= 0.001) return vec3(0.0);

  // Smooth distance attenuation tuned for long downhill visibility at 100+ km/h
  float atten = 1.0 / (1.0 + 0.022 * dist + 0.00055 * dist * dist);
  float rangeFade = 1.0 - smoothstep(95.0, 145.0, dist);
  float mask = cone * atten * rangeFade * lampIntensity;
  beamMask = mask;

  float wrapDiff = clamp((dot(N, toLampDir) + 0.35) / 1.35, 0.0, 1.0);
  vec3 lampColor = vec3(0.86, 0.95, 1.12) * 3.8;
  return lampColor * wrapDiff * mask;
}
`;
