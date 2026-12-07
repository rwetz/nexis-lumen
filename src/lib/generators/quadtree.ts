import type { GeneratorDef } from "./index";

// Recursive quadtree subdivision: every cell decides — on a slow per-cell
// clock — whether to be a colored leaf or split into four children, so the
// mosaic keeps re-subdividing forever.
export const quadtree: GeneratorDef = {
  id: "quadtree",
  name: "Quadtree",
  tagline: "Recursive subdivision",
  category: "recursion",
  params: [
    { key: "depth", label: "Max Depth", uniform: "u_depth", min: 1, max: 6, step: 1, default: 4 },
    { key: "density", label: "Density", uniform: "u_density", min: 0, max: 1, step: 0.01, default: 0.55 },
    { key: "speed", label: "Speed", uniform: "u_speed", min: 0, max: 3, step: 0.05, default: 0.6 },
    { key: "gap", label: "Gap", uniform: "u_gap", min: 0, max: 0.15, step: 0.005, default: 0.03 },
  ],
  fragment: `
uniform float u_depth;
uniform float u_density;
uniform float u_speed;
uniform float u_gap;

void main() {
  vec2 uv = mouseWarp(uvCoord());
  vec2 so = seedOffset();
  float t = u_time * u_speed;

  // 2x2 cells per short edge before any subdivision, so level-0 cells are
  // never screen-sized
  vec2 base = (uv + 0.5) * 2.0;
  int maxDepth = int(u_depth + 0.5);
  float level = 0.0;

  // walk down the tree: at each level the current cell decides whether to
  // split into four children, on a slowly wobbling per-cell clock. The
  // first two levels always split to guarantee a baseline mosaic.
  for (int l = 0; l < 6; l++) {
    if (l >= maxDepth) break;
    vec2 cellId = floor(base * pow(2.0, float(l)));
    float h = hash21(cellId * 7.31 + so + float(l) * 13.7);
    float wobble = 0.5 + 0.5 * sin(t * (0.3 + h * 0.7) + h * 6.2831);
    float split = mix(h, wobble, 0.35);
    if (l >= 2 && split > u_density) break; // leaf: stop here
    level += 1.0;
  }

  float cells = pow(2.0, level);
  vec2 world = base * cells;
  vec2 id = floor(world);
  vec2 p = fract(world);

  float h1 = hash21(id * 3.77 + so + level * 31.1);
  vec3 col = getColor(h1 * 0.9 + t * 0.01);
  // deeper cells slightly brighter for a sense of detail
  col *= 0.85 + 0.15 * (level / max(u_depth, 1.0));

  // grout between cells
  if (u_gap > 0.001) {
    vec2 gEdge = min(p, 1.0 - p);
    float aa = fwidth(world.x) * 1.5;
    float lineW = u_gap * 0.5;
    float line = smoothstep(lineW + aa, lineW - aa, min(gEdge.x, gEdge.y));
    col = mix(col, getColor(0.0) * 0.18, line);
  }

  outColor = vec4(col, 1.0);
}
`,
};
