// Shared GLSL chunks. Every generator fragment shader is prefixed with FRAG_HEADER,
// so it has simplex noise, fbm, palette sampling, the finishing pass and the
// Nexis heptagram available.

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

// Smooth wrap-around sample of the active palette. t is free-running.
vec3 getColor(float t) {
  float n = float(u_colorCount);
  float x = fract(t) * n;
  int i = int(x) % u_colorCount;
  int j = (i + 1) % u_colorCount;
  float f = smoothstep(0.0, 1.0, fract(x));
  return mix(u_colors[i], u_colors[j], f);
}

mat2 rot2(float a) { float c = cos(a), s = sin(a); return mat2(c, -s, s, c); }

// ---- finishing ----------------------------------------------------------

// Film grain, a few percent, so dark gradients do not band.
float grain() { return hash21(gl_FragCoord.xy + fract(u_time * 7.13) * 91.7) - 0.5; }

vec3 finish(vec3 col, vec2 uv) {
  col *= 1.0 - 0.55 * smoothstep(0.35, 1.05, length(uv * vec2(0.85, 1.0)));
  col += grain() * 0.035;
  return max(col, 0.0);
}

// Soft tone map for additive glow, so bright overlaps roll off instead of clipping.
vec3 tonemap(vec3 c) { return 1.0 - exp(-c * 1.15); }

// ---- the Nexis heptagram ------------------------------------------------
// The mark is a {7/2} star drawn as one woven band. Radius 1, one point down.

const float TAU = 6.28318530718;

vec2 heptaVert(int k) {
  float a = TAU * float(k % 7) / 7.0;
  return vec2(sin(a), -cos(a));
}

// Distance to band i in the plane (half-width w), mitred where it meets its
// neighbours. s is the position along the band, 0 to 1.
float heptaEdge(vec2 p, int i, float w, out float s) {
  vec2 a = heptaVert(2 * i), b = heptaVert(2 * i + 2);
  vec2 d = b - a;
  float L = length(d);
  d /= L;
  vec2 n = heptaVert(2 * i + 1);          // outward normal of this band
  vec2 q = p - a;
  float along = dot(q, d);
  s = clamp(along / L, 0.0, 1.0);
  float box = max(abs(along - 0.5 * L) - (0.5 * L + 2.5 * w), abs(dot(p, n) - cos(TAU / 7.0)) - w);
  float c = cos(TAU / 7.0) + w;
  float miter = max(dot(p, heptaVert(2 * i + 3)) - c, dot(p, heptaVert(2 * i + 13)) - c);
  return max(box, miter);
}

float sdHepta(vec2 p, float w) {
  float d = 1e9, s;
  for (int i = 0; i < 7; i++) d = min(d, heptaEdge(p, i, w, s));
  return d;
}

// The woven mark as a solid: bands of half-width w and half-thickness h that
// rise and dip (amp) so each one passes over, then under, the bands it crosses.
float sdHepta3(vec3 p, float w, float h, float amp) {
  const float r = 0.035;
  float d = 1e9, s;
  for (int i = 0; i < 7; i++) {
    float e = heptaEdge(p.xy, i, w - r, s);
    float z = p.z - amp * sin(TAU * s);
    vec2 q = vec2(e, abs(z) - (h - r));
    d = min(d, min(max(q.x, q.y), 0.0) + length(max(q, 0.0)) - r);
  }
  return d;
}
`;
