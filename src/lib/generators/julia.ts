import type { GeneratorDef } from "./index";

// Julia set with the constant c orbiting slowly, so the set morphs forever.
// Power is adjustable: 2 is the classic quadratic Julia, higher powers give
// multibrot-style n-fold symmetry (8 nods at the Mandelbulb's power-8 slice).
// Escape-time is smoothed so the palette bands stay continuous.
export const julia: GeneratorDef = {
  id: "julia",
  name: "Julia",
  tagline: "Morphing escape-time set",
  category: "fractal",
  params: [
    { key: "power", label: "Power", uniform: "u_power", min: 2, max: 8, step: 1, default: 2 },
    { key: "iters", label: "Detail", uniform: "u_iters", min: 20, max: 200, step: 1, default: 90 },
    { key: "zoom", label: "Zoom", uniform: "u_zoom", min: 1, max: 6, step: 0.05, default: 3 },
    { key: "orbit", label: "Orbit", uniform: "u_orbit", min: 0.1, max: 1.2, step: 0.005, default: 0.7885 },
    { key: "speed", label: "Speed", uniform: "u_speed", min: 0, max: 3, step: 0.05, default: 0.5 },
  ],
  fragment: `
uniform float u_power;
uniform float u_iters;
uniform float u_zoom;
uniform float u_orbit;
uniform float u_speed;

void main() {
  vec2 uv = mouseWarp(uvCoord());
  float t = u_time * u_speed * 0.12 + hash11(u_seed) * 6.2831853;

  vec2 z = uv * u_zoom;
  vec2 c = u_orbit * vec2(cos(t), sin(t * 0.83));

  float pw = floor(u_power + 0.5);
  int iters = int(u_iters + 0.5);

  float n = 0.0;
  float r = 0.0;
  bool escaped = false;
  for (int i = 0; i < 200; i++) {
    if (i >= iters) break;
    r = length(z);
    if (r > 8.0) { escaped = true; break; }
    // z^pw via polar form
    float a = atan(z.y, z.x) * pw;
    float rp = pow(max(r, 1e-8), pw);
    z = rp * vec2(cos(a), sin(a)) + c;
    n += 1.0;
  }

  vec3 ink = getColor(0.0) * 0.05;
  vec3 col;
  if (!escaped) {
    // interior: near-black, faintly tinted by the last orbit position
    col = ink + getColor(0.6) * 0.05 * length(z);
  } else {
    // smooth (fractional) escape count
    float sn = n + 1.0 - log(log(max(r, 1.001)) / log(8.0)) / log(pw);
    float shade = sn / u_iters;
    col = getColor(sn * 0.025 + t * 0.2);
    col *= 0.35 + 0.75 * pow(shade, 0.4);
    col += getColor(sn * 0.025 + 0.5) * pow(shade, 3.0) * 0.6;
  }

  outColor = vec4(col, 1.0);
}
`,
};
