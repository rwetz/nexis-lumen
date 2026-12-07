import type { GeneratorDef } from "./index";

// Wave interference: point sources drift slowly around the canvas, each
// radiating sinusoidal wavefronts; the summed field is shaded with optional
// contour quantization so the interference lattice reads crisply.
export const interference: GeneratorDef = {
  id: "interference",
  name: "Interference",
  tagline: "Colliding wavefronts",
  category: "harmonics",
  params: [
    { key: "sources", label: "Sources", uniform: "u_sources", min: 2, max: 8, step: 1, default: 4 },
    { key: "freq", label: "Frequency", uniform: "u_freq", min: 8, max: 90, step: 1, default: 32 },
    { key: "bands", label: "Bands", uniform: "u_bands", min: 0, max: 16, step: 1, default: 0 },
    { key: "drift", label: "Drift", uniform: "u_drift", min: 0, max: 0.5, step: 0.01, default: 0.25 },
    { key: "speed", label: "Speed", uniform: "u_speed", min: 0, max: 3, step: 0.05, default: 0.8 },
  ],
  fragment: `
uniform float u_sources;
uniform float u_freq;
uniform float u_bands;
uniform float u_drift;
uniform float u_speed;

void main() {
  vec2 uv = mouseWarp(uvCoord());
  float t = u_time * u_speed;
  float sd = hash11(u_seed) * 100.0;

  int n = int(u_sources + 0.5);
  float nf = float(n);

  float v = 0.0;
  for (int i = 0; i < 8; i++) {
    if (i >= n) break;
    float fi = float(i) + sd;
    float h = hash11(fi * 3.77);
    // each source orbits its home position at its own pace
    vec2 home = (hash22(vec2(fi, fi * 1.61)) - 0.5) * 0.8;
    vec2 c = home + u_drift * vec2(
      sin(t * (0.12 + h * 0.2) + h * 6.28),
      cos(t * (0.09 + h * 0.17) + h * 12.6)
    );
    float phase = length(uv - c) * u_freq - t * 2.0;
    float att = smoothstep(2.8, 1.0, fwidth(phase));
    v += sin(phase) * att;
  }
  v /= nf;
  float s = clamp(v * 0.5 + 0.5, 0.0, 0.999);

  vec3 col;
  if (u_bands > 1.5) {
    // quantized contour shading
    float lv = s * u_bands;
    float band = floor(lv);
    col = getColor(band / u_bands + t * 0.01);
    col *= 0.45 + 0.55 * (band / max(u_bands - 1.0, 1.0));
    float fb = fract(lv);
    float aa = fwidth(lv) * 1.5;
    float iso = smoothstep(0.08 + aa, 0.08 - aa, fb);
    col *= 1.0 - 0.55 * iso;
  } else {
    col = getColor(s * 0.55 + t * 0.01);
    col *= 0.3 + 0.9 * s;
  }

  // crests sparkle
  col += (getColor(s + 0.5) + 0.25) * pow(s, 6.0) * 0.5;

  outColor = vec4(col, 1.0);
}
`,
};
