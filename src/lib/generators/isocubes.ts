import type { GeneratorDef } from "./index";

// Isometric cube lattice: a pointy-top hex grid where each hexagon is read
// as a cube — three 120° sectors around the center become top/left/right
// faces with stepped shading. Random cells are voids (recessed, inverted
// lighting), and cubes pulse on their own clocks.
export const isocubes: GeneratorDef = {
  id: "isocubes",
  name: "Isocubes",
  tagline: "Isometric cube lattice",
  category: "structure",
  params: [
    { key: "grid", label: "Grid Size", uniform: "u_grid", min: 2, max: 16, step: 1, default: 6 },
    { key: "voids", label: "Voids", uniform: "u_voids", min: 0, max: 0.7, step: 0.01, default: 0.2 },
    { key: "shade", label: "Face Shade", uniform: "u_shade", min: 0, max: 1, step: 0.01, default: 0.65 },
    { key: "gap", label: "Seams", uniform: "u_gap", min: 0, max: 0.1, step: 0.002, default: 0.02 },
    { key: "speed", label: "Speed", uniform: "u_speed", min: 0, max: 3, step: 0.05, default: 0.5 },
  ],
  fragment: `
uniform float u_grid;
uniform float u_voids;
uniform float u_shade;
uniform float u_gap;
uniform float u_speed;

void main() {
  vec2 uv = mouseWarp(uvCoord());
  vec2 so = seedOffset();
  float t = u_time * u_speed;

  vec2 p = uv * u_grid;

  // pointy-top hex cell: nearest of two offset square lattices
  const vec2 r = vec2(1.0, 1.7320508);
  vec2 h = r * 0.5;
  vec2 a = mod(p, r) - h;
  vec2 b = mod(p - h, r) - h;
  vec2 g = dot(a, a) < dot(b, b) ? a : b;
  vec2 id = p - g;

  float hc = hash21(id * 5.77 + so);
  bool voidCell = hc < u_voids;

  // cube junction: edges run to hex vertices at 30°, 150°, 270°
  float ang = atan(g.y, g.x);                 // -π..π
  float sect = mod(ang - 0.5235988, 6.2831853); // 0 at 30°
  int face = int(floor(sect / 2.0943951));    // 0: top, 1: left, 2: right

  // per-face lambert-ish levels, breathing slightly per cube
  float pulse = 0.5 + 0.5 * sin(t * (0.4 + hc * 0.6) + hc * 6.2831);
  float lTop = 1.0, lLeft = 0.40, lRight = 0.66;
  if (voidCell) { lTop = 0.22; lLeft = 0.52; lRight = 0.34; } // recessed pit
  float shade = face == 0 ? lTop : (face == 1 ? lLeft : lRight);
  shade = mix(1.0, shade, u_shade);
  shade *= 0.85 + 0.3 * pulse * (voidCell ? 0.3 : 1.0);

  vec3 tone = getColor(hc * 0.8 + t * 0.015);
  if (voidCell) tone *= 0.45;
  vec3 col = tone * shade;

  // seams along the three junction edges and the hex border
  if (u_gap > 0.0005) {
    // distance to the three center edges (directions 30°, 150°, 270°)
    float dEdge = 1e5;
    for (int i = 0; i < 3; i++) {
      float ea = 0.5235988 + float(i) * 2.0943951;
      vec2 ed = vec2(cos(ea), sin(ea));
      float along = clamp(dot(g, ed), 0.0, 0.5773503);
      dEdge = min(dEdge, length(g - ed * along));
    }
    // hex border: distance to cell edge midplanes
    vec2 ag = abs(g);
    float dHex = 0.5 - max(dot(ag, vec2(0.5, 0.8660254)), ag.x);
    float d = min(dEdge, dHex) / u_grid; // back to screen units
    float aa = fwidth(d) * 1.5;
    float seam = smoothstep(u_gap * 0.2 + aa, u_gap * 0.2 - aa, d);
    col = mix(col, getColor(0.0) * 0.08, seam);
  }

  outColor = vec4(col, 1.0);
}
`,
};
