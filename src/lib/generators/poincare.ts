import type { GeneratorDef } from "./index";

// Hyperbolic tessellation in the Poincaré disk: fold space into a wedge of
// k mirrors through the origin, then reflect across a circle orthogonal to
// the disk boundary (center d, radius r with d² = 1 + r², so inversions are
// true hyperbolic isometries). Tiles shrink forever toward the rim.
export const poincare: GeneratorDef = {
  id: "poincare",
  name: "Poincaré",
  tagline: "Hyperbolic disk tiling",
  category: "fractal",
  params: [
    { key: "sym", label: "Symmetry", uniform: "u_sym", min: 3, max: 9, step: 1, default: 7 },
    { key: "iters", label: "Depth", uniform: "u_iters", min: 4, max: 24, step: 1, default: 14 },
    { key: "radius", label: "Curvature", uniform: "u_radius", min: 0.2, max: 0.9, step: 0.005, default: 0.5 },
    { key: "width", label: "Line Width", uniform: "u_width", min: 0.002, max: 0.05, step: 0.001, default: 0.012 },
    { key: "speed", label: "Speed", uniform: "u_speed", min: 0, max: 3, step: 0.05, default: 0.5 },
  ],
  fragment: `
uniform float u_sym;
uniform float u_iters;
uniform float u_radius;
uniform float u_width;
uniform float u_speed;

void main() {
  vec2 uv = mouseWarp(uvCoord());
  float t = u_time * u_speed * 0.08;

  // unit disk sized to the short edge, slowly rotating
  vec2 p = uv / 0.46;
  float rim = length(p);
  float ca = cos(t), sa = sin(t);
  p = mat2(ca, -sa, sa, ca) * p;

  float sym = floor(u_sym + 0.5);
  float slice = 3.14159265 / sym;

  // mirror circle orthogonal to the unit circle
  float cr = u_radius;
  float cd = sqrt(1.0 + cr * cr);
  vec2 cc = vec2(cd, 0.0);

  float inv = 0.0;   // reflection count = hyperbolic tile depth
  float scale = 1.0; // conformal scale for distance correction
  int iters = int(u_iters + 0.5);
  for (int i = 0; i < 24; i++) {
    if (i >= iters) break;
    // kaleidoscopic fold into the wedge
    float a = atan(p.y, p.x);
    a = abs(mod(a + slice, 2.0 * slice) - slice);
    p = length(p) * vec2(cos(a), sin(a));
    // invert across the mirror circle if we're inside it
    vec2 d = p - cc;
    float r2 = dot(d, d);
    if (r2 < cr * cr) {
      float k = cr * cr / max(r2, 1e-8);
      p = cc + d * k;
      scale *= k;
      inv += 1.0;
    }
  }

  // distance to the tile edges: the wedge mirror and the circle mirror
  float dEdge = abs(length(p - cc) - cr) / scale;
  dEdge = min(dEdge, abs(p.y) / scale);

  float aa = fwidth(dEdge) * 1.5 + 1e-5;
  float line = smoothstep(u_width + aa, u_width - aa, dEdge);
  float glow = exp(-dEdge / (u_width * 10.0 + 1e-5));

  vec3 ink = getColor(0.0) * 0.07;
  vec3 tile = getColor(inv * 0.11 + t * 0.5);
  vec3 col = mix(ink, tile * 0.5, exp(-inv * 0.25)); // deep tiles fade to ink
  col += tile * glow * 0.25;
  col = mix(col, tile * 1.2 + 0.1, line);

  // vignette to black outside the disk, with a thin luminous rim
  float aaR = fwidth(rim) * 1.5;
  col *= smoothstep(1.0 + aaR, 1.0 - aaR, rim);
  col += getColor(0.8) * smoothstep(0.035, 0.0, abs(rim - 1.0)) * 0.5;

  outColor = vec4(col, 1.0);
}
`,
};
