import type { GeneratorDef } from "./index";

// Topographic contours: a slowly flowing fbm heightfield quantized into
// palette-colored elevation bands, with dark iso-lines between levels.
export const contour: GeneratorDef = {
  id: "contour",
  name: "Contour",
  tagline: "Topographic noise lines",
  category: "flow",
  params: [
    { key: "scale", label: "Scale", uniform: "u_scale", min: 0.5, max: 5, step: 0.05, default: 1.6 },
    { key: "levels", label: "Levels", uniform: "u_levels", min: 3, max: 24, step: 1, default: 10 },
    { key: "thickness", label: "Line Width", uniform: "u_thickness", min: 0, max: 0.25, step: 0.005, default: 0.06 },
    { key: "speed", label: "Speed", uniform: "u_speed", min: 0, max: 3, step: 0.05, default: 0.6 },
  ],
  fragment: `
uniform float u_scale;
uniform float u_levels;
uniform float u_thickness;
uniform float u_speed;

void main() {
  vec2 uv = mouseWarp(uvCoord());
  vec2 so = seedOffset() * 0.01;
  float t = u_time * u_speed * 0.1;

  vec2 p = uv * u_scale + so;
  float h = fbm(p + vec2(t * 0.6, -t * 0.4)) * 0.5 + 0.5;
  h = clamp(h, 0.0, 0.999);

  float lv = h * u_levels;
  float band = floor(lv);

  vec3 col = getColor(band / u_levels * 0.9 + t * 0.05);
  // gentle shading within each band for depth
  col *= 0.9 + 0.1 * fract(lv);

  // iso-line at each integer level, AA'd against the heightfield gradient
  float dLine = abs(fract(lv + 0.5) - 0.5);
  float aa = fwidth(lv);
  float line = 1.0 - smoothstep(u_thickness, u_thickness + aa * 1.5, dLine);

  vec3 ink = getColor(0.0) * 0.2;
  outColor = vec4(mix(col, ink, line * step(0.001, u_thickness)), 1.0);
}
`,
};
