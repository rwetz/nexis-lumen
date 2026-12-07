import type { GeneratorDef } from "./index";

// Moiré interference: two or three concentric ring fields whose centers
// drift slowly on Lissajous paths; multiplying the fields makes the beat
// pattern. Fringes finer than a pixel are faded out to keep exports clean.
export const moire: GeneratorDef = {
  id: "moire",
  name: "Moiré",
  tagline: "Ring interference beats",
  category: "harmonics",
  params: [
    { key: "rings", label: "Ring Fields", uniform: "u_rings", min: 2, max: 3, step: 1, default: 2 },
    { key: "freq", label: "Frequency", uniform: "u_freq", min: 20, max: 240, step: 1, default: 90 },
    { key: "sep", label: "Separation", uniform: "u_sep", min: 0, max: 0.4, step: 0.005, default: 0.12 },
    { key: "soft", label: "Softness", uniform: "u_soft", min: 0, max: 1, step: 0.01, default: 0.35 },
    { key: "speed", label: "Speed", uniform: "u_speed", min: 0, max: 3, step: 0.05, default: 0.5 },
  ],
  fragment: `
uniform float u_rings;
uniform float u_freq;
uniform float u_sep;
uniform float u_soft;
uniform float u_speed;

void main() {
  vec2 uv = mouseWarp(uvCoord());
  float t = u_time * u_speed * 0.15;
  float sd = hash11(u_seed) * 6.2831;

  int n = int(u_rings + 0.5);
  float v = 1.0;
  for (int i = 0; i < 3; i++) {
    if (i >= n) break;
    float fi = float(i);
    // slow lissajous drift, different for every center
    vec2 c = u_sep * vec2(
      sin(t * (0.9 + fi * 0.31) + sd + fi * 2.1),
      cos(t * (0.7 + fi * 0.23) + sd * 1.7 + fi * 4.3)
    );
    float phase = length(uv - c) * u_freq;
    float att = smoothstep(2.8, 1.0, fwidth(phase)); // anti-alias fade
    float ring = cos(phase) * att;
    v *= mix(ring, ring * 0.5 + 0.5, u_soft) * 2.0 - (1.0 - u_soft);
  }
  v = clamp(v * 0.5 + 0.5, 0.0, 1.0);

  vec3 dark = getColor(0.0) * 0.10;
  vec3 lit = getColor(v * 0.35 + length(uv) * 0.3 + t * 0.1);
  vec3 col = mix(dark, lit, v);

  outColor = vec4(col, 1.0);
}
`,
};
