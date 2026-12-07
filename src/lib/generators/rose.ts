import type { GeneratorDef } from "./index";

// Polar harmonics: layered rose curves r = R·|cos(kθ + φ)|, each layer with
// its own frequency, radius and slow rotation. Distance is approximated in
// the radial direction, which is plenty for glowing line work.
export const rose: GeneratorDef = {
  id: "rose",
  name: "Rose",
  tagline: "Polar harmonic curves",
  category: "harmonics",
  params: [
    { key: "petals", label: "Petals", uniform: "u_petals", min: 2, max: 9, step: 1, default: 5 },
    { key: "layers", label: "Layers", uniform: "u_layers", min: 1, max: 5, step: 1, default: 3 },
    { key: "width", label: "Line Width", uniform: "u_width", min: 0.002, max: 0.05, step: 0.001, default: 0.012 },
    { key: "morph", label: "Morph", uniform: "u_morph", min: 0, max: 1, step: 0.01, default: 0.25 },
    { key: "speed", label: "Speed", uniform: "u_speed", min: 0, max: 3, step: 0.05, default: 0.6 },
  ],
  fragment: `
uniform float u_petals;
uniform float u_layers;
uniform float u_width;
uniform float u_morph;
uniform float u_speed;

void main() {
  vec2 uv = mouseWarp(uvCoord());
  float t = u_time * u_speed * 0.2;
  float sd = hash11(u_seed) * 6.2831;

  float r = length(uv) / 0.47;
  float a = atan(uv.y, uv.x);

  int layers = int(u_layers + 0.5);
  float k0 = floor(u_petals + 0.5);

  vec3 ink = getColor(0.0) * 0.06;
  vec3 col = ink;

  for (int i = 0; i < 5; i++) {
    if (i >= layers) break;
    float fi = float(i);
    // petal count morphs continuously when Morph > 0: petals bloom and fold
    float k = k0 + fi + u_morph * sin(t * (0.7 + fi * 0.13) + sd + fi * 2.0);
    float phase = t * (0.5 + fi * 0.21) + fi * 1.3 + sd;
    float R = 0.95 - fi * (0.75 / max(u_layers, 1.0));
    float target = R * abs(cos(k * a + phase));

    float d = abs(r - target);
    float aa = fwidth(d) * 1.5;
    float line = smoothstep(u_width + aa, u_width - aa, d);
    float glow = exp(-d / (u_width * 8.0 + 1e-5));

    vec3 tone = getColor(fi / max(u_layers, 1.0) * 0.7 + t * 0.15);
    col += tone * glow * 0.22;
    col = mix(col, tone + 0.1, line * 0.9);
  }

  // faint center bloom
  col += getColor(t * 0.15) * exp(-r * 4.0) * 0.25;

  outColor = vec4(col, 1.0);
}
`,
};
