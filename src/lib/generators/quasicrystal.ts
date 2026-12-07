import type { GeneratorDef } from "./index";

// Quasicrystal: a sum of N plane waves at angles kπ/N. For N not divisible
// by 2 or 3 the pattern has N-fold symmetry but never repeats: the classic
// non-periodic diffraction look (Penrose tilings are the N=5 cousin).
export const quasicrystal: GeneratorDef = {
  id: "quasi",
  name: "Quasicrystal",
  tagline: "Non-periodic symmetry",
  category: "tiling",
  params: [
    { key: "sym", label: "Symmetry", uniform: "u_sym", min: 5, max: 12, step: 1, default: 7 },
    { key: "freq", label: "Frequency", uniform: "u_freq", min: 10, max: 120, step: 1, default: 48 },
    { key: "contrast", label: "Contrast", uniform: "u_contrast", min: 0.3, max: 4, step: 0.05, default: 2 },
    { key: "speed", label: "Speed", uniform: "u_speed", min: 0, max: 3, step: 0.05, default: 0.6 },
  ],
  fragment: `
uniform float u_sym;
uniform float u_freq;
uniform float u_contrast;
uniform float u_speed;

void main() {
  vec2 uv = mouseWarp(uvCoord());
  vec2 so = seedOffset() * 0.03;
  float t = u_time * u_speed * 0.5;

  vec2 p = uv + so;
  int n = int(u_sym + 0.5);
  float nf = float(n);

  float v = 0.0;
  for (int i = 0; i < 12; i++) {
    if (i >= n) break;
    float ang = 3.14159265 * float(i) / nf;
    vec2 dir = vec2(cos(ang), sin(ang));
    float phase = dot(p, dir) * u_freq;
    // fade waves whose fringes drop below pixel size to avoid aliasing
    float att = smoothstep(2.5, 0.8, fwidth(phase));
    // all waves share one phase: that's what makes the N-fold rosettes
    v += cos(phase + t) * att;
  }
  v /= sqrt(nf); // RMS-normalize so contrast holds at any symmetry

  float s = clamp(v * u_contrast * 0.5 + 0.5, 0.0, 1.0);
  vec3 col = getColor(s * 0.6 + t * 0.01);
  col *= 0.35 + 0.85 * s;

  // sparkle at constructive-interference peaks
  float peak = smoothstep(0.75, 1.0, s);
  col += (getColor(s + 0.5) + 0.3) * peak * peak * 0.6;

  outColor = vec4(col, 1.0);
}
`,
};
