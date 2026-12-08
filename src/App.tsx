// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Lumen                               ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝
//
// Started from the @nexis/design `workbench` template: generators in the tree,
// the live canvas as the document, the inspector on the right. Settings take
// the whole window. Addresses: #/g/<generator> and #/settings/<section>, and
// nexis-lumen://g/<generator> from outside (the hub links by URL scheme).

import { AppLogo } from "./AppLogo";
import * as React from "react";
import {
  GlassBackdrop,
  CommandPalette,
  Empty,
  EmptyDescription,
  EmptyHeader,
  EmptyTitle,
  fmtShortcut,
  Icon,
  IN_TAURI,
  MOD_KEY,
  ResizableHandle,
  ResizablePanel,
  ResizablePanelGroup,
  StatusBar,
  StatusItem,
  TitleBar,
  toast,
  Tree,
  type TreeNode,
  useCommandPaletteShortcut,
  WindowResizeEdges,
} from "@nexis/design";
import { onOpenUrl, getCurrent } from "@tauri-apps/plugin-deep-link";
import { WallpaperEngine } from "./lib/webgl/engine";
import { GENERATORS, GROUPS, findGenerator, getGenerator } from "./lib/generators";
import { randomPalette } from "./lib/palettes";
import { exportEmbedHTML, exportStill, recordWebM, RESOLUTION_PRESETS } from "./lib/export";
import { handoffFile, paletteFile, readLumenFile, sceneFilename, sceneOf, slug, useStudio } from "./app/studio";
import { openJson, revealLastSaved, saveJson } from "./app/files";
import { getPrefs, setPrefs, usePrefs } from "./app/prefs";
import { Inspector, type InspectorTab } from "./app/Inspector";
import { PaletteDialog } from "./app/PaletteDialog";
import { Settings, type SettingsSection } from "./app/Settings";
import { Welcome } from "./app/Welcome";
import { Discover } from "./app/Discover";

// The sidebar: Discover, the hand-written groups, then saved mixes (and the
// mix being looked at, until it is saved).
function sidebarTree(saved: string[], current: string): TreeNode[] {
  const mixes = current.startsWith("mix-") && !saved.includes(current) ? [current, ...saved] : saved;
  return [
    { id: "discover", label: "Discover", icon: "sparkle" },
    ...GROUPS.map((g) => ({ id: `group:${g.id}`, label: g.label, children: g.generators.map((d) => ({ id: d.id, label: d.name, icon: "image" as const })) })),
    ...(mixes.length
      ? [{
          id: "group:saved",
          label: "Saved",
          children: mixes.flatMap((id) => {
            const def = findGenerator(id);
            return def ? [{ id, label: def.name, icon: "star" as const, meta: saved.includes(id) ? undefined : "Not saved" }] : [];
          }),
        }]
      : []),
  ];
}
const SECTIONS: SettingsSection[] = ["general", "appearance", "export", "about"];
const randomSeed = () => Math.floor(Math.random() * 10000);

type Route = { page: "studio"; generator?: string } | { page: "discover" } | { page: "settings"; section: SettingsSection };

function parseRoute(href: string): Route {
  const path = href.replace(/^nexis-lumen:\/\/|^.*#\//, "").replace(/^\/+/, "");
  const [head, arg] = path.split("/");
  if (head === "settings") return { page: "settings", section: SECTIONS.includes(arg as SettingsSection) ? (arg as SettingsSection) : "general" };
  if (head === "discover") return { page: "discover" };
  if (head === "g" && arg && findGenerator(arg)) return { page: "studio", generator: arg };
  return { page: "studio" };
}

export default function App() {
  const prefs = usePrefs();
  const start = React.useMemo(() => parseRoute(window.location.hash), []);
  const [studio, dispatch] = useStudio(start.page === "studio" ? start.generator : undefined);
  const [page, setPage] = React.useState<"studio" | "discover" | "settings">(start.page);
  const [section, setSection] = React.useState<SettingsSection>(start.page === "settings" ? start.section : "general");
  const reduced = React.useMemo(() => window.matchMedia("(prefers-reduced-motion: reduce)").matches, []);
  const [playing, setPlaying] = React.useState(() => !(reduced && getPrefs().respectReducedMotion));
  const [tab, setTab] = React.useState<InspectorTab>("controls");
  const [paletteOpen, setPaletteOpen] = React.useState(false);
  const [presetsOpen, setPresetsOpen] = React.useState(false);
  const [welcomeOpen, setWelcomeOpen] = React.useState(() => getPrefs().showWelcome);
  const [busy, setBusy] = React.useState<{ label: string; frac?: number } | null>(null);
  const [error, setError] = React.useState<string | null>(null);
  const [maxExport, setMaxExport] = React.useState(0);
  useCommandPaletteShortcut(() => setPaletteOpen((o) => !o));

  const canvasRef = React.useRef<HTMLCanvasElement>(null);
  const engineRef = React.useRef<WallpaperEngine | null>(null);
  const generator = React.useMemo(() => getGenerator(studio.generatorId), [studio.generatorId]);
  const params = studio.allParams[studio.generatorId];

  // ── Routing ────────────────────────────────────────────────────────────
  const go = React.useCallback(
    (r: Route) => {
      if (r.page === "settings") {
        setSection(r.section);
        setPage("settings");
      } else if (r.page === "discover") {
        setPage("discover");
      } else {
        setPage("studio");
        if (r.generator) dispatch({ type: "generator", id: r.generator });
      }
    },
    [dispatch],
  );
  React.useEffect(() => {
    const hash = page === "settings" ? `#/settings/${section}` : page === "discover" ? "#/discover" : `#/g/${studio.generatorId}`;
    if (window.location.hash !== hash) history.replaceState(null, "", hash);
  }, [page, section, studio.generatorId]);
  React.useEffect(() => {
    const onHash = () => go(parseRoute(window.location.hash));
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [go]);
  React.useEffect(() => {
    if (!IN_TAURI) return;
    let off: (() => void) | undefined;
    void getCurrent().then((urls) => urls?.[0] && go(parseRoute(urls[0])));
    void onOpenUrl((urls) => urls[0] && go(parseRoute(urls[0]))).then((u) => (off = u));
    return () => off?.();
  }, [go]);

  // ── Engine ─────────────────────────────────────────────────────────────
  // The canvas lives only on the studio page; the engine follows it.
  React.useEffect(() => {
    const canvas = canvasRef.current;
    if (page !== "studio" || !canvas) return;
    let engine: WallpaperEngine | null = null;
    try {
      engine = new WallpaperEngine(canvas);
      engineRef.current = engine;
      setMaxExport(engine.maxExportSize());
      setError(null);
    } catch (e) {
      setError((e as Error).message);
    }
    return () => {
      engine?.dispose();
      engineRef.current = null;
    };
  }, [page]);
  React.useEffect(() => {
    const e = engineRef.current;
    if (!e) return;
    try {
      e.setGenerator(generator);
      e.setParams(studio.allParams[generator.id]);
      e.setColors(studio.palette.colors);
      e.setSeed(studio.seed);
      e.setPlaying(playing);
    } catch (err) {
      setError((err as Error).message);
    }
    // Everything is pushed again when the generator or page changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [generator, page]);
  React.useEffect(() => { engineRef.current?.setParams(params); }, [params]);
  React.useEffect(() => { engineRef.current?.setColors(studio.palette.colors); }, [studio.palette]);
  React.useEffect(() => { engineRef.current?.setSeed(studio.seed); }, [studio.seed]);
  React.useEffect(() => { engineRef.current?.setPlaying(playing); }, [playing]);

  // Space pauses, as in web Lumen, unless a control has focus.
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      if (e.code !== "Space" || page !== "studio" || t?.closest("input, textarea, select, button, [role=slider], [role=treeitem], [role=dialog], [contenteditable]")) return;
      e.preventDefault();
      setPlaying((p) => !p);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [page]);

  // Mod+O / Mod+S / Mod+E, as the palette lists them. Refs keep the latest
  // closures without re-binding the listener on every render.
  const keys = React.useRef({ open: () => {}, save: () => {}, exp: () => {} });
  React.useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (!(e.ctrlKey || e.metaKey) || e.altKey || e.shiftKey) return;
      const k = e.key.toLowerCase();
      if (k === "o") keys.current.open();
      else if (k === "s") keys.current.save();
      else if (k === "e") keys.current.exp();
      else return;
      e.preventDefault();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  // ── Actions ────────────────────────────────────────────────────────────
  const fail = (e: unknown, fallback: string) => toast.error(e instanceof Error ? e.message : fallback);
  const saved = (ok: boolean, what: string) => {
    if (!ok) return;
    toast.success(`${what} saved`, IN_TAURI ? { action: { label: "Show in folder", onClick: () => void revealLastSaved() } } : undefined);
  };

  const reroll = () => dispatch({ type: "seed", seed: randomSeed() });
  const randomColours = () => dispatch({ type: "palette", palette: randomPalette() });
  const openFile = async () => {
    try {
      const raw = await openJson();
      if (raw === null) return;
      const file = readLumenFile(raw);
      if (file.kind === "palette") {
        dispatch({ type: "palette", palette: file.palette });
        toast.success(`Palette "${file.palette.name}" applied`);
      } else {
        dispatch({ type: "scene", scene: file.scene });
        if (file.label) setPrefs({ workspaceLabel: file.label });
        toast.success("Scene opened");
      }
    } catch (e) {
      fail(e, "Couldn't open that file");
    }
  };
  const saveScene = async () => {
    try {
      saved(await saveJson(sceneOf(studio), sceneFilename(studio)), "Scene");
    } catch (e) {
      fail(e, "Couldn't save the scene");
    }
  };
  const savePalette = async () => {
    try {
      const f = paletteFile(studio.palette);
      saved(await saveJson(f.payload, f.filename), "Palette");
    } catch (e) {
      fail(e, "Couldn't save the palette");
    }
  };
  const saveHandoff = async () => {
    try {
      const f = handoffFile(studio, prefs.workspaceLabel);
      saved(await saveJson(f.payload, f.filename), "Handoff");
    } catch (e) {
      fail(e, "Couldn't save the handoff");
    }
  };
  const doExport = async () => {
    const engine = engineRef.current;
    const canvas = canvasRef.current;
    if (!engine || !canvas || busy) return;
    const p = getPrefs();
    const base = `${generator.id}-${slug(studio.palette.name)}-${studio.seed}`;
    try {
      if (p.exportFormat === "js") {
        setBusy({ label: "Building the embed page" });
        saved(await exportEmbedHTML(engine.snapshot(), base), "Embed page");
      } else if (p.exportFormat === "webm") {
        const was = playing;
        setPlaying(true);
        engine.setPlaying(true);
        const ok = await recordWebM(canvas, p.clipSeconds, base, (t) =>
          setBusy({ label: `Recording ${t.toFixed(1)} of ${p.clipSeconds} s`, frac: t / p.clipSeconds }),
        );
        if (!was) setPlaying(false);
        saved(ok, "Clip");
      } else {
        const [w, h] = p.exportPreset < 0 ? [p.customWidth, p.customHeight] : [RESOLUTION_PRESETS[p.exportPreset].width, RESOLUTION_PRESETS[p.exportPreset].height];
        setBusy({ label: `Rendering ${w} × ${h}` });
        await new Promise((r) => setTimeout(r, 30)); // let the label paint before the heavy read
        saved(await exportStill(engine, w, h, p.exportFormat, base), "Image");
      }
    } catch (e) {
      fail(e, "Export failed");
    } finally {
      setBusy(null);
    }
  };

  const exportNow = () => {
    go({ page: "studio" });
    setTab("export");
    void doExport();
  };
  keys.current = { open: () => void openFile(), save: () => void saveScene(), exp: exportNow };

  const [expanded, setExpanded] = React.useState<Set<string>>(() => new Set([...GROUPS.map((g) => `group:${g.id}`), "group:saved"]));
  const tree = React.useMemo(() => sidebarTree(prefs.saved, studio.generatorId), [prefs.saved, studio.generatorId]);
  const selectNode = (id: string) => {
    if (id === "discover") go({ page: "discover" });
    else if (!id.startsWith("group:")) go({ page: "studio", generator: id });
  };

  return (
    <div data-app-shell className="flex h-full flex-col bg-background text-foreground">
      <GlassBackdrop />
      <WindowResizeEdges />
      <TitleBar
        brand={<AppLogo className="size-[18px]" />}
        title="Lumen"
        center={
          <button
            type="button"
            onClick={() => setPaletteOpen(true)}
            className="flex h-7 w-full max-w-sm items-center gap-2 rounded-full bg-muted/70 px-3 text-ui text-muted-foreground hover:bg-muted hover:text-foreground"
          >
            <Icon name="search" size="xs" /> <span className="flex-1 text-left">Find a generator or command</span>
          </button>
        }
      />
      {page === "settings" ? (
        <div className="min-h-0 flex-1">
          <Settings section={section} onSection={setSection} onClose={() => setPage("studio")} />
        </div>
      ) : (
        <ResizablePanelGroup orientation="horizontal" className="min-h-0 flex-1">
          <ResizablePanel defaultSize="18%" minSize="12%" className="bg-sidebar">
            <div className="flex h-9 items-center px-3 text-caption font-medium tracking-wide text-muted-foreground uppercase">Generators</div>
            <div className="h-[calc(100%-2.25rem)] overflow-y-auto nexis-scrollbar">
              <Tree label="Generators" nodes={tree} expanded={expanded} onExpandedChange={setExpanded} selected={page === "discover" ? "discover" : studio.generatorId} onSelect={selectNode} />
            </div>
          </ResizablePanel>
          <ResizableHandle />
          <ResizablePanel defaultSize="58%" minSize="30%">
            {page === "discover" ? (
              <Discover colors={studio.palette.colors} current={studio.generatorId} onOpen={(id) => go({ page: "studio", generator: id })} />
            ) : (
            <div className="relative h-full">
              <canvas ref={canvasRef} aria-label={`${generator.name}: ${generator.tagline}`} className="block size-full" />
              {error && (
                <Empty className="absolute inset-0 bg-background">
                  <EmptyHeader>
                    <EmptyTitle>Lumen can't draw here</EmptyTitle>
                    <EmptyDescription>{error}</EmptyDescription>
                  </EmptyHeader>
                </Empty>
              )}
            </div>
            )}
          </ResizablePanel>
          <ResizableHandle />
          <ResizablePanel defaultSize="24%" minSize="16%" className="bg-sidebar/40">
            <Inspector
              tab={tab}
              onTab={setTab}
              studio={studio}
              generator={generator}
              dispatch={dispatch}
              onReroll={reroll}
              onPickPalette={() => setPresetsOpen(true)}
              onRandomPalette={randomColours}
              onOpenFile={openFile}
              onSaveScene={saveScene}
              onSavePalette={savePalette}
              onSaveHandoff={saveHandoff}
              onExport={doExport}
              busy={busy}
              maxExport={maxExport}
            />
          </ResizablePanel>
        </ResizablePanelGroup>
      )}
      <StatusBar
        left={
          page === "studio" ? (
            <>
              <StatusItem icon={playing ? "pause" : "play"} onClick={() => setPlaying((p) => !p)}>
                {playing ? "Pause" : "Play"}
              </StatusItem>
              <StatusItem icon="shuffle" onClick={reroll}>
                Seed {studio.seed}
              </StatusItem>
              <StatusItem icon="eyedropper" onClick={() => setPresetsOpen(true)}>
                {studio.palette.name}
              </StatusItem>
            </>
          ) : undefined
        }
        right={
          <>
            {busy && <StatusItem live>{busy.label}</StatusItem>}
            <StatusItem icon="settings" onClick={() => (page === "settings" ? setPage("studio") : go({ page: "settings", section }))}>
              {page === "settings" ? "Studio" : "Settings"}
            </StatusItem>
          </>
        }
      />
      <PaletteDialog open={presetsOpen} onOpenChange={setPresetsOpen} current={studio.palette} onPick={(p) => dispatch({ type: "palette", palette: p })} />
      <Welcome open={welcomeOpen && page === "studio"} onOpenChange={setWelcomeOpen} generatorName={generator.name} />
      <CommandPalette
        open={paletteOpen}
        onOpenChange={setPaletteOpen}
        commands={[
          ...GENERATORS.map((g) => ({ id: `g:${g.id}`, label: g.name, group: "Generators", icon: "image" as const, run: () => go({ page: "studio", generator: g.id }) })),
          { id: "discover", label: "Discover generators", group: "Generators", icon: "sparkle", run: () => go({ page: "discover" }) },
          ...prefs.saved.flatMap((id) => {
            const def = findGenerator(id);
            return def ? [{ id: `g:${id}`, label: def.name, group: "Saved", icon: "star" as const, run: () => go({ page: "studio", generator: id }) }] : [];
          }),
          { id: "play", label: playing ? "Pause" : "Play", group: "Studio", icon: playing ? "pause" : "play", shortcut: "Space", run: () => setPlaying((p) => !p) },
          { id: "seed", label: "New seed", group: "Studio", icon: "shuffle", run: reroll },
          { id: "reset", label: "Reset the generator's controls", group: "Studio", icon: "revert", run: () => dispatch({ type: "resetParams" }) },
          { id: "presets", label: "Choose a palette", group: "Palette", icon: "grid", run: () => setPresetsOpen(true) },
          { id: "random", label: "Random palette", group: "Palette", icon: "shuffle", run: randomColours },
          { id: "open", label: "Open scene or palette", group: "File", icon: "folder-open", shortcut: fmtShortcut(MOD_KEY, "O"), run: () => void openFile() },
          { id: "save", label: "Save scene", group: "File", icon: "save", shortcut: fmtShortcut(MOD_KEY, "S"), run: () => void saveScene() },
          { id: "palette-out", label: "Export palette to Nexis", group: "File", icon: "nexis", run: () => void savePalette() },
          { id: "handoff", label: "Save workspace handoff", group: "File", icon: "send", run: () => void saveHandoff() },
          { id: "export", label: "Export", group: "File", icon: "download", shortcut: fmtShortcut(MOD_KEY, "E"), run: exportNow },
          { id: "tab-controls", label: "Show controls", group: "View", icon: "tools", run: () => setTab("controls") },
          { id: "tab-palette", label: "Show palette", group: "View", icon: "eyedropper", run: () => setTab("palette") },
          { id: "tab-export", label: "Show export", group: "View", icon: "export", run: () => setTab("export") },
          { id: "welcome", label: "Show the welcome card", group: "Help", icon: "info", run: () => { go({ page: "studio" }); setWelcomeOpen(true); } },
          ...SECTIONS.map((s) => ({ id: `settings:${s}`, label: `Settings: ${s[0].toUpperCase()}${s.slice(1)}`, group: "Settings", icon: "settings" as const, run: () => go({ page: "settings", section: s }) })),
        ]}
      />
    </div>
  );
}
