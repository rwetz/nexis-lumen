import type { GeneratorDef } from "./index";

// Kaleidoscopic infinite zoom: polar coordinates folded into mirror segments,
// radius mapped logarithmically so the tunnel repeats forever while u_time
// drives an endless dive. The "never-ending" one.
export const fractal: GeneratorDef = {
  id: "fractal",
  name: "Fractal",
  tagline: "Never-ending kaleido zoom",
  category: "fractal",
  params: [
    { key: "segments", label: "Segments", uniform: "u_segments", min: 1, max: 16, step: 1, default: 6 },
    { key: "zoom", label: "Zoom Speed", uniform: "u_zoom", min: -2, max: 2, step: 0.05, default: 0.5 },
    { key: "detail", label: "Detail", uniform: "u_detail", min: 0.5, max: 6, step: 0.1, default: 2.5 },
    { key: "twist", label: "Twist", uniform: "u_twist", min: -3, max: 3, step: 0.05, default: 0.8 },
  ],
  fragment: `
uniform float u_segments;
uniform float u_zoom;
uniform float u_detail;
uniform float u_twist;

void main() {
  vec2 uv = mouseWarp(uvCoord());
  vec2 so = seedOffset();
  float t = u_time;

  float r = length(uv) + 1e-4;
  float a = atan(uv.y, uv.x);

  // kaleidoscope fold
  float seg = max(floor(u_segments + 0.5), 1.0);
  float slice = 6.2831853 / seg;
  a = mod(a + t * 0.03, slice);
  a = abs(a - slice * 0.5);

  // log-polar space: zoom becomes translation -> seamless infinite dive
  float lr = log(r) * u_detail - t * u_zoom;
  a += u_twist * log(r) * 0.35;

  vec2 p = vec2(a * u_detail * 2.0, lr) + so;

  float v = fbm(p);
  float v2 = fbm(p * 2.3 + v * 2.0 + 5.7);

  vec3 col = getColor(v * 0.7 + v2 * 0.3 + lr * 0.06);

  // luminous core + edge falloff for depth
  col *= 0.65 + 0.6 * smoothstep(-1.0, 1.0, v2);
  col += getColor(0.5 + v2 * 0.2) * exp(-r * 3.5) * 0.6;
  col *= 1.0 - 0.35 * smoothstep(0.6, 1.2, r);

  outColor = vec4(col, 1.0);
}
`,
};
