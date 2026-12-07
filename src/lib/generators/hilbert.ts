import type { GeneratorDef } from "./index";

// Hilbert space-filling curve. Per pixel we descend the quadtree applying the
// classic xy2d quadrant transform (flip + swap), so the final cell always
// holds a canonically-oriented copy of the curve; drawing one U-motif whose
// legs run to the entry/exit corners then yields a fully connected curve
// (adjacent cells' corner legs meet on their shared boundary). The quadrant
// index accumulated on the way down is the position along the curve, which
// drives color flow and a traveling pulse. The square is mirror-tiled to
// cover non-square screens seamlessly.
export const hilbert: GeneratorDef = {
  id: "hilbert",
  name: "Hilbert",
  tagline: "Space-filling curve",
  category: "recursion",
  params: [
    { key: "order", label: "Order", uniform: "u_order", min: 2, max: 7, step: 1, default: 5 },
    { key: "width", label: "Line Width", uniform: "u_width", min: 0.04, max: 0.45, step: 0.005, default: 0.18 },
    { key: "flow", label: "Color Flow", uniform: "u_flow", min: 0, max: 8, step: 0.1, default: 3 },
    { key: "glow", label: "Glow", uniform: "u_glow", min: 0, max: 1, step: 0.01, default: 0.4 },
    { key: "speed", label: "Speed", uniform: "u_speed", min: 0, max: 3, step: 0.05, default: 0.7 },
  ],
  fragment: `
uniform float u_order;
uniform float u_width;
uniform float u_flow;
uniform float u_glow;
uniform float u_speed;

float segDist(vec2 p, vec2 a, vec2 b) {
  vec2 ab = b - a;
  float h = clamp(dot(p - a, ab) / dot(ab, ab), 0.0, 1.0);
  return length(p - a - ab * h);
}

void main() {
  vec2 uv = mouseWarp(uvCoord());
  float t = u_time * u_speed;

  // mirror-repeat the unit square across the whole canvas
  vec2 q = uv * 1.1 + 0.5;
  q = abs(fract(q * 0.5) * 2.0 - 1.0);

  float order = floor(u_order + 0.5);
  int iord = int(order);

  vec2 p = q;
  float idx = 0.0; // Hilbert index of the final cell
  for (int i = 0; i < 7; i++) {
    if (i >= iord) break;
    p *= 2.0;
    vec2 b = clamp(floor(p), 0.0, 1.0);
    p -= b;
    if (b.y < 0.5) {
      if (b.x > 0.5) p = 1.0 - p;
      p = p.yx;
    }
    // quadrant visit order: (0,0) (0,1) (1,1) (1,0)
    idx = idx * 4.0 + 3.0 * b.x + b.y - 2.0 * b.x * b.y;
  }

  // canonical motif: U through the child centers + legs to entry/exit corners
  float d = segDist(p, vec2(0.0, 0.0), vec2(0.25, 0.25));
  d = min(d, segDist(p, vec2(0.25, 0.25), vec2(0.25, 0.75)));
  d = min(d, segDist(p, vec2(0.25, 0.75), vec2(0.75, 0.75)));
  d = min(d, segDist(p, vec2(0.75, 0.75), vec2(0.75, 0.25)));
  d = min(d, segDist(p, vec2(0.75, 0.25), vec2(1.0, 0.0)));

  float cells = exp2(order);
  d /= cells; // back to screen units

  float w = u_width * 0.5 / cells;
  float aa = fwidth(d) * 1.5;
  float line = smoothstep(w + aa, w - aa, d);

  // position along the curve in [0,1)
  float s = idx / exp2(2.0 * order);

  vec3 ink = getColor(0.0) * 0.07;
  vec3 tone = getColor(s * u_flow - t * 0.05);

  // a bright pulse traveling down the curve
  float pulse = smoothstep(0.12, 0.0, fract(s - t * 0.06));
  tone += (getColor(s * u_flow + 0.5) + 0.4) * pulse * 0.8;

  vec3 col = ink;
  col += tone * exp(-d / (w * 6.0 + 1e-6)) * u_glow * 0.5;
  col = mix(col, tone, line);

  outColor = vec4(col, 1.0);
}
`,
};
