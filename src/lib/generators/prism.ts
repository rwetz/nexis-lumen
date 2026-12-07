import type { GeneratorDef } from "./index";

// Equilateral triangle mosaic: a skewed lattice splits the plane into up- and
// down-pointing triangles, each stepping through the palette on its own clock,
// with facet shading sweeping across the field for a cut-glass look.
export const prism: GeneratorDef = {
  id: "prism",
  name: "Prism",
  tagline: "Triangle mosaic",
  category: "tiling",
  params: [
    { key: "grid", label: "Grid Size", uniform: "u_grid", min: 2, max: 24, step: 1, default: 8 },
    { key: "speed", label: "Speed", uniform: "u_speed", min: 0, max: 3, step: 0.05, default: 0.6 },
    { key: "facet", label: "Facet Shade", uniform: "u_facet", min: 0, max: 1, step: 0.01, default: 0.5 },
    { key: "gap", label: "Gap", uniform: "u_gap", min: 0, max: 0.2, step: 0.005, default: 0.04 },
  ],
  fragment: `
uniform float u_grid;
uniform float u_speed;
uniform float u_facet;
uniform float u_gap;

void main() {
  vec2 uv = mouseWarp(uvCoord());
  vec2 so = seedOffset();
  float t = u_time * u_speed;

  // skew into a triangular lattice: each unit rhombus holds a ▲ and a ▼
  vec2 p = uv * u_grid;
  vec2 g = vec2(p.x - p.y * 0.57735027, p.y * 1.15470054);
  vec2 id = floor(g);
  vec2 f = fract(g);
  float dn = step(1.0, f.x + f.y); // 1 = down-pointing triangle

  vec2 key = vec2(id.x * 2.0 + dn, id.y);
  float h1 = hash21(key + so);
  float h2 = hash21(key + so + 29.7);

  // each triangle steps through the palette on its own clock
  float clock = t * (0.25 + h2 * 0.5) + h2 * 8.0;
  float idx = floor(clock);
  float blend = smoothstep(0.75, 1.0, fract(clock));
  vec3 col = mix(
    getColor(h1 + idx * 0.17),
    getColor(h1 + (idx + 1.0) * 0.17),
    blend
  );

  // facet shading: a slow sheen sweeps diagonally, ▼ catch light differently
  float sheen = 0.5 + 0.5 * sin((id.x + id.y) * 0.6 + t * 0.7 + dn * 2.1);
  col *= mix(1.0, 0.7 + 0.42 * sheen + dn * 0.08, u_facet);

  // grout along triangle edges (distances measured in lattice space)
  vec3 e = (dn < 0.5)
    ? vec3(f.x, f.y, 1.0 - f.x - f.y)
    : vec3(1.0 - f.x, 1.0 - f.y, f.x + f.y - 1.0);
  float d = min(min(e.x, e.y), e.z);
  float aa = fwidth(d) * 1.5;
  float line = smoothstep(u_gap * 0.5 + aa, u_gap * 0.5 - aa, d);
  col = mix(col, getColor(0.0) * 0.15, line * step(0.001, u_gap));

  outColor = vec4(col, 1.0);
}
`,
};
