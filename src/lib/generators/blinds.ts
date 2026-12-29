import type { GeneratorDef } from "./index";

// Blinds: slanted slats, each a ramp of light, lit by one soft spot that
// drifts behind them.
export const blinds: GeneratorDef = {
  id: "blinds",
  name: "Blinds",
  tagline: "Slatted light",
  params: [
    { key: "count", label: "Slats", uniform: "u_count", min: 3, max: 40, step: 1, default: 14 },
    { key: "angle", label: "Angle", uniform: "u_angle", min: -1.57, max: 1.57, step: 0.01, default: 0.45 },
    { key: "spot", label: "Spot Size", uniform: "u_spot", min: 0.1, max: 1.2, step: 0.01, default: 0.45 },
    { key: "softness", label: "Softness", uniform: "u_soft", min: 0.05, max: 1, step: 0.01, default: 0.85 },
    { key: "speed", label: "Speed", uniform: "u_speed", min: 0, max: 3, step: 0.05, default: 0.6 },
  ],
  fragment: `
uniform float u_count;
uniform float u_angle;
uniform float u_spot;
uniform float u_soft;
uniform float u_speed;

void main() {
  vec2 uv = uvCoord();
  float t = u_time * u_speed;
  vec2 so = seedOffset();
  vec2 p = rot2(u_angle) * uv;

  float s = p.x * u_count;
  float f = fract(s);
  float slat = smoothstep(0.0, u_soft, f) * smoothstep(1.0, 0.94, f);

  vec2 c = 0.3 * vec2(sin(t * 0.4 + so.x), cos(t * 0.33 + so.y));
  float spot = exp(-dot(uv - c, uv - c) / (u_spot * u_spot));
  vec3 col = getColor(0.2 + spot * 0.5 + floor(s) / u_count * 0.15 + t * 0.01) * slat * spot * 2.0;
  col += getColor(0.7) * spot * 0.04;
  outColor = vec4(finish(tonemap(col), uv), 1.0);
}
`,
};
