<p align="center">
  <img src="assets/logo.svg" width="128" height="128" alt="Lumen logo: the frost heptagram on a dark glass tile, circled by a glacier-blue and a coral orbit ring">
</p>

<h1 align="center">Lumen</h1>

<p align="center">
  A <a href="https://github.com/rwetz/nexis-design">Nexis</a> studio for generative wallpapers:
  WebGL2 shader generators, hand-written and composed, tuned live, exported up to 8K.
</p>

<p align="center">
  <a href="https://github.com/rwetz/nexis-lumen/actions/workflows/ci.yml"><img src="https://github.com/rwetz/nexis-lumen/actions/workflows/ci.yml/badge.svg" alt="CI"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-3D3D42?labelColor=18181B" alt="License: MIT"></a>
</p>

![Lumen drawing the Aurora generator: amber and violet light curtains in the middle, the generator tree on the left, and Aurora's controls on the right](docs/main.png)

Lumen draws animated abstract wallpapers with fragment shaders: noise fields,
tilings, recursive subdivisions, fractals, harmonic curves and sliced 3D
surfaces. Pick a generator, shape it with its controls and a palette, then
export a still at the exact resolution you want, a WebM clip, or a small HTML
page that replays the scene as a live background. Palettes, scenes and
workspace handoffs move between Lumen and the Nexis terminal.

It is the desktop successor to the original web Lumen, rebuilt on
@nexis/design. Its file formats are unchanged, so files from either open in
the other.

## Features

- **Twelve hand-written generators in three groups.** Glass (the Nexis
  heptagram raymarched as woven glass, a cluster of three, a heptagram
  tunnel), Light (Veil, Shafts, Blinds, Silk) and Pattern (Contour,
  Quasicrystal, Kaleido, Interference, Moire).
- **Discover.** 252 composed generators, each a source field (waves,
  ripples, rings, terrain, spiral, heptagram, silk), a transform of space
  (plain, fold, tunnel, twist, warp, tile) and a look (bands, lines, glow,
  ink, dither, sheen). Shuffle a grid of previews in your palette, pin any
  part, open one to tune it and save it to the sidebar.
- **Live controls.** Seed with reroll and every parameter on a slider with
  reset.
- **Palettes.** 79 presets in twelve categories, a random pick, and
  2 to 8 colours you can edit one by one.
- **Export.**
  - PNG, JPEG or WebP stills from Full HD to 8K, phone and ultrawide, or a
    custom size, rendered offscreen at that exact size.
  - WebM clips of 3 to 30 seconds.
  - A self-contained HTML embed of a few KB.
- **Nexis exchange.**
  - Export a palette as `.nexis-lumen.json` for Nexis Settings, Themes.
  - Save a versioned scene file.
  - Save a workspace handoff that Nexis files under the workspace's `lumen/`
    folder.
  - Open any of the three, including palettes shared from Nexis.
- **Links.** `nexis-lumen://g/<generator>` opens Lumen on a generator, and the
  in-app address `#/g/<generator>` does the same.
- **Native files.** Save and Open use the system dialogs, and each save offers
  Show in folder.
- **Settings and welcome.**
  - Settings cover theme, mode, interface size, glass, high contrast and export
    defaults.
  - Lumen can start paused when the system asks for reduced motion.
  - A first-run welcome card introduces the app.

## Keys

| Keys | |
|---|---|
| <kbd>Space</kbd> | Play or pause |
| <kbd>Ctrl</kbd> <kbd>Shift</kbd> <kbd>P</kbd> | Command palette (every action) |
| <kbd>Ctrl</kbd> <kbd>O</kbd> | Open a scene, handoff or palette |
| <kbd>Ctrl</kbd> <kbd>S</kbd> | Save the scene |
| <kbd>Ctrl</kbd> <kbd>E</kbd> | Export with the Export tab's settings |

On macOS, <kbd>Cmd</kbd> takes the place of <kbd>Ctrl</kbd>.

## Install

### Download

No release yet. Tagging `v*` runs the release workflow, which builds Windows,
macOS and Linux bundles into a draft release.

### From source

Needs Node 22+, pnpm and a Rust toolchain.

```bash
pnpm install
pnpm tauri dev
```

## Configuration

Settings live in the app (the gear in the status bar, or <kbd>Ctrl</kbd> <kbd>Shift</kbd>
<kbd>P</kbd> then "Settings").

| Setting | Default | |
|---|---|---|
| Welcome card | On | Show the welcome card at start |
| Reduced motion | On | Start paused when the OS asks for less motion |
| Mouse warp | 0.50 | Pointer pull for new scenes |
| Export format | PNG | PNG, JPEG, WebP, WebM or embed |
| Still size | 4K UHD | Any preset, or a custom size up to the GPU's limit |
| Clip length | 8 s | 3 to 30 seconds |

| File | Format id |
|---|---|
| Scene | `nexis-lumen-scene` v1 |
| Workspace handoff | `nexis-lumen-workspace` v1 |
| Palette | `nexis-lumen-palette` v1 |

WebM recording needs `MediaRecorder` support. It works in WebView2 on Windows.
Where the system webview can't record, the option is disabled.

## Development

| Task | Command |
|---|---|
| Browser dev server (no Rust) | `pnpm dev` (port 1620) |
| Desktop app | `pnpm tauri dev` |
| Rules, typecheck, build | `pnpm verify` |
| Tests | `pnpm test` |
| Layout and accessibility probe | `pnpm look http://localhost:1620` |

| Path | What lives there |
|---|---|
| `src/lib/webgl/` | The WebGL2 engine: render loop, uniforms, offscreen stills, context-loss recovery |
| `src/lib/generators/` | One file per generator: shader body and parameter list |
| `src/lib/palettes.json` | Preset palettes (content, outside the theme-token rules) |
| `src/lib/export.ts` | Stills, WebM and embed, through a swappable saver |
| `src/app/` | Studio state, inspector, palette dialog, settings, welcome, native files |
| `src-tauri/` | The Tauri shell: dialog, fs, store, clipboard, opener, deep-link, single-instance |

To add a generator, create `src/lib/generators/<id>.ts` exporting a
`GeneratorDef`, then add it to `GENERATORS` in `src/lib/generators/index.ts`.

## License

MIT. See [LICENSE](LICENSE).

---

<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/brand/heptagram-white.svg">
    <img src="docs/brand/heptagram-black.svg" alt="heptagram" width="48">
  </picture>
</p>
