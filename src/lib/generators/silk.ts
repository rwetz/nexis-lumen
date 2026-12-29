import type { GeneratorDef } from "./index";

// Silk: smooth folds of light cloth, made by pushing space through a few
// layers of sines, with a pearly highlight on the ridges.
export const silk: GeneratorDef = {
  id: "silk",
  name: "Silk",
  tagline: "Iridescent folds",
  params: [
    { key: "scale", label: "Scale", uniform: "u_scale", min: 0.5, max: 6, step: 0.05, default: 2.4 },
    { key: "folds", label: "Folds", uniform: "u_folds", min: 0, max: 2, step: 0.01, default: 1 },
    { key: "sheen", label: "Sheen", uniform: "u_sheen", min: 0, max: 2, step: 0.01, default: 0.8 },
    { key: "speed", label: "Speed", uniform: "u_speed", min: 0, max: 3, step: 0.05, default: 0.5 },
  ],
  fragment: `
uniform float u_scale;
uniform float u_folds;
uniform float u_sheen;
uniform float u_speed;

void main() {
  vec2 uv = uvCoord();
  float t = u_time * u_speed * 0.5;
  vec2 p = uv * u_scale + seedOffset() * 0.01;
  for (int i = 1; i < 7; i++) {
    float fi = float(i);
    p += u_folds * vec2(0.55 / fi * sin(fi * p.y + t + 0.3 * fi), 0.55 / fi * cos(fi * p.x + t * 0.8 + 0.5 * fi));
  }
  float a = 0.5 + 0.5 * sin(p.x + p.y);
  float b = 0.5 + 0.5 * cos(p.x * 0.7 - p.y * 1.3);
  vec3 col = mix(getColor(a * 0.5 + t * 0.02), getColor(b * 0.5 + 0.5), 0.5);
  col = mix(col, vec3(1.0), 0.18);
  col += u_sheen * pow(a * b, 3.0) * 0.9;
  outColor = vec4(finish(col, uv * 0.6), 1.0);
}
`,
};
