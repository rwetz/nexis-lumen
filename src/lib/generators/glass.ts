import type { GeneratorDef, ParamDef } from "./index";

// Glass heptagrams: the Nexis mark (the woven {7/2} band from sdHepta3 in the
// shared header) raymarched as a solid and shaded as glass. Refraction bends
// a soft two-glow backdrop through the band, Fresnel mixes in a studio
// reflection, and a second march through the solid gives its thickness, so
// thick crossings read darker and denser, like the renders in the Nexis
// Glass asset pack.

// Shared by every glass scene. Each fragment defines map(vec3) first.
const GLASS = `
uniform float u_refract;
uniform float u_frost;
uniform float u_tint;

vec3 backdrop(vec2 uv, float t) {
  vec2 c1 = vec2(-0.42, 0.3) + 0.07 * vec2(sin(t * 0.21), cos(t * 0.17));
  vec2 c2 = vec2(0.45, -0.32) + 0.07 * vec2(cos(t * 0.19), sin(t * 0.23));
  vec3 col = getColor(0.75) * 0.025 + 0.008;
  col += pow(getColor(0.0), vec3(1.6)) * exp(-dot(uv - c1, uv - c1) * 6.0) * 0.55;
  col += pow(getColor(0.5), vec3(1.6)) * exp(-dot(uv - c2, uv - c2) * 7.0) * 0.45;
  return col;
}

vec3 studio(vec3 d) {
  vec3 key = normalize(vec3(-0.3, 0.45, 0.85));
  vec3 c = mix(vec3(0.01), getColor(0.75) * 0.08, d.y * 0.5 + 0.5);
  c += vec3(0.9) * pow(max(dot(d, key), 0.0), 6.0) * 0.6;                       // broad key, shades the faces
  c += vec3(1.0) * smoothstep(0.93, 0.995, dot(d, normalize(vec3(-0.55, 0.65, 0.55)))) * 1.6;                    // softbox
  c += vec3(1.0) * smoothstep(0.96, 0.995, dot(d, normalize(vec3(0.7, 0.35, 0.6)))) * 0.9;
  c += getColor(0.5) * smoothstep(0.8, 0.98, dot(d, normalize(vec3(0.6, -0.5, 0.5)))) * 0.5;
  return c;
}

float march(vec3 ro, vec3 rd) {
  float d = 0.0;
  for (int i = 0; i < 96; i++) {
    float h = map(ro + rd * d);
    if (h < 0.0008) return d;
    d += h * 0.7;
    if (d > 8.0) break;
  }
  return -1.0;
}

// How far a ray travels inside the solid before it leaves.
float thickness(vec3 ro, vec3 rd) {
  float d = 0.01;
  for (int i = 0; i < 32; i++) {
    float h = -map(ro + rd * d);
    if (h < 0.001) break;
    d += max(h, 0.004);
  }
  return d;
}

vec3 normalAt(vec3 p) {
  const vec2 k = vec2(1.0, -1.0) * 0.0015;
  return normalize(k.xyy * map(p + k.xyy) + k.yyx * map(p + k.yyx) + k.yxy * map(p + k.yxy) + k.xxx * map(p + k.xxx));
}

vec3 glassScene(vec2 uv, float t) {
  vec3 ro = vec3(0.0, 0.0, 3.2);
  vec3 rd = normalize(vec3(uv, -1.6));
  vec3 bg = backdrop(uv, t);
  float d = march(ro, rd);
  if (d < 0.0) return bg;

  vec3 p = ro + rd * d;
  vec3 n = normalAt(p);
  float cosi = max(dot(-rd, n), 0.0);
  float fres = 0.1 + 0.9 * pow(1.0 - cosi, 4.0);
  vec3 tr = refract(rd, n, 1.0 / 1.5);
  float th = thickness(p - n * 0.004, tr);

  vec2 off = (tr.xy - rd.xy) * u_refract * (0.25 + th);
  vec3 refr = backdrop(uv + off, t);
  vec3 blur = (backdrop(uv + off + vec2(0.05, 0.0), t) + backdrop(uv + off - vec2(0.05, 0.0), t)
             + backdrop(uv + off + vec2(0.0, 0.05), t) + backdrop(uv + off - vec2(0.0, 0.05), t)) * 0.25;
  refr = mix(refr, blur + 0.05, u_frost);

  vec3 tint = mix(vec3(1.0), getColor(0.3) * 1.3, u_tint);
  vec3 absorb = exp(-th * (1.0 - tint) * 2.2);
  vec3 body = refr * absorb * 1.5 + tint * 0.012 * (1.0 + u_frost * 4.0);

  vec3 refl = studio(reflect(rd, n));
  float rim = pow(1.0 - cosi, 2.0);
  vec3 col = mix(body, refl, fres) + refl * rim * 0.25;
  col += pow(max(dot(reflect(rd, n), normalize(vec3(-0.55, 0.65, 0.55))), 0.0), 60.0) * 1.2;
  return col;
}

mat3 rotX(float a) { float c = cos(a), s = sin(a); return mat3(1, 0, 0, 0, c, s, 0, -s, c); }
mat3 rotY(float a) { float c = cos(a), s = sin(a); return mat3(c, 0, -s, 0, 1, 0, s, 0, c); }
mat3 rotZ(float a) { float c = cos(a), s = sin(a); return mat3(c, s, 0, -s, c, 0, 0, 0, 1); }
`;

const glassParams: ParamDef[] = [
  { key: "refract", label: "Refraction", uniform: "u_refract", min: 0, max: 1.5, step: 0.01, default: 0.6 },
  { key: "frost", label: "Frost", uniform: "u_frost", min: 0, max: 1, step: 0.01, default: 0.15 },
  { key: "tint", label: "Tint", uniform: "u_tint", min: 0, max: 1, step: 0.01, default: 0.35 },
];

// Clear glass mark, slowly turning in three quarters.
export const glassMark: GeneratorDef = {
  id: "glass-mark",
  name: "Glass Mark",
  tagline: "The heptagram in glass",
  params: [
    { key: "size", label: "Size", uniform: "u_size", min: 0.2, max: 0.9, step: 0.01, default: 0.5 },
    { key: "tilt", label: "Tilt", uniform: "u_tilt", min: 0, max: 1.2, step: 0.01, default: 0.45 },
    { key: "depth", label: "Thickness", uniform: "u_depth", min: 0.02, max: 0.2, step: 0.005, default: 0.055 },
    ...glassParams,
    { key: "speed", label: "Speed", uniform: "u_speed", min: 0, max: 3, step: 0.05, default: 0.6 },
  ],
  fragment: `
uniform float u_size;
uniform float u_tilt;
uniform float u_depth;
uniform float u_speed;

mat3 g_rot;

float map(vec3 p) {
  p = g_rot * p / u_size;
  return sdHepta3(p, 0.13, u_depth, u_depth * 1.2) * u_size;
}
${GLASS}
void main() {
  vec2 uv = uvCoord();
  float t = u_time * u_speed + hash11(u_seed) * 40.0;
  // object-from-world rotation: a slow spin with a swaying three-quarter tilt
  g_rot = rotZ(t * 0.12) * rotX(u_tilt * sin(t * 0.31)) * rotY(u_tilt * cos(t * 0.23) * 0.9);
  outColor = vec4(finish(tonemap(glassScene(uv, t) * 1.1), uv), 1.0);
}
`,
};

// Three marks at different sizes and depths, each turning on its own.
export const glassCluster: GeneratorDef = {
  id: "glass-cluster",
  name: "Glass Cluster",
  tagline: "Three marks adrift",
  params: [
    { key: "spread", label: "Spread", uniform: "u_spread", min: 0.2, max: 1.2, step: 0.01, default: 0.62 },
    { key: "tilt", label: "Tilt", uniform: "u_tilt", min: 0, max: 1.5, step: 0.01, default: 0.6 },
    ...glassParams,
    { key: "speed", label: "Speed", uniform: "u_speed", min: 0, max: 3, step: 0.05, default: 0.5 },
  ],
  fragment: `
uniform float u_spread;
uniform float u_tilt;
uniform float u_speed;

mat3 g_rot[3];
vec3 g_pos[3];
float g_size[3];

float map(vec3 p) {
  float d = 1e9;
  for (int i = 0; i < 3; i++) {
    vec3 q = g_rot[i] * (p - g_pos[i]) / g_size[i];
    d = min(d, sdHepta3(q, 0.14, 0.055, 0.066) * g_size[i]);
  }
  return d;
}
${GLASS}
void main() {
  vec2 uv = uvCoord();
  float t = u_time * u_speed + hash11(u_seed) * 40.0;
  for (int i = 0; i < 3; i++) {
    float fi = float(i);
    float a = fi * 2.094 + t * 0.07 + hash11(u_seed + fi) * 0.8;
    g_pos[i] = vec3(u_spread * vec2(cos(a), sin(a)) * (0.7 + 0.3 * fi), -0.4 * fi + 0.2 * sin(t * 0.3 + fi));
    g_size[i] = 0.34 - 0.06 * fi;
    g_rot[i] = rotZ(t * (0.1 + 0.05 * fi) + fi) * rotX(u_tilt * sin(t * 0.27 + fi * 1.7)) * rotY(u_tilt * cos(t * 0.21 + fi * 2.3));
  }
  outColor = vec4(finish(tonemap(glassScene(uv, t) * 1.1), uv), 1.0);
}
`,
};

// Nested outlines of the mark rushing out of a vanishing point, drawn as
// glowing lines on black.
export const heptaTunnel: GeneratorDef = {
  id: "hepta-tunnel",
  name: "Heptagram Tunnel",
  tagline: "Nested marks in flight",
  params: [
    { key: "layers", label: "Layers", uniform: "u_layers", min: 4, max: 32, step: 1, default: 16 },
    { key: "twist", label: "Twist", uniform: "u_twist", min: 0, max: 0.9, step: 0.01, default: 0.22 },
    { key: "width", label: "Band Width", uniform: "u_width", min: 0.02, max: 0.25, step: 0.005, default: 0.11 },
    { key: "glow", label: "Glow", uniform: "u_glow", min: 0.2, max: 3, step: 0.05, default: 1.2 },
    { key: "speed", label: "Speed", uniform: "u_speed", min: 0, max: 3, step: 0.05, default: 0.6 },
  ],
  fragment: `
uniform float u_layers;
uniform float u_twist;
uniform float u_width;
uniform float u_glow;
uniform float u_speed;

void main() {
  vec2 uv = uvCoord();
  float t = u_time * u_speed * 0.25;
  float px = 1.0 / min(u_resolution.x, u_resolution.y);
  vec3 col = vec3(0.0);
  float n = floor(u_layers + 0.5);
  for (int i = 0; i < 32; i++) {
    if (float(i) >= n) break;
    // each layer loops from far (0) to near (1); it wraps while faded out
    float k = fract((float(i) + t * 4.0) / n);
    float sc = exp(mix(-4.0, 0.9, k));
    vec2 q = rot2(-(k * n) * u_twist + hash11(u_seed) * 6.28) * uv / sc;
    float d = abs(sdHepta(q, u_width)) * sc;         // distance to the band's outline
    float fade = smoothstep(0.0, 0.25, k) * smoothstep(1.0, 0.75, k);
    float line = px * 1.2 * u_glow / (d + px * 0.8);
    col += getColor(float(i) * 0.11 + k * 0.3) * line * fade * 0.55;
  }
  col += getColor(0.5) * exp(-dot(uv, uv) * 30.0) * 0.15;
  outColor = vec4(finish(tonemap(col), uv), 1.0);
}
`,
};
