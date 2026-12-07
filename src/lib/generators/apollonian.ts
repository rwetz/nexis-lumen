import type { GeneratorDef } from "./index";

// Apollonian gasket via iterated circle inversion: fold space into a unit
// cell, then repeatedly invert through the unit circle while tracking the
// accumulated conformal scale. Lines in the final space are tangent-circle
// families in the original one; |p.y|/scale is a true distance estimate.
export const apollonian: GeneratorDef = {
  id: "apollonian",
  name: "Apollonian",
  tagline: "Tangent circle gasket",
  category: "fractal",
  params: [
    { key: "iters", label: "Depth", uniform: "u_iters", min: 3, max: 9, step: 1, default: 7 },
    { key: "zoom", label: "Zoom", uniform: "u_zoom", min: 0.5, max: 3, step: 0.05, default: 1.2 },
    { key: "shape", label: "Shape", uniform: "u_shape", min: 0.9, max: 1.5, step: 0.005, default: 1.1 },
    { key: "width", label: "Line Width", uniform: "u_width", min: 0.001, max: 0.02, step: 0.0005, default: 0.004 },
    { key: "speed", label: "Speed", uniform: "u_speed", min: 0, max: 3, step: 0.05, default: 0.6 },
  ],
  fragment: `
uniform float u_iters;
uniform float u_zoom;
uniform float u_shape;
uniform float u_width;
uniform float u_speed;

void main() {
  vec2 uv = mouseWarp(uvCoord());
  vec2 so = seedOffset();
  float t = u_time * u_speed * 0.1;

  vec2 p = uv * u_zoom * 2.0;
  p += vec2(sin(t * 0.7 + so.x), cos(t * 0.53 + so.y)) * 0.3;

  // gentle breathing of the inversion strength keeps the gasket alive
  float m = u_shape + 0.04 * sin(t * 2.0 + u_seed);

  float s = 1.0;    // accumulated |d(inversion)/dp|
  float trap = 0.0; // orbit trap for coloring
  int iters = int(u_iters + 0.5);
  for (int i = 0; i < 9; i++) {
    if (i >= iters) break;
    p = 2.0 * fract(0.5 * p + 0.5) - 1.0; // fold into [-1,1]^2
    float r2 = max(dot(p, p), 1e-6);
    float k = m / r2;
    p *= k;
    s *= k;
    trap += exp(-r2 * 2.5);
  }

  // distance to the y=0 line family = tangent circles in screen space
  float d = 0.25 * abs(p.y) / s;

  float aa = fwidth(d) * 1.5;
  float line = smoothstep(u_width + aa, u_width - aa, d);
  float glow = exp(-d / (u_width * 14.0 + 1e-5));

  vec3 ink = getColor(0.0) * 0.06;
  vec3 tone = getColor(trap * 0.12 + t * 0.3 + length(uv) * 0.15);
  vec3 col = ink;
  col += tone * glow * 0.35;
  col = mix(col, tone * 1.25 + 0.08, line);

  outColor = vec4(col, 1.0);
}
`,
};
