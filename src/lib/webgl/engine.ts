import { VERTEX_SHADER, FRAG_HEADER } from "./common";
import { hexToRgb01 } from "../palettes";
import type { GeneratorDef } from "../generators";

export interface EngineSnapshot {
  fragmentSource: string;
  uniforms: Record<string, number>;
  colors: string[];
  seed: number;
  time: number;
}

export class WallpaperEngine {
  readonly canvas: HTMLCanvasElement;
  private gl: WebGL2RenderingContext;
  private program: WebGLProgram | null = null;
  private vao: WebGLVertexArrayObject;
  private raf = 0;
  private lastTs = 0;
  private time = 0;
  private playing = true;

  private generator: GeneratorDef | null = null;
  private fragmentSource = "";
  private params: Record<string, number> = {}; // uniform name -> value
  private colors: string[] = [];
  private seed = 1000;
  private mouseStrength = 0.5;

  private mouseTarget: [number, number] = [10, 10]; // start far offscreen
  private mouseSmooth: [number, number] = [10, 10];

  private resizeObserver: ResizeObserver;

  constructor(canvas: HTMLCanvasElement) {
    this.canvas = canvas;
    const gl = canvas.getContext("webgl2", {
      antialias: false,
      preserveDrawingBuffer: false,
      powerPreference: "high-performance",
    });
    if (!gl) throw new Error("WebGL2 is not supported in this browser.");
    this.gl = gl;
    this.vao = gl.createVertexArray()!;

    this.resizeObserver = new ResizeObserver(() => this.resize());
    this.resizeObserver.observe(canvas);
    this.resize();

    canvas.addEventListener("pointermove", this.onPointerMove);
    canvas.addEventListener("pointerleave", this.onPointerLeave);
    canvas.addEventListener("webglcontextlost", this.onContextLost);
    canvas.addEventListener("webglcontextrestored", this.onContextRestored);

    this.lastTs = performance.now();
    this.raf = requestAnimationFrame(this.frame);
  }

  // ---- public API --------------------------------------------------------

  setGenerator(def: GeneratorDef) {
    this.generator = def;
    this.fragmentSource = FRAG_HEADER + def.fragment;
    const gl = this.gl;
    if (this.program) gl.deleteProgram(this.program);
    this.program = this.compile(VERTEX_SHADER, this.fragmentSource);
  }

  setParam(uniform: string, value: number) {
    this.params[uniform] = value;
  }

  setParams(values: Record<string, number>) {
    this.params = { ...values };
  }

  setColors(hexColors: string[]) {
    this.colors = hexColors.slice(0, 8);
  }

  setSeed(seed: number) {
    this.seed = seed;
  }

  setMouseStrength(v: number) {
    this.mouseStrength = v;
  }

  setPlaying(playing: boolean) {
    this.playing = playing;
  }

  isPlaying() {
    return this.playing;
  }

  getTime() {
    return this.time;
  }

  snapshot(): EngineSnapshot {
    return {
      fragmentSource: this.fragmentSource,
      uniforms: { ...this.params },
      colors: [...this.colors],
      seed: this.seed,
      time: this.time,
    };
  }

  maxExportSize(): number {
    return this.gl.getParameter(this.gl.MAX_TEXTURE_SIZE) as number;
  }

  /** Render the current scene at an arbitrary resolution into a 2D canvas. */
  renderStill(width: number, height: number): HTMLCanvasElement {
    const gl = this.gl;
    const max = this.maxExportSize();
    if (width > max || height > max) {
      throw new Error(`This GPU caps export at ${max}px per side.`);
    }

    const tex = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, tex);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, width, height, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.NEAREST);

    const fbo = gl.createFramebuffer()!;
    gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);

    if (gl.checkFramebufferStatus(gl.FRAMEBUFFER) !== gl.FRAMEBUFFER_COMPLETE) {
      gl.bindFramebuffer(gl.FRAMEBUFFER, null);
      gl.deleteFramebuffer(fbo);
      gl.deleteTexture(tex);
      throw new Error("Could not allocate an export framebuffer at this size.");
    }

    this.draw(width, height, true);

    const pixels = new Uint8Array(width * height * 4);
    gl.readPixels(0, 0, width, height, gl.RGBA, gl.UNSIGNED_BYTE, pixels);
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.deleteFramebuffer(fbo);
    gl.deleteTexture(tex);

    // GL reads bottom-up; flip rows into ImageData
    const out = document.createElement("canvas");
    out.width = width;
    out.height = height;
    const ctx = out.getContext("2d")!;
    const img = ctx.createImageData(width, height);
    const rowBytes = width * 4;
    for (let y = 0; y < height; y++) {
      const src = (height - 1 - y) * rowBytes;
      img.data.set(pixels.subarray(src, src + rowBytes), y * rowBytes);
    }
    ctx.putImageData(img, 0, 0);
    return out;
  }

  dispose() {
    cancelAnimationFrame(this.raf);
    this.resizeObserver.disconnect();
    this.canvas.removeEventListener("pointermove", this.onPointerMove);
    this.canvas.removeEventListener("pointerleave", this.onPointerLeave);
    this.canvas.removeEventListener("webglcontextlost", this.onContextLost);
    this.canvas.removeEventListener("webglcontextrestored", this.onContextRestored);
    if (this.program) this.gl.deleteProgram(this.program);
  }

  // ---- internals ----------------------------------------------------------

  private onContextLost = (e: Event) => {
    e.preventDefault(); // allow the browser to restore the context
    this.program = null;
  };

  private onContextRestored = () => {
    this.vao = this.gl.createVertexArray()!;
    if (this.generator) this.setGenerator(this.generator);
  };

  private onPointerMove = (e: PointerEvent) => {
    const rect = this.canvas.getBoundingClientRect();
    const w = rect.width;
    const h = rect.height;
    const m = Math.min(w, h);
    this.mouseTarget = [
      (e.clientX - rect.left - w / 2) / m,
      -(e.clientY - rect.top - h / 2) / m,
    ];
  };

  private onPointerLeave = () => {
    this.mouseTarget = [10, 10];
  };

  private resize() {
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = Math.max(1, Math.round(this.canvas.clientWidth * dpr));
    const h = Math.max(1, Math.round(this.canvas.clientHeight * dpr));
    if (this.canvas.width !== w || this.canvas.height !== h) {
      this.canvas.width = w;
      this.canvas.height = h;
    }
  }

  private frame = (ts: number) => {
    const dt = Math.min((ts - this.lastTs) / 1000, 0.1);
    this.lastTs = ts;
    if (this.playing) this.time += dt;

    // smooth the cursor so the warp glides
    const k = 1 - Math.exp(-dt * 6);
    this.mouseSmooth[0] += (this.mouseTarget[0] - this.mouseSmooth[0]) * k;
    this.mouseSmooth[1] += (this.mouseTarget[1] - this.mouseSmooth[1]) * k;

    this.draw(this.canvas.width, this.canvas.height, false);
    this.raf = requestAnimationFrame(this.frame);
  };

  private draw(width: number, height: number, still: boolean) {
    const gl = this.gl;
    if (!this.program) return;

    gl.viewport(0, 0, width, height);
    gl.useProgram(this.program);
    gl.bindVertexArray(this.vao);

    const loc = (name: string) => gl.getUniformLocation(this.program!, name);

    gl.uniform2f(loc("u_resolution"), width, height);
    gl.uniform1f(loc("u_time"), this.time);
    gl.uniform1f(loc("u_seed"), this.seed);
    // stills render without the cursor warp so exports stay composable
    gl.uniform2f(loc("u_mouse"), still ? 10 : this.mouseSmooth[0], still ? 10 : this.mouseSmooth[1]);
    gl.uniform1f(loc("u_mouseStrength"), this.mouseStrength);

    const flat = new Float32Array(24);
    const n = Math.max(this.colors.length, 1);
    for (let i = 0; i < 8; i++) {
      const [r, g, b] = hexToRgb01(this.colors[i % n] ?? "#ffffff"); // nexis-ok: colour-hex shader fallback colour, not UI
      flat[i * 3] = r;
      flat[i * 3 + 1] = g;
      flat[i * 3 + 2] = b;
    }
    gl.uniform3fv(loc("u_colors"), flat);
    gl.uniform1i(loc("u_colorCount"), n);

    for (const [name, value] of Object.entries(this.params)) {
      gl.uniform1f(loc(name), value);
    }

    gl.drawArrays(gl.TRIANGLES, 0, 3);
  }

  private compile(vsSrc: string, fsSrc: string): WebGLProgram {
    const gl = this.gl;
    const make = (type: number, src: string) => {
      const sh = gl.createShader(type)!;
      gl.shaderSource(sh, src);
      gl.compileShader(sh);
      if (!gl.getShaderParameter(sh, gl.COMPILE_STATUS)) {
        const info = gl.getShaderInfoLog(sh);
        gl.deleteShader(sh);
        throw new Error(`Shader compile failed: ${info}`);
      }
      return sh;
    };
    const vs = make(gl.VERTEX_SHADER, vsSrc);
    const fs = make(gl.FRAGMENT_SHADER, fsSrc);
    const prog = gl.createProgram()!;
    gl.attachShader(prog, vs);
    gl.attachShader(prog, fs);
    gl.linkProgram(prog);
    gl.deleteShader(vs);
    gl.deleteShader(fs);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) {
      const info = gl.getProgramInfoLog(prog);
      gl.deleteProgram(prog);
      throw new Error(`Program link failed: ${info}`);
    }
    return prog;
  }
}
