import type { GeneratorDef } from "./index";

// Triply periodic minimal surface slice: the canvas is a plane sweeping
// through 3D along z = time, showing the level sets of the gyroid
// (sin x cos y + sin y cos z + sin z cos x) — morphable into the Schwarz P
// surface (cos x + cos y + cos z). Elevation bands + a glowing zero line.
export const gyroid: GeneratorDef = {
  id: "gyroid",
  name: "Gyroid",
  tagline: "Minimal surface slice",
  category: "structure",
  params: [
    { key: "scale", label: "Scale", uniform: "u_scale", min: 2, max: 24, step: 0.5, default: 9 },
    { key: "morph", label: "Gyroid ↔ P", uniform: "u_morph", min: 0, max: 1, step: 0.01, default: 0 },
    { key: "levels", label: "Levels", uniform: "u_levels", min: 2, max: 16, step: 1, default: 7 },
    { key: "glow", label: "Edge Glow", uniform: "u_glow", min: 0, max: 1, step: 0.01, default: 0.6 },
    { key: "speed", label: "Speed", uniform: "u_speed", min: 0, max: 3, step: 0.05, default: 0.6 },
  ],
  fragment: `
uniform float u_scale;
uniform float u_morph;
uniform float u_levels;
uniform float u_glow;
uniform float u_speed;

void main() {
  vec2 uv = mouseWarp(uvCoord());
  vec2 so = seedOffset() * 0.1;
  float t = u_time * u_speed * 0.3;

  vec3 q = vec3(uv * u_scale + so, t + u_seed * 0.01);
  // tilt the slice slightly so structure reads as 3D, not wallpaper-flat
  q.z += 0.35 * (uv.x + uv.y) * u_scale * 0.2;

  float gy = (sin(q.x) * cos(q.y) + sin(q.y) * cos(q.z) + sin(q.z) * cos(q.x)) / 1.5;
  float sp = (cos(q.x) + cos(q.y) + cos(q.z)) / 3.0;
  float f = mix(gy, sp, u_morph); // ~[-1, 1]

  // banded elevation shading
  float h = clamp(f * 0.5 + 0.5, 0.0, 0.999);
  float lv = h * u_levels;
  float band = floor(lv);
  vec3 col = getColor(band / u_levels + t * 0.05);
  col *= 0.55 + 0.45 * (band / max(u_levels - 1.0, 1.0));

  // dark iso-lines between bands
  float fb = fract(lv);
  float aaB = fwidth(lv) * 1.5;
  float isoline = smoothstep(0.10 + aaB, 0.10 - aaB, fb)
                + smoothstep(0.90 - aaB, 0.90 + aaB, fb);
  col *= 1.0 - 0.5 * isoline;

  // luminous surface (f = 0) crossing
  float d = abs(f);
  float aa = fwidth(f) * 1.5;
  float edge = smoothstep(0.04 + aa, 0.04 - aa, d);
  vec3 hot = getColor(0.85 + t * 0.05) + 0.25;
  col += hot * exp(-d * 9.0) * u_glow * 0.5;
  col = mix(col, hot, edge * u_glow);

  outColor = vec4(col, 1.0);
}
`,
};
