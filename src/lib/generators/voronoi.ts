import type { GeneratorDef } from "./index";

// Animated Voronoi: jittering cell sites, palette-colored cells shaded by
// distance to the site, with dark grout along the F2−F1 cell boundaries.
export const voronoi: GeneratorDef = {
  id: "cells",
  name: "Cells",
  tagline: "Animated stained glass",
  category: "tiling",
  params: [
    { key: "cells", label: "Cells", uniform: "u_cellCount", min: 2, max: 20, step: 1, default: 7 },
    { key: "speed", label: "Speed", uniform: "u_speed", min: 0, max: 3, step: 0.05, default: 0.7 },
    { key: "edge", label: "Edge", uniform: "u_edgeWidth", min: 0, max: 0.12, step: 0.002, default: 0.04 },
    { key: "shade", label: "Shade", uniform: "u_shade", min: 0, max: 1, step: 0.01, default: 0.45 },
  ],
  fragment: `
uniform float u_cellCount;
uniform float u_speed;
uniform float u_edgeWidth;
uniform float u_shade;

void main() {
  vec2 uv = mouseWarp(uvCoord());
  vec2 so = seedOffset();
  float t = u_time * u_speed;

  vec2 p = (uv + 0.5) * u_cellCount;
  vec2 g = floor(p);
  vec2 f = fract(p);

  float F1 = 8.0;
  float F2 = 8.0;
  vec2 winner = vec2(0.0);

  for (int y = -1; y <= 1; y++) {
    for (int x = -1; x <= 1; x++) {
      vec2 o = vec2(float(x), float(y));
      vec2 h = hash22(g + o + so);
      vec2 site = o + 0.5 + 0.38 * sin(t * (0.5 + h) + h * 6.2831) - f;
      float d = dot(site, site);
      if (d < F1) {
        F2 = F1;
        F1 = d;
        winner = g + o;
      } else if (d < F2) {
        F2 = d;
      }
    }
  }

  F1 = sqrt(F1);
  F2 = sqrt(F2);

  float h1 = hash21(winner + so);
  vec3 cellCol = getColor(h1 * 0.9 + t * 0.008);

  // shade toward the cell edge for a glassy bevel
  cellCol *= 1.0 - u_shade * smoothstep(0.0, 0.9, F1);

  // grout along equidistant boundaries
  float aa = fwidth(F2 - F1) * 1.5;
  float edge = smoothstep(u_edgeWidth + aa, u_edgeWidth - aa, F2 - F1);
  vec3 grout = getColor(0.0) * 0.15;

  outColor = vec4(mix(cellCol, grout, edge * step(0.001, u_edgeWidth)), 1.0);
}
`,
};
