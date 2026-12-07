import type { GeneratorDef } from "./index";

// Symbol field: a grid of SDF glyphs — plus, minus, ×, ring, square, triangle,
// asterisk, dot — with a flowing fbm field modulating symbol size (halftone
// depth) and per-cell quarter-turn spins on slow clocks. Symbol picks one
// glyph for the whole field; the top setting mixes them per cell.
export const glyphs: GeneratorDef = {
  id: "glyphs",
  name: "Glyphs",
  tagline: "Symbol halftone field",
  category: "tiling",
  params: [
    { key: "grid", label: "Grid Size", uniform: "u_grid", min: 4, max: 32, step: 1, default: 13 },
    // 0 + · 1 − · 2 × · 3 ○ · 4 □ · 5 △ · 6 ✳ · 7 • · 8 mix
    { key: "symbol", label: "Symbol", uniform: "u_symbol", min: 0, max: 8, step: 1, default: 8 },
    { key: "weight", label: "Weight", uniform: "u_weight", min: 0.02, max: 0.14, step: 0.005, default: 0.06 },
    { key: "flow", label: "Flow Depth", uniform: "u_flow", min: 0, max: 1, step: 0.01, default: 0.65 },
    { key: "spin", label: "Spin", uniform: "u_spin", min: 0, max: 1, step: 0.01, default: 0.35 },
    { key: "speed", label: "Speed", uniform: "u_speed", min: 0, max: 3, step: 0.05, default: 0.7 },
  ],
  fragment: `
uniform float u_grid;
uniform float u_symbol;
uniform float u_weight;
uniform float u_flow;
uniform float u_spin;
uniform float u_speed;

float sdBox(vec2 p, vec2 b) {
  vec2 d = abs(p) - b;
  return length(max(d, 0.0)) + min(max(d.x, d.y), 0.0);
}

float sdTriangle(vec2 p, float r) {
  const float k = 1.7320508;
  p.x = abs(p.x) - r;
  p.y = p.y + r / k;
  if (p.x + k * p.y > 0.0) p = vec2(p.x - k * p.y, -k * p.x - p.y) / 2.0;
  p.x -= clamp(p.x, -2.0 * r, 0.0);
  return -length(p) * sign(p.y);
}

// signed distance to glyph k, half-extent s, stroke half-width w
float sdGlyph(vec2 p, int k, float s, float w) {
  if (k == 0) { // plus
    return min(sdBox(p, vec2(s, w)), sdBox(p, vec2(w, s)));
  } else if (k == 1) { // minus
    return sdBox(p, vec2(s, w));
  } else if (k == 2) { // cross ×
    p = mat2(0.7071068, -0.7071068, 0.7071068, 0.7071068) * p;
    return min(sdBox(p, vec2(s, w)), sdBox(p, vec2(w, s)));
  } else if (k == 3) { // ring
    return abs(length(p) - s * 0.8) - w;
  } else if (k == 4) { // square outline
    return abs(sdBox(p, vec2(s * 0.72))) - w;
  } else if (k == 5) { // triangle outline
    return abs(sdTriangle(p, s * 0.95)) - w;
  } else if (k == 6) { // asterisk: three bars at 60 degrees
    const mat2 r60 = mat2(0.5, -0.8660254, 0.8660254, 0.5);
    float d = sdBox(p, vec2(s, w));
    p = r60 * p;
    d = min(d, sdBox(p, vec2(s, w)));
    p = r60 * p;
    return min(d, sdBox(p, vec2(s, w)));
  }
  return length(p) - s * 0.4; // dot
}

void main() {
  vec2 uv = mouseWarp(uvCoord());
  vec2 so = seedOffset();
  float t = u_time * u_speed;

  vec2 p = (uv + 0.5) * u_grid;
  vec2 id = floor(p);
  vec2 f = fract(p) - 0.5;
  float h = hash21(id * 7.31 + so);

  // flowing field: modulates symbol size and shading across the grid
  float field = fbm(id * 0.22 + so * 0.013 + vec2(t * 0.25, -t * 0.18)) * 0.5 + 0.5;
  float amp = mix(1.0, field * 1.5, u_flow);
  float s = 0.34 * clamp(amp, 0.12, 1.25);

  // per-cell quarter-turn snaps with eased transitions
  float clk = t * (0.25 + h * 0.45) + h * 7.0;
  float turn = floor(clk) + smoothstep(0.75, 1.0, fract(clk));
  float rot = turn * 1.5707963 * u_spin;
  float ca = cos(rot), sa = sin(rot);
  f = mat2(ca, -sa, sa, ca) * f;

  int sym = int(u_symbol + 0.5);
  if (sym > 7) sym = int(hash21(id * 3.17 + so + 11.0) * 7.999); // mix per cell

  float d = sdGlyph(f, sym, s, u_weight);

  float aa = fwidth(d) * 1.5;
  float ink = smoothstep(aa, -aa, d);

  vec3 bg = getColor(0.0) * 0.08;
  // faint cell shading follows the field so empty regions still breathe
  bg += getColor(field * 0.4 + t * 0.01) * field * 0.06;

  vec3 tone = getColor(h * 0.25 + field * 0.5 + t * 0.015);
  tone *= 0.55 + 0.6 * field;
  tone += 0.15 * smoothstep(0.8, 1.2, amp); // hot spots where the field peaks

  vec3 col = mix(bg, tone, ink);
  col += tone * exp(-max(d, 0.0) * u_grid * 1.2) * 0.10; // whisper of glow

  outColor = vec4(col, 1.0);
}
`,
};
