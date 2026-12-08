import { FRAG_HEADER, VERTEX_SHADER } from "./common";
import { hexToRgb01 } from "../palettes";
import type { GeneratorDef } from "../generators";

// Still previews for Discover. One hidden WebGL2 canvas renders every
// thumbnail in turn, so a grid of twelve costs one context, not twelve.

let gl: WebGL2RenderingContext | null = null;
let canvas: HTMLCanvasElement | null = null;
const programs = new Map<string, WebGLProgram>();

function context(): WebGL2RenderingContext {
  if (gl && !gl.isContextLost()) return gl;
  canvas = document.createElement("canvas");
  gl = canvas.getContext("webgl2", { antialias: false, preserveDrawingBuffer: true });
  if (!gl) throw new Error("WebGL2 is not supported in this browser.");
  programs.clear();
  gl.bindVertexArray(gl.createVertexArray());
  return gl;
}

function program(g: WebGL2RenderingContext, fragment: string): WebGLProgram {
  const hit = programs.get(fragment);
  if (hit) return hit;
  const sh = (type: number, src: string) => {
    const s = g.createShader(type)!;
    g.shaderSource(s, src);
    g.compileShader(s);
    if (!g.getShaderParameter(s, g.COMPILE_STATUS)) throw new Error(g.getShaderInfoLog(s) ?? "Shader failed to compile");
    return s;
  };
  const p = g.createProgram()!;
  g.attachShader(p, sh(g.VERTEX_SHADER, VERTEX_SHADER));
  g.attachShader(p, sh(g.FRAGMENT_SHADER, FRAG_HEADER + fragment));
  g.linkProgram(p);
  if (!g.getProgramParameter(p, g.LINK_STATUS)) throw new Error(g.getProgramInfoLog(p) ?? "Shader failed to link");
  programs.set(fragment, p);
  return p;
}

export interface ThumbOptions {
  colors: string[];
  seed: number;
  time?: number;
  width?: number;
  height?: number;
}

/** Render one frame of a generator at its default settings, as a JPEG data URL. */
export function renderThumbnail(def: GeneratorDef, o: ThumbOptions): string {
  const g = context();
  const w = o.width ?? 480;
  const h = o.height ?? 300;
  canvas!.width = w;
  canvas!.height = h;
  const p = program(g, def.fragment);
  g.viewport(0, 0, w, h);
  g.useProgram(p);
  const loc = (n: string) => g.getUniformLocation(p, n);
  g.uniform2f(loc("u_resolution"), w, h);
  g.uniform1f(loc("u_time"), o.time ?? 8);
  g.uniform1f(loc("u_seed"), o.seed);
  const n = Math.max(o.colors.length, 1);
  const flat = new Float32Array(24);
  for (let i = 0; i < 8; i++) flat.set(hexToRgb01(o.colors[i % n] ?? "#ffffff"), i * 3); // nexis-ok: colour-hex shader fallback colour, not UI
  g.uniform3fv(loc("u_colors"), flat);
  g.uniform1i(loc("u_colorCount"), n);
  for (const d of def.params) g.uniform1f(loc(d.uniform), d.default);
  g.drawArrays(g.TRIANGLES, 0, 3);
  return canvas!.toDataURL("image/jpeg", 0.86);
}
