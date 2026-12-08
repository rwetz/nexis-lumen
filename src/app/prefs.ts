// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Lumen                               ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝
//
// App preferences, kept in localStorage and shared by every component that
// reads them (Settings writes, the rest re-render).

import * as React from "react";
import type { StillFormat } from "../lib/export";

export type ExportFormat = StillFormat | "webm" | "js";

export type Prefs = {
  showWelcome: boolean;
  /** Start paused when the OS asks for reduced motion. */
  respectReducedMotion: boolean;
  exportFormat: ExportFormat;
  /** Index into RESOLUTION_PRESETS, or -1 for the custom size. */
  exportPreset: number;
  customWidth: number;
  customHeight: number;
  clipSeconds: number;
  workspaceLabel: string;
  /** Composed generators kept from Discover (mix-… ids), newest first. */
  saved: string[];
};

export const DEFAULT_PREFS: Prefs = {
  showWelcome: true,
  respectReducedMotion: true,
  exportFormat: "png",
  exportPreset: 2,
  customWidth: 3840,
  customHeight: 2160,
  clipSeconds: 8,
  workspaceLabel: "My workspace",
  saved: [],
};

const KEY = "nexis-lumen.prefs.v1";
const listeners = new Set<() => void>();
let current: Prefs = (() => {
  try {
    return { ...DEFAULT_PREFS, ...JSON.parse(localStorage.getItem(KEY) ?? "{}") };
  } catch {
    return DEFAULT_PREFS;
  }
})();

export function setPrefs(patch: Partial<Prefs>) {
  current = { ...current, ...patch };
  try {
    localStorage.setItem(KEY, JSON.stringify(current));
  } catch {
    /* it just won't persist */
  }
  for (const l of listeners) l();
}

export const getPrefs = () => current;

export function usePrefs(): Prefs {
  return React.useSyncExternalStore(
    (l) => {
      listeners.add(l);
      return () => listeners.delete(l);
    },
    () => current,
  );
}
