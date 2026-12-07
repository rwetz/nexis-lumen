# Lumen

A Nexis-family desktop app: Tauri v2 + React 19 + Tailwind v4 on
[@nexis/design](https://github.com/rwetz/nexis-design), started from the
`workbench` template. Plugins wired: dialog, fs, store, clipboard-manager, opener, deep-link,
single-instance. Dev server port: 1620.

Read these before changing UI, in this order. They are in the installed package:

1. `node_modules/@nexis/design/AGENTS.md`: the rules (§2) and the API cheat
   sheet (§3, compile-checked: copy prop names from it).
2. `node_modules/@nexis/design/docs/RULES.md`: numbered rules, layout
   patterns, which overlay to use, the control for each idea, sizes to check.
3. `node_modules/@nexis/design/docs/BACKEND.md`: Rust commands, plugins,
   capabilities, persistence, long jobs.
4. `node_modules/@nexis/design/docs/BRANDING.md`: confirm the icon background
   and heptagram color with the user. Keep `AppLogo` as the shared mark
   and reuse the background and color in `assets/banner.svg`.

In short: colours only from tokens, one accent (`brand`), icons only via
`<Icon name>`, Inter only, sizes from the type list, selection is neutral,
every action in the `CommandPalette`, no emoji, no em dashes in text, window
and backend APIs only behind `IN_TAURI` (use `src/backend.ts`).

## Layout of this app

- `src/App.tsx`: the shell. Hash routes `#/g/<id>` and `#/settings/<section>`,
  `nexis-lumen://` deep links, keys, command palette, toasts.
- `src/app/`: studio state (`studio.ts`, a reducer), `Inspector.tsx`,
  `PaletteDialog.tsx`, `Settings.tsx`, `Welcome.tsx`, prefs (localStorage
  `nexis-lumen.prefs.v1`) and native save/open (`files.ts`).
- `src/lib/`: the WebGL2 engine, 28 generators, palettes (JSON), export.
- `src/backend.ts`: the one door to Rust. `call("command", args, fallback)`.
  Works in a browser (returns the fallback) so headless checks still run.
- `src/AppLogo.tsx`: the shared Nexis heptagram in chrome.
- `src-tauri/src/commands.rs`: Rust commands. A new one is three edits: the
  fn with `#[tauri::command]`, its name in `generate_handler![…]` in
  `lib.rs`, and a `call("name")` in the frontend.
- `src-tauri/capabilities/default.json`: what the window may do. A new
  plugin is four edits (npm dep, Cargo dep, `.plugin(…)` in lib.rs, a
  permission here). `pnpm check` fails if one is missing.

## Definition of done

```bash
pnpm verify      # nexis-design-check (rules + Tauri wiring), tsc, vite build
pnpm test        # vitest: file formats and limits
```

Then run it and look: `pnpm dev` in a browser (headless screenshots work, the
backend returns its fallbacks) or `pnpm tauri dev`. With `pnpm dev` running,
`pnpm look http://localhost:1620` (set `CHROMIUM` to Edge's msedge.exe on
Windows) opens it at 1024x768 up to 3840x2160, dark and light, and reports
console errors, sideways scroll, clipped text, small targets and unnamed
controls; open its screenshots too. Then every screen on one other theme and
high contrast.
Every list has a loading, an empty and an error state. Rust is checked in CI only (no local Rust builds). Report what you
verified by looking and what you could not (native chrome per OS, the Rust
build without WebKitGTK).

First run: `pnpm install && pnpm tauri icon src-tauri/icons/icon.png && pnpm tauri dev`.
