import type { GeneratorDef } from "./index";

// Spirograph: a hypotrochoid traced by a pen at offset `pen` inside a rolling
// circle. The curve is sampled as a polyline (160 segments) and rendered by
// min-distance with glow — long-exposure light painting. Ratio and pen drift
// almost imperceptibly, so the figure keeps re-lacing itself.
export const spiro: GeneratorDef = {
  id: "spiro",
  name: "Spiro",
  tagline: "Hypotrochoid light trace",
  category: "harmonics",
  params: [
    { key: "ratio", label: "Ratio", uniform: "u_ratio", min: 1.5, max: 8, step: 0.05, default: 2.55 },
    { key: "pen", label: "Pen Offset", uniform: "u_pen", min: 0.1, max: 2, step: 0.02, default: 0.8 },
    { key: "turns", label: "Turns", uniform: "u_turns", min: 1, max: 12, step: 1, default: 7 },
    { key: "width", label: "Line Width", uniform: "u_width", min: 0.001, max: 0.02, step: 0.0005, default: 0.004 },
    { key: "speed", label: "Speed", uniform: "u_speed", min: 0, max: 3, step: 0.05, default: 0.5 },
  ],
  fragment: `
uniform float u_ratio;
uniform float u_pen;
uniform float u_turns;
uniform float u_width;
uniform float u_speed;

const int SAMPLES = 160;

vec2 hypotrochoid(float s, float rr, float pen) {
  // R = 1, rolling radius rr, pen offset pen*rr
  float q = (1.0 - rr) / rr;
  return (1.0 - rr) * vec2(cos(s), sin(s))
       + pen * rr * vec2(cos(q * s), -sin(q * s));
}

void main() {
  vec2 uv = mouseWarp(uvCoord());
  float t = u_time * u_speed;
  float sd = hash11(u_seed) * 6.2831;

  // drift the geometry very slowly so the lace keeps evolving
  float rr = 1.0 / (u_ratio + 0.12 * sin(t * 0.05 + sd));
  float pen = u_pen * (1.0 + 0.1 * sin(t * 0.073 + sd * 2.0));

  // normalize the figure to fit the view
  float ext = (1.0 - rr) + pen * rr;
  float fit = 0.44 / max(ext, 1e-4);

  float span = u_turns * 6.2831853;
  float rot = t * 0.03 + sd;
  float ca = cos(rot), sa = sin(rot);
  mat2 rm = mat2(ca, -sa, sa, ca);

  float d = 1e5;
  float smin = 0.0; // curve parameter at the nearest segment, for coloring
  vec2 prev = rm * (hypotrochoid(0.0, rr, pen) * fit);
  for (int i = 1; i <= SAMPLES; i++) {
    float s = span * float(i) / float(SAMPLES);
    vec2 cur = rm * (hypotrochoid(s, rr, pen) * fit);
    // distance to segment prev-cur
    vec2 ab = cur - prev;
    float h = clamp(dot(uv - prev, ab) / max(dot(ab, ab), 1e-8), 0.0, 1.0);
    float dd = length(uv - prev - ab * h);
    if (dd < d) { d = dd; smin = s; }
    prev = cur;
  }

  float aa = fwidth(d) * 1.5;
  float line = smoothstep(u_width + aa, u_width - aa, d);
  float glow = exp(-d / (u_width * 16.0 + 1e-5));

  vec3 ink = getColor(0.0) * 0.05;
  vec3 tone = getColor(smin * 0.04 + t * 0.02);

  vec3 col = ink;
  col += tone * glow * 0.4;
  col = mix(col, tone + 0.15, line);

  outColor = vec4(col, 1.0);
}
`,
};
