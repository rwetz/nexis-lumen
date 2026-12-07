import type { GeneratorDef } from "./index";

// Northern-lights curtains: each band is a noise-displaced horizon with an
// exponential vertical glow, composited additively over a darkened base.
export const aurora: GeneratorDef = { // nexis-ok: no-rainbow the generator's name, not a text effect
  id: "aurora", // nexis-ok: no-rainbow the generator's name, not a text effect
  name: "Aurora", // nexis-ok: no-rainbow the generator's name, not a text effect
  tagline: "Drifting light curtains",
  category: "flow",
  params: [
    { key: "bands", label: "Bands", uniform: "u_bands", min: 1, max: 6, step: 1, default: 4 },
    { key: "frequency", label: "Frequency", uniform: "u_frequency", min: 0.3, max: 4, step: 0.05, default: 1.2 },
    { key: "glow", label: "Glow", uniform: "u_glow", min: 2, max: 20, step: 0.5, default: 7 },
    { key: "speed", label: "Speed", uniform: "u_speed", min: 0, max: 3, step: 0.05, default: 0.8 },
  ],
  fragment: `
uniform float u_bands;
uniform float u_frequency;
uniform float u_glow;
uniform float u_speed;

void main() {
  vec2 uv = mouseWarp(uvCoord());
  vec2 so = seedOffset() * 0.01;
  float t = u_time * u_speed * 0.25;

  int bands = int(u_bands + 0.5);
  float nB = max(float(bands) - 1.0, 1.0);

  // near-black night sky tinted by the deepest palette color
  vec3 col = getColor(0.0) * 0.12;
  // faint starscape shimmer
  col += 0.02 * hash21(floor(uv * 400.0) + so);

  for (int i = 0; i < 6; i++) {
    if (i >= bands) break;
    float fi = float(i);

    float center = (fi / nB - 0.5) * 0.6;
    center += 0.3 * snoise(vec2(uv.x * u_frequency + fi * 2.3 + so.x, t + fi * 7.7));
    center += 0.1 * snoise(vec2(uv.x * u_frequency * 2.6 - fi, t * 1.7 + fi * 3.1));

    float d = uv.y - center;
    // curtains hang downward: soft above the crest, long falloff below
    float fall = d > 0.0 ? u_glow * 2.5 : u_glow;
    float glow = exp(-abs(d) * fall);

    // vertical shimmer along the curtain
    glow *= 0.55 + 0.45 * snoise(vec2(uv.x * 6.0 + fi * 11.0 + so.y, t * 2.0));

    col += getColor(fi * 0.8 / nB * 0.7 + 0.15 + t * 0.02) * glow * 0.85;
  }

  outColor = vec4(col, 1.0);
}
`,
};
