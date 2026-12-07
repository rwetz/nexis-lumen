import type { GeneratorDef } from "./index";

// Kaleidoscopic IFS: space is recursively folded (abs + rotate + scale) before
// sampling a flowing fbm field quantized into contour-style elevation bands , 
// Contour's look, refracted through a recursive mirror.
export const kaleido: GeneratorDef = {
  id: "kaleido",
  name: "Kaleido",
  tagline: "Recursive fold contours",
  category: "recursion",
  params: [
    { key: "iters", label: "Folds", uniform: "u_iters", min: 1, max: 9, step: 1, default: 5 },
    { key: "scale", label: "Scale", uniform: "u_scale", min: 0.5, max: 4, step: 0.05, default: 1.4 },
    { key: "angle", label: "Angle", uniform: "u_angle", min: 0, max: 3.14, step: 0.01, default: 1.05 },
    { key: "levels", label: "Levels", uniform: "u_levels", min: 3, max: 24, step: 1, default: 12 },
    { key: "speed", label: "Speed", uniform: "u_speed", min: 0, max: 3, step: 0.05, default: 0.6 },
  ],
  fragment: `
uniform float u_iters;
uniform float u_scale;
uniform float u_angle;
uniform float u_levels;
uniform float u_speed;

void main() {
  vec2 uv = mouseWarp(uvCoord());
  vec2 so = seedOffset() * 0.01;
  float t = u_time * u_speed * 0.1;

  vec2 p = uv * u_scale;
  float ang = u_angle + t * 0.15;
  float ca = cos(ang), sa = sin(ang);
  mat2 R = mat2(ca, -sa, sa, ca);

  // kaleidoscopic IFS: fold, shift, rotate: recursion in closed form
  float trap = 1.0;
  for (int i = 0; i < 9; i++) {
    if (float(i) >= u_iters - 0.5) break;
    p = abs(p) * 1.32 - vec2(0.62, 0.4);
    p = R * p;
    trap = min(trap, dot(p, p)); // orbit trap for fold-seam highlights
  }

  float h = fbm(p * 0.7 + so + vec2(t * 0.6, -t * 0.4)) * 0.5 + 0.5;
  h = clamp(h, 0.0, 0.999);

  float lv = h * u_levels;
  vec3 col = getColor(floor(lv) / u_levels * 0.9 + t * 0.05);
  col *= 0.88 + 0.12 * fract(lv);

  // crystalline glow along the fold seams
  col += getColor(0.6 + t * 0.05) * exp(-trap * 3.0) * 0.25;

  // iso-line at each integer level, AA'd against the field gradient
  float dLine = abs(fract(lv + 0.5) - 0.5);
  float aa = fwidth(lv);
  float line = 1.0 - smoothstep(0.05, 0.05 + aa * 1.5, dLine);
  vec3 ink = getColor(0.0) * 0.2;

  outColor = vec4(mix(col, ink, line), 1.0);
}
`,
};
