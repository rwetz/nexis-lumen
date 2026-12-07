// Shared GLSL chunks. Every generator fragment shader is prefixed with FRAG_HEADER,
// so it has simplex noise, fbm, palette sampling and mouse-warp available.

export const VERTEX_SHADER = `#version 300 es
void main() {
  vec2 p = vec2(float((gl_VertexID << 1) & 2), float(gl_VertexID & 2));
  gl_Position = vec4(p * 2.0 - 1.0, 0.0, 1.0);
}
`;

export const FRAG_HEADER = `#version 300 es
precision highp float;

out vec4 outColor;

uniform vec2  u_resolution;
uniform float u_time;
uniform vec2  u_mouse;         // centered, aspect-corrected, same space as uv()
uniform float u_mouseStrength; // 0..1
uniform vec3  u_colors[8];
uniform int   u_colorCount;
uniform float u_seed;

// ---- hash / noise -------------------------------------------------------

float hash11(float p) {
  p = fract(p * 0.1031);
  p *= p + 33.33;
  p *= p + p;
  return fract(p);
}

float hash21(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * 0.1031);
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.x + p3.y) * p3.z);
}

vec2 hash22(vec2 p) {
  vec3 p3 = fract(vec3(p.xyx) * vec3(0.1031, 0.1030, 0.0973));
  p3 += dot(p3, p3.yzx + 33.33);
  return fract((p3.xx + p3.yz) * p3.zy);
}

// 2D simplex noise (Ian McEwan / Ashima Arts, public domain style)
vec3 permute(vec3 x) { return mod(((x * 34.0) + 1.0) * x, 289.0); }

float snoise(vec2 v) {
  const vec4 C = vec4(0.211324865405187, 0.366025403784439,
                     -0.577350269189626, 0.024390243902439);
  vec2 i  = floor(v + dot(v, C.yy));
  vec2 x0 = v - i + dot(i, C.xx);
  vec2 i1 = (x0.x > x0.y) ? vec2(1.0, 0.0) : vec2(0.0, 1.0);
  vec4 x12 = x0.xyxy + C.xxzz;
  x12.xy -= i1;
  i = mod(i, 289.0);
  vec3 p = permute(permute(i.y + vec3(0.0, i1.y, 1.0)) + i.x + vec3(0.0, i1.x, 1.0));
  vec3 m = max(0.5 - vec3(dot(x0, x0), dot(x12.xy, x12.xy), dot(x12.zw, x12.zw)), 0.0);
  m = m * m;
  m = m * m;
  vec3 x = 2.0 * fract(p * C.www) - 1.0;
  vec3 h = abs(x) - 0.5;
  vec3 ox = floor(x + 0.5);
  vec3 a0 = x - ox;
  m *= 1.79284291400159 - 0.85373472095314 * (a0 * a0 + h * h);
  vec3 g;
  g.x  = a0.x * x0.x + h.x * x0.y;
  g.yz = a0.yz * x12.xz + h.yz * x12.yw;
  return 130.0 * dot(m, g);
}

float fbm(vec2 p) {
  float v = 0.0;
  float a = 0.5;
  mat2 rot = mat2(0.8, 0.6, -0.6, 0.8);
  for (int i = 0; i < 5; i++) {
    v += a * snoise(p);
    p = rot * p * 2.0 + 11.7;
    a *= 0.5;
  }
  return v;
}

// ---- helpers ------------------------------------------------------------

vec2 seedOffset() {
  return vec2(hash11(u_seed * 0.7131), hash11(u_seed * 1.3719)) * 512.0;
}

// Centered, aspect-corrected coordinates. Short edge spans [-0.5, 0.5].
vec2 uvCoord() {
  return (gl_FragCoord.xy - 0.5 * u_resolution) / min(u_resolution.x, u_resolution.y);
}

// Subtle warp: space near the cursor is pulled toward it with gaussian falloff.
vec2 mouseWarp(vec2 uv) {
  vec2 d = uv - u_mouse;
  float dist2 = dot(d, d);
  float fall = exp(-dist2 * 10.0);
  return uv - d * fall * u_mouseStrength * 0.35;
}

// Smooth wrap-around sample of the active palette. t is free-running.
vec3 getColor(float t) {
  float n = float(u_colorCount);
  float x = fract(t) * n;
  int i = int(x) % u_colorCount;
  int j = (i + 1) % u_colorCount;
  float f = smoothstep(0.0, 1.0, fract(x));
  return mix(u_colors[i], u_colors[j], f);
}
`;
