export interface ParamDef {
  key: string;
  label: string;
  uniform: string;
  min: number;
  max: number;
  step: number;
  default: number;
}

export type CategoryId =
  | "flow"
  | "tiling"
  | "recursion"
  | "fractal"
  | "harmonics"
  | "structure";

export interface CategoryDef {
  id: CategoryId;
  label: string;
  blurb: string;
}

// The taxonomy the UI groups generators by. DESIGNS.md tracks which designs
// live in (or are planned for) each family.
export const CATEGORIES: CategoryDef[] = [
  { id: "flow", label: "Flow", blurb: "Noise fields & gradients" },
  { id: "tiling", label: "Tiling", blurb: "Mosaics & tessellations" },
  { id: "recursion", label: "Recursion", blurb: "Subdivision & space-filling" },
  { id: "fractal", label: "Fractal", blurb: "Self-similar & hyperbolic" },
  { id: "harmonics", label: "Harmonics", blurb: "Curves, waves & spirals" },
  { id: "structure", label: "Structure", blurb: "Surfaces & volume slices" },
];

export interface GeneratorDef {
  id: string;
  name: string;
  tagline: string;
  category: CategoryId;
  fragment: string; // body appended after FRAG_HEADER
  params: ParamDef[];
}

import { fluid } from "./fluid";
import { waves } from "./waves";
import { geometric } from "./geometric";
import { fractal } from "./fractal";
import { aurora } from "./aurora"; // nexis-ok: no-rainbow generator name
import { mesh } from "./mesh";
import { voronoi } from "./voronoi";
import { contour } from "./contour";
import { quadtree } from "./quadtree";
import { prism } from "./prism";
import { sierpinski } from "./sierpinski";
import { kaleido } from "./kaleido";
import { apollonian } from "./apollonian";
import { julia } from "./julia";
import { pack } from "./pack";
import { hilbert } from "./hilbert";
import { poincare } from "./poincare";
import { gyroid } from "./gyroid";
import { quasicrystal } from "./quasicrystal";
import { moire } from "./moire";
import { phyllotaxis } from "./phyllotaxis";
import { truchet } from "./truchet";
import { flower } from "./flower";
import { interference } from "./interference";
import { rose } from "./rose";
import { spiro } from "./spiro";
import { isocubes } from "./isocubes";
import { glyphs } from "./glyphs";

export const GENERATORS: GeneratorDef[] = [
  // flow
  fluid,
  mesh,
  waves,
  aurora, // nexis-ok: no-rainbow generator name
  contour,
  // tiling
  geometric,
  prism,
  voronoi,
  truchet,
  quasicrystal,
  flower,
  glyphs,
  // recursion
  sierpinski,
  quadtree,
  pack,
  hilbert,
  kaleido,
  // fractal
  fractal,
  julia,
  apollonian,
  poincare,
  // harmonics
  rose,
  spiro,
  phyllotaxis,
  interference,
  moire,
  // structure
  gyroid,
  isocubes,
];

export function getGenerator(id: string): GeneratorDef {
  return GENERATORS.find((g) => g.id === id) ?? GENERATORS[0];
}

export function generatorsInCategory(cat: CategoryId): GeneratorDef[] {
  return GENERATORS.filter((g) => g.category === cat);
}
