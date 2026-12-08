import type { GeneratorDef } from "./index";

// Shafts: light falling from a point above the frame, broken into rays by
// noise in angle, with dust drifting through the beam.
export const shafts: GeneratorDef = {
  id: "shafts",
  name: "Shafts",
  tagline: "Light falling from above",
  params: [
    { key: "rays", label: "Rays", uniform: "u_rays", min: 2, max: 40, step: 0.5, default: 12 },
    { key: "spread", label: "Spread", uniform: "u_spread", min: 0.1, max: 1.6, step: 0.01, default: 0.7 },
    { key: "reach", label: "Reach", uniform: "u_reach", min: 0.3, max: 3, step: 0.05, default: 1.2 },
    { key: "dust", label: "Dust", uniform: "u_dust", min: 0, max: 1, step: 0.01, default: 0.4 },
    { key: "speed", label: "Speed", uniform: "u_speed", min: 0, max: 3, step: 0.05, default: 0.6 },
  ],
  fragment: `
uniform float u_rays;
uniform float u_spread;
uniform float u_reach;
uniform float u_dust;
uniform float u_speed;

void main() {
  vec2 uv = uvCoord();
  float t = u_time * u_speed;
  vec2 so = seedOffset();
  float top = 0.5 * u_resolution.y / min(u_resolution.x, u_resolution.y);
  vec2 d = uv - vec2(0.0, top + 0.12);
  float r = length(d);
  float ang = atan(d.x, -d.y);

  float cone = smoothstep(u_spread, 0.0, abs(ang));
  float b1 = 0.5 + 0.5 * snoise(vec2(ang * u_rays + so.x, t * 0.25));
  float b2 = 0.5 + 0.5 * snoise(vec2(ang * u_rays * 2.3 + so.y, -t * 0.35));
  float beam = pow(b1 * (0.55 + 0.45 * b2), 1.8) * cone * exp(-r / u_reach);

  vec3 col = getColor(0.6 - r * 0.25 + t * 0.01) * beam * 2.2;
  col += getColor(0.3) * exp(-r * r * 9.0) * 0.6;

  // dust: sparse motes drifting down through the light
  vec2 g = uv * 48.0 + vec2(so.x, t * 1.2);
  vec2 id = floor(g);
  vec2 f = fract(g) - 0.5 - (hash22(id) - 0.5) * 0.7;
  float mote = smoothstep(0.08, 0.0, length(f)) * step(0.86, hash21(id + 3.1));
  col += vec3(1.0) * mote * beam * u_dust * 3.0;

  outColor = vec4(finish(tonemap(col), uv), 1.0);
}
`,
};
