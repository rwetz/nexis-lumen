import type { GeneratorDef } from "./index";

// Recursive triangle subdivision, quadtree-style but on a triangular lattice:
// every triangle decides — on a slow per-cell clock — whether to be a colored
// leaf or split into four children (three corners + inverted middle). The
// Hollow param sinks down-pointing leaves toward ink for a Sierpinski-gasket
// look.
export const sierpinski: GeneratorDef = {
  id: "sierpinski",
  name: "Sierpinski",
  tagline: "Recursive triangles",
  category: "recursion",
  params: [
    { key: "depth", label: "Max Depth", uniform: "u_depth", min: 1, max: 7, step: 1, default: 5 },
    { key: "density", label: "Density", uniform: "u_density", min: 0, max: 1, step: 0.01, default: 0.5 },
    { key: "speed", label: "Speed", uniform: "u_speed", min: 0, max: 3, step: 0.05, default: 0.6 },
    { key: "hollow", label: "Hollow", uniform: "u_hollow", min: 0, max: 1, step: 0.01, default: 0.35 },
    { key: "gap", label: "Gap", uniform: "u_gap", min: 0, max: 0.15, step: 0.005, default: 0.03 },
  ],
  fragment: `
uniform float u_depth;
uniform float u_density;
uniform float u_speed;
uniform float u_hollow;
uniform float u_gap;

void main() {
  vec2 uv = mouseWarp(uvCoord());
  vec2 so = seedOffset();
  float t = u_time * u_speed;

  // ~1.5 rhombi across the short edge at level 0; the skew is linear, so the
  // lattice at level l is just g0 * 2^l
  vec2 base = (uv + 0.5) * 1.5;
  vec2 g0 = vec2(base.x - base.y * 0.57735027, base.y * 1.15470054);

  int maxDepth = int(u_depth + 0.5);
  float level = 0.0;

  // walk down the tree: at each level the current triangle decides whether to
  // split into four, on a slowly wobbling per-cell clock. Level 0 always
  // splits so a single triangle never fills the screen.
  for (int l = 0; l < 7; l++) {
    if (l >= maxDepth) break;
    vec2 g = g0 * pow(2.0, float(l));
    vec2 id = floor(g);
    vec2 f = fract(g);
    float dn = step(1.0, f.x + f.y);
    float h = hash21(id * 5.17 + dn * 23.3 + so + float(l) * 11.9);
    float wobble = 0.5 + 0.5 * sin(t * (0.25 + h * 0.6) + h * 6.2831);
    float split = mix(h, wobble, 0.4);
    if (l >= 1 && split > u_density) break; // leaf: stop here
    level += 1.0;
  }

  vec2 g = g0 * pow(2.0, level);
  vec2 id = floor(g);
  vec2 f = fract(g);
  float dn = step(1.0, f.x + f.y);

  float h1 = hash21(id * 3.71 + dn * 13.7 + so + level * 29.3);
  vec3 col = getColor(h1 * 0.9 + t * 0.015);
  // deeper cells slightly brighter for a sense of detail
  col *= 0.8 + 0.2 * (level / max(u_depth, 1.0));

  // the gasket: down-pointing leaves are the holes
  vec3 ink = getColor(0.0) * 0.12;
  col = mix(col, ink, u_hollow * dn);

  // grout along triangle edges
  if (u_gap > 0.001) {
    vec3 e = (dn < 0.5)
      ? vec3(f.x, f.y, 1.0 - f.x - f.y)
      : vec3(1.0 - f.x, 1.0 - f.y, f.x + f.y - 1.0);
    float d = min(min(e.x, e.y), e.z);
    float aa = fwidth(d) * 1.5;
    float line = smoothstep(u_gap * 0.5 + aa, u_gap * 0.5 - aa, d);
    col = mix(col, ink, line);
  }

  outColor = vec4(col, 1.0);
}
`,
};
