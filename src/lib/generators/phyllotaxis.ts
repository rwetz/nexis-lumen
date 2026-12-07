import type { GeneratorDef } from "./index";

// Phyllotaxis: Vogel's sunflower spiral — dot n sits at radius c√n, angle
// n × golden angle. Rendered as additive gaussian glows, brute-forced over
// every dot (GPU-cheap). Arms > 0 tints dots by n mod arms, which lights up
// the Fibonacci parastichy spirals hiding in the distribution.
export const phyllotaxis: GeneratorDef = {
  id: "phyllo",
  name: "Phyllotaxis",
  tagline: "Golden-angle spiral",
  category: "harmonics",
  params: [
    { key: "count", label: "Dots", uniform: "u_count", min: 80, max: 800, step: 10, default: 380 },
    { key: "size", label: "Dot Size", uniform: "u_size", min: 0.2, max: 1.6, step: 0.02, default: 0.7 },
    { key: "arms", label: "Arms", uniform: "u_arms", min: 0, max: 13, step: 1, default: 0 },
    { key: "twist", label: "Twist", uniform: "u_twist", min: -2, max: 2, step: 0.02, default: 0.3 },
    { key: "speed", label: "Speed", uniform: "u_speed", min: 0, max: 3, step: 0.05, default: 0.6 },
  ],
  fragment: `
uniform float u_count;
uniform float u_size;
uniform float u_arms;
uniform float u_twist;
uniform float u_speed;

const float GOLDEN = 2.39996323; // golden angle in radians

void main() {
  vec2 uv = mouseWarp(uvCoord());
  float t = u_time * u_speed;
  float sd = hash11(u_seed) * 6.2831;

  int count = int(u_count + 0.5);
  float nf = float(count);
  float c = 0.62 / sqrt(nf);      // spiral fills the short edge
  float dotR = u_size * c * 0.55; // gaussian radius per dot

  float rot = t * 0.05 + sd;
  float arms = floor(u_arms + 0.5);

  vec3 acc = vec3(0.0);
  for (int i = 0; i < 800; i++) {
    if (i >= count) break;
    float fn = float(i);
    float r = c * sqrt(fn);
    float a = fn * GOLDEN + rot + u_twist * r * 6.0;
    vec2 q = r * vec2(cos(a), sin(a));

    vec2 d = uv - q;
    float d2 = dot(d, d);
    if (d2 > dotR * dotR * 30.0) continue; // skip far dots cheaply

    // gentle radial breathing so the field shimmers
    float pulse = 0.75 + 0.25 * sin(t * 0.8 - r * 10.0 + fn * 0.05);
    float ct = arms > 0.5 ? mod(fn, arms) / arms : fn / nf;
    acc += getColor(ct * 0.85 + t * 0.01) * exp(-d2 / (dotR * dotR)) * pulse;
  }

  vec3 ink = getColor(0.0) * 0.06;
  vec3 col = ink + acc;
  // soft tone-map so overlapping glows don't clip
  col = col / (1.0 + col * 0.35);

  outColor = vec4(col, 1.0);
}
`,
};
