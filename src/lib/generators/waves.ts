import type { GeneratorDef } from "./index";

// Stacked flowing ribbons: each layer is a noise-displaced horizon line,
// filled downward and blended front-to-back like layered silk.
export const waves: GeneratorDef = {
  id: "waves",
  name: "Waves",
  tagline: "Layered flowing ribbons",
  category: "flow",
  params: [
    { key: "layers", label: "Layers", uniform: "u_layers", min: 2, max: 8, step: 1, default: 6 },
    { key: "amplitude", label: "Amplitude", uniform: "u_amplitude", min: 0.02, max: 0.5, step: 0.01, default: 0.18 },
    { key: "frequency", label: "Frequency", uniform: "u_frequency", min: 0.5, max: 6, step: 0.1, default: 2.2 },
    { key: "speed", label: "Speed", uniform: "u_speed", min: 0, max: 3, step: 0.05, default: 0.7 },
    { key: "softness", label: "Softness", uniform: "u_softness", min: 0.001, max: 0.25, step: 0.001, default: 0.02 },
  ],
  fragment: `
uniform float u_layers;
uniform float u_amplitude;
uniform float u_frequency;
uniform float u_speed;
uniform float u_softness;

void main() {
  vec2 uv = mouseWarp(uvCoord());
  float t = u_time * u_speed * 0.4;
  vec2 so = seedOffset();

  int layers = int(u_layers + 0.5);
  float nL = max(float(layers) - 1.0, 1.0);

  // background: deepest palette tone, slightly shaded by noise
  vec3 col = getColor(0.0) * (0.92 + 0.08 * snoise(uv * 2.0 + so));

  for (int i = 0; i < 8; i++) {
    if (i >= layers) break;
    float fi = float(i) / nL;

    float phase = fi * 6.31 + so.x;
    float y = mix(0.55, -0.55, fi);
    y += u_amplitude * snoise(vec2(uv.x * u_frequency + phase, t + fi * 4.7));
    y += u_amplitude * 0.4 * snoise(vec2(uv.x * u_frequency * 2.7 - phase, t * 1.6 + fi * 9.3));

    float d = uv.y - y;
    float edge = smoothstep(u_softness, -u_softness, d);

    vec3 layerCol = getColor(fi * 0.85 + 0.12 + t * 0.02);
    // subtle shading just below each crest for depth
    layerCol *= 1.0 - 0.25 * smoothstep(0.0, -0.15, d) * (1.0 - smoothstep(-0.15, -0.4, d));

    col = mix(col, layerCol, edge);
  }

  outColor = vec4(col, 1.0);
}
`,
};
