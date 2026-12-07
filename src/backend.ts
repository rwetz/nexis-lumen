import { invoke } from "@tauri-apps/api/core";
import { IN_TAURI } from "@nexis/design";

/**
 * Call a Rust command. In a browser (no Tauri) it resolves `fallback` when one
 * is given, and rejects with a plain message when not, so a view can show
 * its error state instead of dying.
 */
export async function call<T>(command: string, args?: Record<string, unknown>, fallback?: T): Promise<T> {
  if (!IN_TAURI) {
    if (fallback !== undefined) return fallback;
    throw new Error(`"${command}" needs the desktop app`);
  }
  try {
    return await invoke<T>(command, args);
  } catch (e) {
    throw e instanceof Error ? e : new Error(String(e));
  }
}

export type AppInfo = { name: string; version: string };
export const appInfo = () => call<AppInfo>("app_info", undefined, { name: "browser", version: "0.0.0" });
