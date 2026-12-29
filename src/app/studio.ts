// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Lumen                               ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝
//
// The scene being edited: generator, per-generator params, palette, seed and
// nothing else. One reducer (RULES R14), so a scene that loads from a file lands
// in one step. File formats are byte-compatible with the web Lumen.

import * as React from "react";
import { DEFAULT_GENERATOR, GENERATORS, findGenerator, getGenerator } from "../lib/generators";
import { DEFAULT_PALETTE, type Palette } from "../lib/palettes";
import { parsePortableScene, type PortableScene } from "../lib/sceneExchange";
import { parseWorkspaceHandoff } from "../lib/workspaceExchange";
import { parsePortablePalette } from "../lib/paletteExchange";

export const MIN_COLORS = 2;
export const MAX_COLORS = 8;
export const MAX_SEED = 1_000_000_000;

export const defaultParams = (id: string): Record<string, number> =>
  Object.fromEntries(getGenerator(id).params.map((p) => [p.uniform, p.default]));

export type Studio = {
  generatorId: string;
  allParams: Record<string, Record<string, number>>;
  palette: Palette;
  seed: number;
};

export type StudioAction =
  | { type: "generator"; id: string }
  | { type: "param"; uniform: string; value: number }
  | { type: "resetParams" }
  | { type: "seed"; seed: number }
  | { type: "palette"; palette: Palette }
  | { type: "color"; index: number; hex: string }
  | { type: "addColor" }
  | { type: "removeColor"; index: number }
  | { type: "scene"; scene: PortableScene };

export function studioReducer(s: Studio, a: StudioAction): Studio {
  switch (a.type) {
    case "generator":
      if (!findGenerator(a.id)) return s;
      // composed generators get their defaults the first time they are opened
      return s.allParams[a.id] ? { ...s, generatorId: a.id } : { ...s, generatorId: a.id, allParams: { ...s.allParams, [a.id]: defaultParams(a.id) } };
    case "param":
      return { ...s, allParams: { ...s.allParams, [s.generatorId]: { ...s.allParams[s.generatorId], [a.uniform]: a.value } } };
    case "resetParams":
      return { ...s, allParams: { ...s.allParams, [s.generatorId]: defaultParams(s.generatorId) } };
    case "seed":
      return { ...s, seed: Math.max(0, Math.min(MAX_SEED, Math.round(a.seed))) };
    case "palette":
      return { ...s, palette: a.palette };
    case "color":
      return { ...s, palette: { name: "Custom", colors: s.palette.colors.map((c, i) => (i === a.index ? a.hex : c)) } };
    case "addColor":
      return s.palette.colors.length >= MAX_COLORS
        ? s
        : { ...s, palette: { name: "Custom", colors: [...s.palette.colors, s.palette.colors[s.palette.colors.length - 1]] } };
    case "removeColor":
      return s.palette.colors.length <= MIN_COLORS
        ? s
        : { ...s, palette: { name: "Custom", colors: s.palette.colors.filter((_, i) => i !== a.index) } };
    case "scene": {
      const { scene, palette } = a.scene;
      return {
        ...s,
        generatorId: scene.generator,
        allParams: { ...s.allParams, [scene.generator]: scene.params },
        palette,
        seed: scene.seed,
      };
    }
  }
}

export function initialStudio(generatorId = DEFAULT_GENERATOR): Studio {
  return {
    generatorId: findGenerator(generatorId) ? generatorId : DEFAULT_GENERATOR,
    allParams: Object.fromEntries([...GENERATORS.map((g) => g.id), generatorId].filter((id) => findGenerator(id)).map((id) => [id, defaultParams(id)])),
    palette: DEFAULT_PALETTE,
    seed: 1000,
  };
}

export const useStudio = (generatorId?: string) =>
  React.useReducer(studioReducer, undefined, () => initialStudio(generatorId));

// ── File formats (unchanged from web Lumen) ────────────────────────────────

export const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "custom";

export function sceneOf(s: Studio): PortableScene {
  return {
    format: "nexis-lumen-scene",
    version: 1,
    palette: s.palette,
    // mouseStrength stays in the format so web Lumen and Nexis still read the file. The pointer warp is gone, so it is always 0.
    scene: { generator: s.generatorId, seed: s.seed, params: s.allParams[s.generatorId], mouseStrength: 0 },
  };
}

export const sceneFilename = (s: Studio) => `${s.generatorId}-${s.seed}.nexis-lumen-scene.json`;

export function paletteFile(p: Palette) {
  return { payload: { format: "nexis-lumen-palette", version: 1, palette: { name: p.name, colors: p.colors } }, filename: `${slug(p.name)}.nexis-lumen.json` };
}

export function handoffFile(s: Studio, label: string) {
  const trimmed = label.trim();
  if (!trimmed || trimmed.length > 80) throw new Error("The workspace label needs 1 to 80 characters");
  return {
    payload: {
      format: "nexis-lumen-workspace",
      version: 1,
      workspace: { label: trimmed, scenePath: `lumen/${s.generatorId}-${s.seed}.nexis-lumen-scene.json` },
      scene: sceneOf(s),
    },
    filename: `${s.generatorId}-${s.seed}.nexis-lumen-workspace.json`,
  };
}

/** Read any Lumen file: a scene, a workspace handoff, or a palette. */
export function readLumenFile(raw: unknown):
  | { kind: "scene"; scene: PortableScene; label?: string }
  | { kind: "palette"; palette: Palette } {
  const format = (raw as { format?: unknown } | null)?.format;
  if (format === "nexis-lumen-workspace") {
    const h = parseWorkspaceHandoff(raw);
    return { kind: "scene", scene: h.scene, label: h.workspace.label };
  }
  if (format === "nexis-lumen-scene") return { kind: "scene", scene: parsePortableScene(raw) };
  if (format === "nexis-lumen-palette") return { kind: "palette", palette: parsePortablePalette(raw) };
  throw new Error("That isn't a Lumen scene, handoff or palette file");
}
