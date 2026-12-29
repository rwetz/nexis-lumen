import type { GeneratorDef } from "./index";

// Veil: a dark field lit from above by slow, domain-warped light. Most of the
// frame stays near black; the palette shows only where the light gathers.
export const veil: GeneratorDef = {
  id: "veil",
  name: "Veil",
  tagline: "Dark flowing light",
  params: [
    { key: "scale", label: "Scale", uniform: "u_scale", min: 0.5, max: 4, step: 0.05, default: 1.2 },
    { key: "flow", label: "Flow", uniform: "u_flow", min: 0, max: 3, step: 0.05, default: 1.4 },
    { key: "bright", label: "Brightness", uniform: "u_bright", min: 0.2, max: 3, step: 0.05, default: 1.2 },
    { key: "speed", label: "Speed", uniform: "u_speed", min: 0, max: 3, step: 0.05, default: 0.6 },
  ],
  fragment: `
uniform float u_scale;
uniform float u_flow;
uniform float u_bright;
uniform float u_speed;

void main() {
  vec2 uv = uvCoord();
  float t = u_time * u_speed;
  vec2 so = seedOffset() * 0.02;
  vec2 p = uv * u_scale + so;

  // two octaves only: more detail turns the veil into marble
  vec2 q = vec2(snoise(p * 0.7 + vec2(0.0, t * 0.08)), snoise(p * 0.7 + vec2(5.2, 1.3) - t * 0.06));
  float f = snoise(p * 0.8 + u_flow * q) * 0.7 + snoise(p * 1.6 + u_flow * q * 1.3 + t * 0.05) * 0.3;

  float light = pow(smoothstep(-0.15, 0.9, f), 2.0);
  light *= smoothstep(-0.9, 0.45, uv.y + q.x * 0.35);   // gathers toward the top
  vec3 col = getColor(f * 0.45 + q.y * 0.3 + t * 0.015) * light * u_bright * 1.6;
  col += getColor(0.5) * 0.015;
  outColor = vec4(finish(tonemap(col), uv), 1.0);
}
`,
};
