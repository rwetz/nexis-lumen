import type { Palette } from "./palettes";

const HEX = /^#[0-9a-fA-F]{6}$/;

export function parsePortablePalette(raw: unknown): Palette {
  if (typeof raw !== "object" || raw === null || Array.isArray(raw)) throw new Error("Palette must be a JSON object");
  const value = raw as Record<string, unknown>;
  if ((value.format !== "nexis-lumen-palette" && value.format !== "nexis-lumen-scene") || value.version !== 1) {
    throw new Error("Unsupported palette format or version");
  }
  const palette = value.palette;
  if (typeof palette !== "object" || palette === null || Array.isArray(palette)) throw new Error("Missing palette");
  const p = palette as Record<string, unknown>;
  if (typeof p.name !== "string" || !p.name.trim() || p.name.length > 80 ||
    !Array.isArray(p.colors) || p.colors.length < 2 || p.colors.length > 8 ||
    !p.colors.every((color) => typeof color === "string" && HEX.test(color))) {
    throw new Error("Palette needs a name and 2–8 six-digit hex colors");
  }
  return { name: p.name.trim(), colors: [...p.colors] };
}
