// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Lumen                               ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝
//
// Files in and out. In the desktop app: native Save and Open dialogs, written
// and read through the fs plugin (the dialog adds the chosen path to the fs
// scope). In a browser: a download, and a hidden file input.

import { IN_TAURI } from "@nexis/design";
import { open, save } from "@tauri-apps/plugin-dialog";
import { readTextFile, writeFile } from "@tauri-apps/plugin-fs";
import { revealItemInDir } from "@tauri-apps/plugin-opener";
import { saveFile, setSaver } from "../lib/export";

const FILTERS: Record<string, { name: string; extensions: string[] }> = {
  png: { name: "PNG image", extensions: ["png"] },
  jpg: { name: "JPEG image", extensions: ["jpg", "jpeg"] },
  webp: { name: "WebP image", extensions: ["webp"] },
  webm: { name: "WebM video", extensions: ["webm"] },
  html: { name: "Web page", extensions: ["html"] },
  json: { name: "Lumen file", extensions: ["json"] },
};

/** The last file the desktop app wrote, so "Show in folder" has a target. */
export let lastSaved: string | null = null;

if (IN_TAURI) {
  setSaver(async (blob, filename) => {
    const ext = filename.split(".").pop() ?? "";
    const path = await save({ defaultPath: filename, filters: FILTERS[ext] ? [FILTERS[ext]] : [] });
    if (!path) return false;
    await writeFile(path, new Uint8Array(await blob.arrayBuffer()));
    lastSaved = path;
    return true;
  });
}

export async function saveJson(payload: unknown, filename: string): Promise<boolean> {
  return saveFile(new Blob([JSON.stringify(payload, null, 2)], { type: "application/json" }), filename);
}

export async function revealLastSaved() {
  if (IN_TAURI && lastSaved) await revealItemInDir(lastSaved);
}

/** Lumen's JSON files are small; anything bigger is not one of them. */
const MAX_BYTES = 64_000;

/** Ask for a JSON file and return its parsed contents, or null if cancelled. */
export async function openJson(): Promise<unknown | null> {
  if (IN_TAURI) {
    const path = await open({ multiple: false, directory: false, filters: [FILTERS.json] });
    if (!path) return null;
    const text = await readTextFile(path);
    if (text.length > MAX_BYTES) throw new Error("That file is too large to be a Lumen file");
    return JSON.parse(text);
  }
  const file = await new Promise<File | null>((resolve) => {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = ".json,application/json";
    input.onchange = () => resolve(input.files?.[0] ?? null);
    input.oncancel = () => resolve(null);
    input.click();
  });
  if (!file) return null;
  if (file.size > MAX_BYTES) throw new Error("That file is too large to be a Lumen file");
  return JSON.parse(await file.text());
}
