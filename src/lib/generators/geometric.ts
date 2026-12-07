import type { GeneratorDef } from "./index";

// Bauhaus-style animated mosaic: a grid of cells, each drawing a randomly
// chosen primitive (quarter-circle, disc, diagonal, ring) that periodically
// snaps to a new orientation.
export const geometric: GeneratorDef = {
  id: "geometric",
  name: "Geometric",
  tagline: "Animated bauhaus mosaic",
  category: "tiling",
  params: [
    { key: "grid", label: "Grid Size", uniform: "u_grid", min: 2, max: 16, step: 1, default: 6 },
    { key: "speed", label: "Speed", uniform: "u_speed", min: 0, max: 3, step: 0.05, default: 0.6 },
    { key: "roundness", label: "Roundness", uniform: "u_roundness", min: 0, max: 1, step: 0.01, default: 0.85 },
    { key: "gap", label: "Gap", uniform: "u_gap", min: 0, max: 0.2, step: 0.005, default: 0.0 },
  ],
  fragment: `
uniform float u_grid;
uniform float u_speed;
uniform float u_roundness;
uniform float u_gap;

vec2 rotCell(vec2 f, float o) {
  // rotate cell-local coords by o quarter turns
  o = mod(o, 4.0);
  if (o < 0.5) return f;
  if (o < 1.5) return vec2(1.0 - f.y, f.x);
  if (o < 2.5) return 1.0 - f;
  return vec2(f.y, 1.0 - f.x);
}

void main() {
  vec2 uv = mouseWarp(uvCoord()) + 0.5;
  vec2 so = seedOffset();
  float t = u_time * u_speed;

  vec2 p = uv * u_grid;
  vec2 cell = floor(p);
  vec2 f = fract(p);

  float aa = u_grid / min(u_resolution.x, u_resolution.y) * 1.5;

  float h1 = hash21(cell + so);           // background color
  float h2 = hash21(cell + so + 17.3);    // foreground color
  float h3 = hash21(cell + so + 41.7);    // shape choice
  float h4 = hash21(cell + so + 63.1);    // orientation seed / phase

  // orientation snaps to a new quarter-turn on a per-cell clock
  float clock = t * (0.4 + h4 * 0.6) + h4 * 7.0;
  float orient = floor(h4 * 4.0 + clock);
  // ease between snaps for a mechanical-but-smooth rotation
  float blend = smoothstep(0.7, 1.0, fract(clock));
  vec2 fr = mix(rotCell(f, orient), rotCell(f, orient + 1.0), blend);

  vec3 bg = getColor(h1);
  vec3 fg = getColor(h2 + 0.31);

  float shape = floor(h3 * 4.0);
  float m = 0.0;
  if (shape < 0.5) {
    // quarter circle anchored at cell corner
    float r = length(fr);
    m = smoothstep(u_roundness + aa, u_roundness - aa, r);
  } else if (shape < 1.5) {
    // centered disc
    float r = length(fr - 0.5);
    m = smoothstep(u_roundness * 0.5 + aa, u_roundness * 0.5 - aa, r);
  } else if (shape < 2.5) {
    // diagonal half
    m = smoothstep(aa, -aa, fr.x - fr.y);
  } else {
    // ring
    float r = length(fr - 0.5);
    float w = 0.14 * u_roundness + 0.04;
    m = smoothstep(aa, -aa, abs(r - 0.32) - w);
  }

  vec3 col = mix(bg, fg, m);

  // optional grout lines between cells
  if (u_gap > 0.001) {
    vec2 g = min(f, 1.0 - f);
    float line = smoothstep(u_gap + aa, u_gap - aa, min(g.x, g.y));
    col = mix(col, getColor(0.02) * 0.25, line);
  }

  outColor = vec4(col, 1.0);
}
`,
};
