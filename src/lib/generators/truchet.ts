import type { GeneratorDef } from "./index";

// Truchet tiles: each grid cell holds two quarter-circle arcs, mirrored or
// not by a per-cell hash, so arcs join into endless meandering loops. Color
// flows along the arcs; multiple concentric strands optional.
export const truchet: GeneratorDef = {
  id: "truchet",
  name: "Truchet",
  tagline: "Meandering arc maze",
  category: "tiling",
  params: [
    { key: "grid", label: "Grid Size", uniform: "u_grid", min: 3, max: 24, step: 1, default: 9 },
    { key: "strands", label: "Strands", uniform: "u_strands", min: 1, max: 3, step: 1, default: 1 },
    { key: "width", label: "Stroke", uniform: "u_width", min: 0.02, max: 0.3, step: 0.005, default: 0.11 },
    { key: "glow", label: "Glow", uniform: "u_glow", min: 0, max: 1, step: 0.01, default: 0.35 },
    { key: "speed", label: "Speed", uniform: "u_speed", min: 0, max: 3, step: 0.05, default: 0.7 },
  ],
  fragment: `
uniform float u_grid;
uniform float u_strands;
uniform float u_width;
uniform float u_glow;
uniform float u_speed;

void main() {
  vec2 uv = mouseWarp(uvCoord());
  vec2 so = seedOffset();
  float t = u_time * u_speed;

  vec2 p = (uv + 0.5) * u_grid;
  vec2 id = floor(p);
  vec2 f = fract(p);

  float h = hash21(id * 9.13 + so);
  if (h < 0.5) f.x = 1.0 - f.x; // mirror half the tiles

  // angle along whichever arc we're nearest: drives color flow
  vec2 rel0 = f;             // arc centered at (0,0)
  vec2 rel1 = f - 1.0;       // arc centered at (1,1)
  float d0 = abs(length(rel0) - 0.5);
  float d1 = abs(length(rel1) - 0.5);
  float d = min(d0, d1);
  vec2 rel = d0 < d1 ? rel0 : rel1;
  float ang = atan(rel.y, rel.x);

  // concentric strands: split the stroke into 1-3 parallel arcs
  int strands = int(u_strands + 0.5);
  float sw = u_width / u_strands;
  float ds = d;
  if (strands > 1) {
    float span = u_width * 1.6;
    ds = abs(mod(d + span * 0.5, span / float(strands)) - span / float(strands) * 0.5);
    ds = mix(d, ds, step(d, span * 0.5));
  }

  float aa = fwidth(ds) * 1.5;
  float line = smoothstep(sw * 0.5 + aa, sw * 0.5 - aa, ds);

  // hue slides along each arc and hops per cell so loops stay readable
  float flow = ang * 0.32 + hash21(id * 3.7 + so) * 0.4 - t * 0.08;
  vec3 tone = getColor(flow);

  vec3 ink = getColor(0.0) * 0.08;
  vec3 col = ink;
  col += tone * exp(-d / (u_width * 0.8 + 1e-5)) * u_glow * 0.6;
  col = mix(col, tone + 0.06, line);

  outColor = vec4(col, 1.0);
}
`,
};
