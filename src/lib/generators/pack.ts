import type { GeneratorDef } from "./index";

// Recursive circle packing: the quadtree descent from Quadtree, but every
// leaf holds an inscribed disc — so the plane fills with kissing circles of
// halving sizes that keep re-packing themselves on slow per-cell clocks.
export const pack: GeneratorDef = {
  id: "pack",
  name: "Pack",
  tagline: "Recursive circle packing",
  category: "recursion",
  params: [
    { key: "depth", label: "Max Depth", uniform: "u_depth", min: 1, max: 7, step: 1, default: 5 },
    { key: "density", label: "Density", uniform: "u_density", min: 0, max: 1, step: 0.01, default: 0.55 },
    { key: "speed", label: "Speed", uniform: "u_speed", min: 0, max: 3, step: 0.05, default: 0.5 },
    { key: "shine", label: "Shine", uniform: "u_shine", min: 0, max: 1, step: 0.01, default: 0.5 },
    { key: "outline", label: "Outline", uniform: "u_outline", min: 0, max: 0.1, step: 0.002, default: 0.02 },
  ],
  fragment: `
uniform float u_depth;
uniform float u_density;
uniform float u_speed;
uniform float u_shine;
uniform float u_outline;

void main() {
  vec2 uv = mouseWarp(uvCoord());
  vec2 so = seedOffset();
  float t = u_time * u_speed;

  // 2x2 cells per short edge before any subdivision
  vec2 base = (uv + 0.5) * 2.0;
  int maxDepth = int(u_depth + 0.5);

  float level = 0.0;
  for (int l = 0; l < 7; l++) {
    if (l >= maxDepth) break;
    vec2 id = floor(base * pow(2.0, float(l)));
    float h = hash21(id * 7.13 + so + float(l) * 17.7);
    float wobble = 0.5 + 0.5 * sin(t * (0.2 + h * 0.5) + h * 6.2831);
    float split = mix(h, wobble, 0.4);
    if (l >= 1 && split > u_density) break; // leaf: stop here
    level += 1.0;
  }

  float cells = pow(2.0, level);
  vec2 g = base * cells;
  vec2 id = floor(g);
  vec2 f = fract(g);

  float h1 = hash21(id * 3.31 + so + level * 23.9);
  vec3 ink = getColor(0.0) * 0.08;
  vec3 tone = getColor(h1 * 0.85 + t * 0.02);
  tone *= 0.75 + 0.25 * (level / max(u_depth, 1.0));

  // inscribed disc; distances measured in screen units so AA stays crisp
  float px = 1.0 / (2.0 * cells); // half cell in screen space
  float d = (length(f - 0.5) - 0.5) * 2.0 * px + px * 0.08;

  float aa = fwidth(d) * 1.5;
  float inside = smoothstep(aa, -aa, d);

  // sphere-ish shading: light from upper-left, per-circle highlight drift
  vec2 lp = f - 0.5 - 0.22 * vec2(cos(t * 0.3 + h1 * 6.28), sin(t * 0.23 + h1 * 6.28));
  float shade = 1.0 - u_shine * 0.9 * smoothstep(0.0, 0.7, length(lp));
  tone *= mix(1.0, shade + u_shine * 0.35, u_shine);

  vec3 col = mix(ink, tone, inside);

  // thin ring just inside the rim
  if (u_outline > 0.0005) {
    float ring = smoothstep(u_outline * px * 20.0 + aa, -aa, abs(d + u_outline * px * 10.0));
    col = mix(col, tone * 1.35 + 0.05, ring * inside);
  }

  outColor = vec4(col, 1.0);
}
`,
};
