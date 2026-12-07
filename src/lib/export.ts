import type { WallpaperEngine, EngineSnapshot } from "./webgl/engine";
import { hexToRgb01 } from "./palettes";
import { VERTEX_SHADER } from "./webgl/common";

export type StillFormat = "png" | "jpg" | "webp";

export interface ResolutionPreset {
  label: string;
  width: number;
  height: number;
}

export const RESOLUTION_PRESETS: ResolutionPreset[] = [
  { label: "Full HD · 1920×1080", width: 1920, height: 1080 },
  { label: "QHD · 2560×1440", width: 2560, height: 1440 },
  { label: "4K UHD · 3840×2160", width: 3840, height: 2160 },
  { label: "5K · 5120×2880", width: 5120, height: 2880 },
  { label: "8K UHD · 7680×4320", width: 7680, height: 4320 },
  { label: "Phone · 1440×3120", width: 1440, height: 3120 },
  { label: "Ultrawide · 5120×1440", width: 5120, height: 1440 },
];

const MIME: Record<StillFormat, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  webp: "image/webp",
};

/** Where finished files go. The browser default downloads them; the desktop
 * app swaps in a native Save dialog with setSaver(). Resolves false when the
 * user cancels. */
export type Saver = (blob: Blob, filename: string) => Promise<boolean>;

const browserDownload: Saver = async (blob, filename) => {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 10_000);
  return true;
};

let saver: Saver = browserDownload;
export function setSaver(next: Saver) {
  saver = next;
}
export const saveFile: Saver = (blob, filename) => saver(blob, filename);

export async function exportStill(
  engine: WallpaperEngine,
  width: number,
  height: number,
  format: StillFormat,
  baseName: string,
  quality = 0.95
): Promise<boolean> {
  const canvas = engine.renderStill(width, height);
  const blob = await new Promise<Blob | null>((resolve) =>
    canvas.toBlob(resolve, MIME[format], quality)
  );
  if (!blob) throw new Error(`Your browser could not encode ${format.toUpperCase()}.`);
  return saveFile(blob, `${baseName}-${width}x${height}.${format}`);
}

/** Record the live canvas for `seconds`, then download a WebM clip. */
export function recordWebM(
  canvas: HTMLCanvasElement,
  seconds: number,
  baseName: string,
  onProgress: (elapsed: number) => void
): Promise<boolean> {
  return new Promise((resolve, reject) => {
    const stream = canvas.captureStream(60);
    const mime = MediaRecorder.isTypeSupported("video/webm;codecs=vp9")
      ? "video/webm;codecs=vp9"
      : "video/webm";
    let recorder: MediaRecorder;
    try {
      recorder = new MediaRecorder(stream, {
        mimeType: mime,
        videoBitsPerSecond: 24_000_000,
      });
    } catch (e) {
      reject(new Error("WebM recording is not supported in this browser."));
      return;
    }

    const chunks: Blob[] = [];
    recorder.ondataavailable = (e) => {
      if (e.data.size > 0) chunks.push(e.data);
    };
    recorder.onerror = () => reject(new Error("Recording failed."));
    recorder.onstop = () => {
      saveFile(new Blob(chunks, { type: "video/webm" }), `${baseName}-${seconds}s.webm`).then(resolve, reject);
    };

    recorder.start(250);
    const started = performance.now();
    const tick = () => {
      const elapsed = (performance.now() - started) / 1000;
      onProgress(Math.min(elapsed, seconds));
      if (elapsed >= seconds) {
        recorder.stop();
        stream.getTracks().forEach((t) => t.stop());
      } else {
        requestAnimationFrame(tick);
      }
    };
    requestAnimationFrame(tick);
  });
}

/**
 * Build a self-contained HTML file that replays the current generator +
 * settings as a live animated background. No dependencies, ~4 KB.
 */
export function exportEmbedHTML(snapshot: EngineSnapshot, baseName: string): Promise<boolean> {
  const colors: number[] = [];
  const n = Math.max(snapshot.colors.length, 1);
  for (let i = 0; i < 8; i++) colors.push(...hexToRgb01(snapshot.colors[i % n]));

  const cfg = JSON.stringify({
    uniforms: snapshot.uniforms,
    colors,
    colorCount: n,
    seed: snapshot.seed,
    startTime: snapshot.time,
  });

  const html = `<!doctype html>
<html>
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>${baseName}: generated wallpaper</title>
<!-- nexis-ok: colour-hex the exported embed page, not app UI -->
<style>html,body{margin:0;height:100%;overflow:hidden;background:#000}canvas{display:block;width:100vw;height:100vh}</style>
</head>
<body>
<canvas id="c"></canvas>
<script>
var CFG = ${cfg};
var VS = ${JSON.stringify(VERTEX_SHADER)};
var FS = ${JSON.stringify(snapshot.fragmentSource)};
var canvas = document.getElementById("c");
var raf = 0, tries = 0;
var mouse = [10, 10], mouseS = [10, 10];
addEventListener("pointermove", function (e) {
  var m = Math.min(innerWidth, innerHeight);
  mouse = [(e.clientX - innerWidth / 2) / m, -(e.clientY - innerHeight / 2) / m];
});
addEventListener("pointerout", function () { mouse = [10, 10]; });
function resize() {
  var d = Math.min(devicePixelRatio || 1, 2);
  canvas.width = innerWidth * d; canvas.height = innerHeight * d;
}
addEventListener("resize", function () { resize(); });
function onLost(e) { e.preventDefault(); cancelAnimationFrame(raf); }
function hook(c) {
  c.addEventListener("webglcontextlost", onLost);
  c.addEventListener("webglcontextrestored", function () { boot(); });
}
hook(canvas);
function freshCanvas() {
  var n = canvas.cloneNode(false);
  canvas.parentNode.replaceChild(n, canvas);
  canvas = n;
  hook(n);
}
function boot() {
  cancelAnimationFrame(raf);
  resize();
  var gl = canvas.getContext("webgl2");
  if (!gl || gl.isContextLost()) {
    if (++tries < 8) { freshCanvas(); setTimeout(boot, 250); return; }
    // nexis-ok: colour-hex inside the exported embed page, not app UI
    document.body.innerHTML = "<p style='color:#fff;font-family:sans-serif;padding:2em'>WebGL2 required.</p>";
    return;
  }
  function sh(t, s) { var o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o);
    if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw gl.getShaderInfoLog(o); return o; }
  var prog = gl.createProgram();
  gl.attachShader(prog, sh(gl.VERTEX_SHADER, VS));
  gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FS));
  gl.linkProgram(prog);
  gl.useProgram(prog);
  gl.bindVertexArray(gl.createVertexArray());
  var U = function (n) { return gl.getUniformLocation(prog, n); };
  var t0 = performance.now();
  (function frame() {
    if (gl.isContextLost()) return;
    var t = CFG.startTime + (performance.now() - t0) / 1000;
    mouseS[0] += (mouse[0] - mouseS[0]) * 0.06;
    mouseS[1] += (mouse[1] - mouseS[1]) * 0.06;
    gl.viewport(0, 0, canvas.width, canvas.height);
    gl.uniform2f(U("u_resolution"), canvas.width, canvas.height);
    gl.uniform1f(U("u_time"), t);
    gl.uniform1f(U("u_seed"), CFG.seed);
    gl.uniform2f(U("u_mouse"), mouseS[0], mouseS[1]);
    gl.uniform1f(U("u_mouseStrength"), CFG.uniforms.u_mouseStrength || 0.5);
    gl.uniform3fv(U("u_colors"), new Float32Array(CFG.colors));
    gl.uniform1i(U("u_colorCount"), CFG.colorCount);
    for (var k in CFG.uniforms) gl.uniform1f(U(k), CFG.uniforms[k]);
    gl.drawArrays(gl.TRIANGLES, 0, 3);
    raf = requestAnimationFrame(frame);
  })();
}
if (document.readyState === "complete") setTimeout(boot, 50);
else addEventListener("load", function () { setTimeout(boot, 50); });
</${"script"}>
</body>
</html>`;

  return saveFile(new Blob([html], { type: "text/html" }), `${baseName}-embed.html`);
}
