export interface ParamDef {
  key: string;
  label: string;
  uniform: string;
  min: number;
  max: number;
  step: number;
  default: number;
}

export interface GeneratorDef {
  id: string;
  name: string;
  tagline: string;
  fragment: string; // body appended after FRAG_HEADER
  params: ParamDef[];
}

import { contour } from "./contour";
import { quasicrystal } from "./quasicrystal";
import { kaleido } from "./kaleido";
import { interference } from "./interference";
import { moire } from "./moire";
import { veil } from "./veil";
import { shafts } from "./shafts";
import { blinds } from "./blinds";
import { silk } from "./silk";
import { glassMark, glassCluster, heptaTunnel } from "./glass";
import { composeGenerator, parseRecipe } from "./compose";

export interface GeneratorGroup {
  id: string;
  label: string;
  generators: GeneratorDef[];
}

// The hand-written generators, in the groups the sidebar shows. Composed ones
// (mix-…) are built on demand by findGenerator.
export const GROUPS: GeneratorGroup[] = [
  { id: "glass", label: "Glass", generators: [glassMark, glassCluster, heptaTunnel] },
  { id: "light", label: "Light", generators: [veil, shafts, blinds, silk] },
  { id: "pattern", label: "Pattern", generators: [contour, quasicrystal, kaleido, interference, moire] },
];

export const GENERATORS: GeneratorDef[] = GROUPS.flatMap((g) => g.generators);

export const DEFAULT_GENERATOR = glassMark.id;

/** A hand-written generator or a composed one, or null if the id names neither. */
export function findGenerator(id: string): GeneratorDef | null {
  const hit = GENERATORS.find((g) => g.id === id);
  if (hit) return hit;
  const recipe = parseRecipe(id);
  return recipe ? composeGenerator(recipe) : null;
}

export function getGenerator(id: string): GeneratorDef {
  return findGenerator(id) ?? GENERATORS[0];
}
