import type { GeneratorDef } from "./index";

// Low-frequency simplex noise warped by a second noise field — big soft
// flowing gradient blobs, the classic "aesthetic fluid" wallpaper look.
// Deliberately avoids multi-octave fbm inside the warp: stacked octaves
// multiply the effective gradient until the field decorrelates per-pixel.
export const fluid: GeneratorDef = {
  id: "fluid",
  name: "Fluid",
  tagline: "Flowing gradient blobs",
  category: "flow",
  params: [
    { key: "scale", label: "Scale", uniform: "u_scale", min: 0.3, max: 2.5, step: 0.05, default: 0.8 },
    { key: "warp", label: "Warp", uniform: "u_warp", min: 0, max: 3, step: 0.05, default: 1.0 },
    { key: "speed", label: "Speed", uniform: "u_speed", min: 0, max: 3, step: 0.05, default: 1.0 },
    { key: "contrast", label: "Contrast", uniform: "u_contrast", min: 0.3, max: 2.5, step: 0.05, default: 1.0 },
  ],
  fragment: `
uniform float u_scale;
uniform float u_warp;
uniform float u_speed;
uniform float u_contrast;

void main() {
  vec2 uv = mouseWarp(uvCoord());
  vec2 so = seedOffset() * 0.01;
  float t = u_time * u_speed * 0.1;
  vec2 p = uv * u_scale + so;

  vec2 q = vec2(
    snoise(p * 0.7 + t),
    snoise(p * 0.7 + vec2(3.7, 1.2) - t * 0.8)
  );
  float v  = snoise(p + u_warp * q);
  float v2 = snoise(p * 1.3 + u_warp * q.yx + vec2(4.2, 7.7) + t * 0.5);

  float tt = clamp(0.5 + (v * 0.5 + v2 * 0.15) * u_contrast, 0.0, 1.0);
  vec3 col = getColor(tt * 0.8 + t * 0.03);

  outColor = vec4(col, 1.0);
}
`,
};
