import { GENERATORS } from "./generators";
import type { Palette } from "./palettes";
import { parsePortablePalette } from "./paletteExchange";

export interface PortableScene {
  format: "nexis-lumen-scene";
  version: 1;
  palette: Palette;
  scene: { generator: string; seed: number; params: Record<string, number>; mouseStrength: number };
}

export function parsePortableScene(raw: unknown): PortableScene {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) throw new Error("Scene must be a JSON object");
  const value = raw as Partial<PortableScene>;
  if (value.format !== "nexis-lumen-scene" || value.version !== 1) throw new Error("Unsupported scene format or version");
  const palette = parsePortablePalette(raw);
  const scene = value.scene;
  const generator = scene && typeof scene.generator === "string" ? GENERATORS.find((g) => g.id === scene.generator) : null;
  if (!scene || !generator || !Number.isSafeInteger(scene.seed) || scene.seed < 0 || scene.seed > 1_000_000_000 ||
    typeof scene.mouseStrength !== "number" || !Number.isFinite(scene.mouseStrength) || scene.mouseStrength < 0 || scene.mouseStrength > 1 ||
    typeof scene.params !== "object" || scene.params === null || Array.isArray(scene.params)) throw new Error("Invalid scene settings");
  const keys = Object.keys(scene.params);
  if (keys.length !== generator.params.length || generator.params.some((param) => {
    const v = scene.params[param.uniform];
    return typeof v !== "number" || !Number.isFinite(v) || v < param.min || v > param.max;
  })) throw new Error("Scene parameters do not match this generator");
  return { format: "nexis-lumen-scene", version: 1,
    palette,
    scene: { generator: generator.id, seed: scene.seed, params: { ...scene.params }, mouseStrength: scene.mouseStrength } };
}
