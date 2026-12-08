// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Lumen                               ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝
//
// The file formats are shared with web Lumen and with Nexis, so they must not
// drift: write each kind, read it back, and refuse what isn't a Lumen file.

import { describe, expect, it } from "vitest";
import { GENERATORS } from "../src/lib/generators";
import { handoffFile, initialStudio, paletteFile, readLumenFile, sceneOf, studioReducer } from "../src/app/studio";

const studio = studioReducer(initialStudio("moire"), { type: "seed", seed: 4242 });

describe("Lumen files round-trip", () => {
  it.each([
    ["scene", () => sceneOf(studio)],
    ["handoff", () => handoffFile(studio, "Desk").payload],
    ["palette", () => paletteFile(studio.palette).payload],
  ])("%s", (_, make) => {
    const back = readLumenFile(JSON.parse(JSON.stringify(make())));
    if (back.kind === "palette") expect(back.palette).toEqual(studio.palette);
    else expect(back.scene).toEqual(sceneOf(studio));
  });

  it("reads a scene written by web Lumen", () => {
    const g = GENERATORS.find((x) => x.id === "contour")!;
    const params = Object.fromEntries(g.params.map((p) => [p.uniform, p.default]));
    const web = { format: "nexis-lumen-scene", version: 1, palette: { name: "Web", colors: ["#000000", "#ffffff"] }, scene: { generator: "contour", seed: 7, params, mouseStrength: 0.5 } };
    expect(readLumenFile(web)).toMatchObject({ kind: "scene", scene: { scene: { generator: "contour", seed: 7 } } });
  });

  it.each([
    [{ format: "something-else", version: 1 }],
    [{ format: "nexis-lumen-palette", version: 1, palette: { name: "x", colors: ["#fff"] } }],
    [{ format: "nexis-lumen-scene", version: 2 }],
  ])("refuses %j", (raw) => {
    expect(() => readLumenFile(raw)).toThrow();
  });
});

describe("palette edits stay within 2 to 8 colours", () => {
  it("won't drop below two or grow past eight", () => {
    let s = studioReducer(initialStudio(), { type: "palette", palette: { name: "Two", colors: ["#000000", "#ffffff"] } });
    s = studioReducer(s, { type: "removeColor", index: 0 });
    expect(s.palette.colors).toHaveLength(2);
    for (let i = 0; i < 10; i++) s = studioReducer(s, { type: "addColor" });
    expect(s.palette.colors).toHaveLength(8);
  });
});

describe("composed generators", () => {
  it("round-trip through their id and a scene file", async () => {
    const { recipeId, parseRecipe, randomRecipe } = await import("../src/lib/generators/compose");
    const r = randomRecipe({}, () => 0.5);
    expect(parseRecipe(recipeId(r))).toEqual(r);
    const s = studioReducer(initialStudio(), { type: "generator", id: recipeId(r) });
    expect(s.generatorId).toBe(recipeId(r));
    const back = readLumenFile(JSON.parse(JSON.stringify(sceneOf(s))));
    expect(back.kind === "scene" && back.scene.scene.generator).toBe(recipeId(r));
  });

  it("refuses ids that name no part", async () => {
    const { parseRecipe } = await import("../src/lib/generators/compose");
    expect(parseRecipe("mix-waves-fold-nope")).toBeNull();
    expect(studioReducer(initialStudio(), { type: "generator", id: "mix-a-b-c" }).generatorId).toBe(initialStudio().generatorId);
  });
});
