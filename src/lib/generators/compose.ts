import type { GeneratorDef, ParamDef } from "./index";

// The composer: a generator is a source field, a transform of space and a
// look. Source and transform decide the shape, the look decides how the value
// becomes light. Every combination compiles to one fragment shader, and its id
// (mix-<source>-<transform>-<look>) is all a scene file needs to rebuild it.

type ParamKey = "freq" | "sym" | "warp" | "levels" | "glow";

export interface Part {
  id: string;
  name: string;
  /** Word put in front of the source name; empty for the identity transform. */
  prefix?: string;
  uses: ParamKey[];
  glsl: string;
}

const PARAMS: Record<ParamKey | "scale" | "speed", ParamDef> = {
  scale: { key: "scale", label: "Scale", uniform: "u_scale", min: 0.3, max: 4, step: 0.05, default: 1.4 },
  freq: { key: "freq", label: "Detail", uniform: "u_freq", min: 2, max: 60, step: 0.5, default: 14 },
  sym: { key: "sym", label: "Symmetry", uniform: "u_sym", min: 3, max: 12, step: 1, default: 7 },
  warp: { key: "warp", label: "Warp", uniform: "u_warp", min: 0, max: 2, step: 0.01, default: 0.6 },
  levels: { key: "levels", label: "Bands", uniform: "u_levels", min: 2, max: 24, step: 1, default: 7 },
  glow: { key: "glow", label: "Glow", uniform: "u_glow", min: 0.1, max: 2, step: 0.01, default: 1 },
  speed: { key: "speed", label: "Speed", uniform: "u_speed", min: 0, max: 3, step: 0.05, default: 0.6 },
};

// ── Sources: float src(vec2 p, float t), roughly in [-1, 1] ────────────────

export const SOURCES: Part[] = [
  {
    id: "waves", name: "Waves", uses: ["freq", "sym"],
    glsl: `
float src(vec2 p, float t) {
  int n = int(u_sym + 0.5);
  float v = 0.0;
  for (int i = 0; i < 12; i++) {
    if (i >= n) break;
    float a = 3.14159265 * float(i) / float(n);
    float ph = dot(p, vec2(cos(a), sin(a))) * u_freq * 1.5;
    v += cos(ph + t) * smoothstep(2.5, 0.8, fwidth(ph));
  }
  return v / sqrt(float(n)) * 0.8;
}`,
  },
  {
    id: "ripples", name: "Ripples", uses: ["freq"],
    glsl: `
float src(vec2 p, float t) {
  float v = 0.0;
  for (int i = 0; i < 4; i++) {
    float fi = float(i);
    vec2 c = 0.55 * vec2(sin(t * 0.13 * (1.0 + fi * 0.3) + fi * 2.4), cos(t * 0.11 * (1.0 + fi * 0.2) + fi * 1.7));
    v += sin(length(p - c) * u_freq * 1.5 - t * 2.0);
  }
  return v * 0.4;
}`,
  },
  {
    id: "rings", name: "Rings", uses: ["freq"],
    glsl: `
float src(vec2 p, float t) {
  vec2 c = 0.18 * vec2(sin(t * 0.21), cos(t * 0.17));
  return cos(length(p - c) * u_freq * 2.0) * cos(length(p + c) * u_freq * 2.0);
}`,
  },
  {
    id: "terrain", name: "Terrain", uses: ["freq"],
    glsl: `
float src(vec2 p, float t) {
  return fbm(p * u_freq * 0.1 + vec2(t * 0.04, -t * 0.03)) * 1.6;
}`,
  },
  {
    id: "spiral", name: "Spiral", uses: ["freq", "sym"],
    glsl: `
float src(vec2 p, float t) {
  float r = length(p) + 1e-4;
  float a = atan(p.y, p.x);
  return sin(a * floor(u_sym + 0.5) + log(r) * u_freq * 0.6 - t * 2.0);
}`,
  },
  {
    id: "hepta", name: "Heptagram", uses: ["freq"],
    glsl: `
float src(vec2 p, float t) {
  float d = sdHepta(p * rot2(t * 0.05), 0.1);
  return sin(d * u_freq * 3.0 - t * 2.0);
}`,
  },
  {
    id: "silk", name: "Silk", uses: ["freq"],
    glsl: `
float src(vec2 p, float t) {
  p *= u_freq * 0.12;
  for (int i = 1; i < 6; i++) {
    float fi = float(i);
    p += vec2(0.6 / fi * sin(fi * p.y + t * 0.6 + 0.3 * fi), 0.6 / fi * cos(fi * p.x + t * 0.5 + 0.5 * fi));
  }
  return sin(p.x + p.y);
}`,
  },
];

// ── Transforms: vec2 xf(vec2 p, float t) ───────────────────────────────────

export const TRANSFORMS: Part[] = [
  { id: "plain", name: "Plain", uses: [], glsl: `vec2 xf(vec2 p, float t) { return p; }` },
  {
    id: "fold", name: "Fold", prefix: "Folded", uses: ["sym"],
    glsl: `
vec2 xf(vec2 p, float t) {
  float n = floor(u_sym + 0.5);
  float sector = 6.28318530718 / n;
  float a = mod(atan(p.y, p.x) + t * 0.05, sector);
  a = abs(a - sector * 0.5);
  return length(p) * vec2(cos(a), sin(a));
}`,
  },
  {
    id: "tunnel", name: "Tunnel", prefix: "Tunnel", uses: [],
    glsl: `
vec2 xf(vec2 p, float t) {
  float r = length(p) + 0.04;
  return vec2(abs(atan(p.y, p.x)) / 3.14159265, 0.35 / r - t * 0.15); // mirrored, so no seam
}`,
  },
  {
    id: "twist", name: "Twist", prefix: "Twisted", uses: ["warp"],
    glsl: `
vec2 xf(vec2 p, float t) {
  return rot2(length(p) * u_warp * 4.0 + t * 0.1) * p;
}`,
  },
  {
    id: "warp", name: "Warp", prefix: "Warped", uses: ["warp"],
    glsl: `
vec2 xf(vec2 p, float t) {
  vec2 q = p * 1.2 + seedOffset() * 0.01;
  return p + u_warp * 0.45 * vec2(snoise(q + t * 0.08), snoise(q + vec2(7.3, 2.1) - t * 0.08));
}`,
  },
  {
    id: "tile", name: "Tile", prefix: "Tiled", uses: [],
    glsl: `
vec2 xf(vec2 p, float t) {
  return abs(mod(p + 1.0, 2.0) - 1.0);
}`,
  },
];

// ── Looks: vec3 look(float v, vec2 uv, float t) ────────────────────────────

export const LOOKS: Part[] = [
  {
    id: "bands", name: "Bands", uses: ["levels"],
    glsl: `
vec3 look(float v, vec2 uv, float t) {
  float lv = clamp(v * 0.5 + 0.5, 0.0, 0.999) * u_levels;
  vec3 col = getColor(floor(lv) / u_levels * 0.9 + t * 0.01) * (0.8 + 0.2 * fract(lv));
  float line = 1.0 - smoothstep(0.04, 0.04 + fwidth(lv) * 1.5, abs(fract(lv + 0.5) - 0.5));
  return mix(col, col * 0.12, line);
}`,
  },
  {
    id: "lines", name: "Lines", uses: ["levels", "glow"],
    glsl: `
vec3 look(float v, vec2 uv, float t) {
  float lv = (v * 0.5 + 0.5) * u_levels;
  float px = abs(fract(lv + 0.5) - 0.5) / max(fwidth(lv), 1e-4);
  float g = exp(-px * 0.7) + 0.12 * u_glow * u_glow / (px * 0.25 + 1.0);
  return tonemap(getColor(v * 0.25 + 0.5 + t * 0.02) * g * (0.6 + 0.8 * u_glow));
}`,
  },
  {
    id: "glow", name: "Glow", uses: ["glow"],
    glsl: `
vec3 look(float v, vec2 uv, float t) {
  float x = clamp(v * 0.5 + 0.5, 0.0, 1.0);
  float c = pow(x, 4.0 - 1.5 * u_glow);
  return tonemap(getColor(x * 0.6 + t * 0.02) * c * 1.6 + getColor(0.0) * 0.03);
}`,
  },
  {
    id: "ink", name: "Ink", uses: ["levels"],
    glsl: `
vec3 look(float v, vec2 uv, float t) {
  float lv = clamp(v * 0.5 + 0.5, 0.0, 0.999) * min(u_levels, 6.0);
  float w = fwidth(lv) * 1.5 + 0.02;
  float f = floor(lv) + smoothstep(0.5 - w, 0.5 + w, fract(lv));
  return getColor(f / min(u_levels, 6.0) * 0.85 + t * 0.005) * 0.95;
}`,
  },
  {
    id: "dither", name: "Dither", uses: ["levels"],
    glsl: `
float bayer4(vec2 c) {
  ivec2 i = ivec2(mod(c, 4.0));
  int m[16] = int[16](0, 8, 2, 10, 12, 4, 14, 6, 3, 11, 1, 9, 15, 7, 13, 5);
  return (float(m[i.y * 4 + i.x]) + 0.5) / 16.0;
}
vec3 look(float v, vec2 uv, float t) {
  float cell = max(2.0, floor(min(u_resolution.x, u_resolution.y) / 360.0));
  float n = min(u_levels, 5.0);
  float lv = clamp(v * 0.5 + 0.5, 0.0, 0.999) * n + bayer4(floor(gl_FragCoord.xy / cell)) - 0.5;
  float k = clamp(floor(lv), 0.0, n - 1.0) / max(n - 1.0, 1.0);
  return getColor(k * 0.8 + 0.1) * (0.15 + 0.85 * k);
}`,
  },
  {
    id: "sheen", name: "Sheen", uses: ["glow"],
    glsl: `
vec3 look(float v, vec2 uv, float t) {
  float x = v * 0.5 + 0.5;
  vec2 g = vec2(dFdx(v), dFdy(v)) * min(u_resolution.x, u_resolution.y) * 0.02;
  vec3 n = normalize(vec3(-g, 1.0));
  float spec = pow(max(dot(n, normalize(vec3(-0.4, 0.5, 0.75))), 0.0), 24.0);
  vec3 col = getColor(x * 1.2 + n.x * 0.3 + t * 0.02) * (0.35 + 0.65 * x);
  return col + spec * u_glow * 0.9;
}`,
  },
];

export interface Recipe {
  source: string;
  transform: string;
  look: string;
}

const byId = (parts: Part[], id: string) => parts.find((p) => p.id === id);

export const recipeId = (r: Recipe) => `mix-${r.source}-${r.transform}-${r.look}`;

export function parseRecipe(id: string): Recipe | null {
  const m = /^mix-([a-z]+)-([a-z]+)-([a-z]+)$/.exec(id);
  if (!m || !byId(SOURCES, m[1]) || !byId(TRANSFORMS, m[2]) || !byId(LOOKS, m[3])) return null;
  return { source: m[1], transform: m[2], look: m[3] };
}

export function recipeName(r: Recipe): string {
  const s = byId(SOURCES, r.source)!;
  const x = byId(TRANSFORMS, r.transform)!;
  const l = byId(LOOKS, r.look)!;
  return `${x.prefix ? `${x.prefix} ` : ""}${s.name} ${l.name}`;
}

export const recipeParts = (r: Recipe) => [byId(SOURCES, r.source)!.name, byId(TRANSFORMS, r.transform)!.name, byId(LOOKS, r.look)!.name];

const cache = new Map<string, GeneratorDef>();

export function composeGenerator(r: Recipe): GeneratorDef {
  const id = recipeId(r);
  const hit = cache.get(id);
  if (hit) return hit;
  const parts = [byId(SOURCES, r.source)!, byId(TRANSFORMS, r.transform)!, byId(LOOKS, r.look)!];
  const used = new Set(parts.flatMap((p) => p.uses));
  const keys = (["freq", "sym", "warp", "levels", "glow"] as const).filter((k) => used.has(k));
  const params = [PARAMS.scale, ...keys.map((k) => PARAMS[k]), PARAMS.speed];
  const fragment = `
${params.map((p) => `uniform float ${p.uniform};`).join("\n")}
${parts[1].glsl}
${parts[0].glsl}
${parts[2].glsl}

void main() {
  vec2 uv = uvCoord();
  float t = u_time * u_speed;
  vec2 so = (vec2(hash11(u_seed * 0.37), hash11(u_seed * 0.91)) - 0.5) * 0.6;
  vec2 p = xf(uv * u_scale, t) + so;
  float v = src(p, t);
  outColor = vec4(finish(look(v, uv, t), uv), 1.0);
}
`;
  const def: GeneratorDef = { id, name: recipeName(r), tagline: recipeParts(r).join(" · "), fragment, params };
  cache.set(id, def);
  return def;
}

/** A random recipe, holding any part the caller has pinned. */
export function randomRecipe(pin: Partial<Recipe> = {}, rand: () => number = Math.random): Recipe {
  const pick = (parts: Part[]) => parts[Math.floor(rand() * parts.length)].id;
  return {
    source: pin.source ?? pick(SOURCES),
    transform: pin.transform ?? pick(TRANSFORMS),
    look: pin.look ?? pick(LOOKS),
  };
}
