import paletteData from "./palettes.json";

export interface Palette {
  name: string;
  colors: string[];
}

export type PaletteCategory =
  | "Vivid"
  | "Pastel"
  | "Purple"
  | "Blue"
  | "Red"
  | "Green"
  | "Warm"
  | "Cream"
  | "Dark"
  | "Retro"
  | "Black & White"
  | "Common";

// Preset palettes are wallpaper content, not interface colour, so they live in
// palettes.json (outside the token rules).
export const PALETTES = paletteData as Record<PaletteCategory, Palette[]>;

export const PALETTE_CATEGORIES = Object.keys(PALETTES) as PaletteCategory[];

export const DEFAULT_PALETTE = PALETTES.Vivid[3]; // Fluid Vivid Red

export function randomPalette(): Palette {
  const all = PALETTE_CATEGORIES.flatMap((c) => PALETTES[c]);
  return all[Math.floor(Math.random() * all.length)];
}

export function hexToRgb01(hex: string): [number, number, number] {
  const h = hex.replace("#", "");
  const v = parseInt(
    h.length === 3 ? h.split("").map((c) => c + c).join("") : h,
    16
  );
  return [((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255];
}
