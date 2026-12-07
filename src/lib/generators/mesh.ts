import type { GeneratorDef } from "./index";

// Mesh gradient: a handful of colored spots drift slowly around the canvas;
// each pixel is the gaussian-weighted blend of every spot's color.
export const mesh: GeneratorDef = {
  id: "mesh",
  name: "Mesh",
  tagline: "Soft mesh gradients",
  category: "flow",
  params: [
    { key: "points", label: "Points", uniform: "u_points", min: 3, max: 8, step: 1, default: 5 },
    { key: "blend", label: "Blend", uniform: "u_blend", min: 0.05, max: 0.8, step: 0.01, default: 0.25 },
    { key: "drift", label: "Drift", uniform: "u_drift", min: 0, max: 0.6, step: 0.01, default: 0.22 },
    { key: "speed", label: "Speed", uniform: "u_speed", min: 0, max: 3, step: 0.05, default: 0.8 },
  ],
  fragment: `
uniform float u_points;
uniform float u_blend;
uniform float u_drift;
uniform float u_speed;

void main() {
  vec2 uv = mouseWarp(uvCoord());
  vec2 so = seedOffset();
  float t = u_time * u_speed * 0.15;

  int points = int(u_points + 0.5);
  float nP = float(points);

  vec3 acc = vec3(0.0);
  float wsum = 0.0;

  for (int i = 0; i < 8; i++) {
    if (i >= points) break;
    float fi = float(i);

    vec2 h = hash22(vec2(fi * 12.9898, fi * 78.233) + so);
    vec2 pos = (h - 0.5) * 1.15;
    pos += u_drift * vec2(
      snoise(vec2(t + fi * 3.7, h.x * 40.0)),
      snoise(vec2(h.y * 40.0, t * 0.85 - fi * 5.1))
    );

    vec2 d = uv - pos;
    float w = exp(-dot(d, d) / (u_blend * u_blend));

    acc += getColor(fi / nP * 0.9 + t * 0.02) * w;
    wsum += w;
  }

  // wsum can approach zero far from every spot; fade to the first color
  vec3 col = mix(getColor(0.0) * 0.9, acc / max(wsum, 1e-4), smoothstep(0.0, 0.02, wsum));

  outColor = vec4(col, 1.0);
}
`,
};
