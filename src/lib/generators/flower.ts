import type { GeneratorDef } from "./index";

// Flower of Life: circles of radius s on a hex lattice with spacing s, so
// every circle passes through its neighbors' centers. Per pixel we test the
// two lattice rings around it (19 centers) for the nearest circle edge.
// Layers add a √3-scaled, 30°-rotated copy — the Metatron look.
export const flower: GeneratorDef = {
  id: "flower",
  name: "Flower",
  tagline: "Sacred geometry lattice",
  category: "tiling",
  params: [
    { key: "scale", label: "Scale", uniform: "u_scale", min: 1.5, max: 10, step: 0.1, default: 3.5 },
    { key: "layers", label: "Layers", uniform: "u_layers", min: 1, max: 2, step: 1, default: 1 },
    { key: "width", label: "Line Width", uniform: "u_width", min: 0.001, max: 0.02, step: 0.0005, default: 0.004 },
    { key: "breathe", label: "Breathe", uniform: "u_breathe", min: 0, max: 1, step: 0.01, default: 0.3 },
    { key: "speed", label: "Speed", uniform: "u_speed", min: 0, max: 3, step: 0.05, default: 0.5 },
  ],
  fragment: `
uniform float u_scale;
uniform float u_layers;
uniform float u_width;
uniform float u_breathe;
uniform float u_speed;

// distance to the nearest circle edge of a hex lattice with spacing s,
// circle radius r. p is in lattice-plane coordinates.
float latticeCircles(vec2 p, float s, float r) {
  // axial coords: center(i,j) = s * (i + j/2, j*sqrt(3)/2)
  float jf = p.y / (s * 0.8660254);
  float ifl = p.x / s - jf * 0.5;
  vec2 base = floor(vec2(ifl, jf));
  float d = 1e5;
  for (int dj = -2; dj <= 2; dj++) {
    for (int di = -2; di <= 2; di++) {
      if (abs(float(di + dj)) > 2.5) continue; // hex-trim the 5x5 window
      vec2 ij = base + vec2(float(di), float(dj));
      vec2 c = s * vec2(ij.x + ij.y * 0.5, ij.y * 0.8660254);
      d = min(d, abs(length(p - c) - r));
    }
  }
  return d;
}

void main() {
  vec2 uv = mouseWarp(uvCoord());
  float t = u_time * u_speed * 0.2;

  float s = 1.0 / (u_scale + 1e-3);
  float r = s * (1.0 + u_breathe * 0.12 * sin(t * 3.0));

  float d = latticeCircles(uv, s, r);
  if (u_layers > 1.5) {
    // second layer: √3 finer, rotated 30° (hex lattice dual)
    float ca = cos(0.5235988), sa = sin(0.5235988);
    vec2 q = mat2(ca, -sa, sa, ca) * uv;
    d = min(d, latticeCircles(q, s * 0.5773503, r * 0.5773503));
  }

  float aa = fwidth(d) * 1.5;
  float line = smoothstep(u_width + aa, u_width - aa, d);
  float glow = exp(-d / (u_width * 12.0 + 1e-5));

  // slow radial hue drift from the center of the screen
  vec3 tone = getColor(length(uv) * 0.7 - t * 0.4);
  vec3 ink = getColor(0.0) * 0.07;

  vec3 col = ink;
  col += tone * glow * 0.3;
  col = mix(col, tone * 1.15 + 0.08, line);

  outColor = vec4(col, 1.0);
}
`,
};
