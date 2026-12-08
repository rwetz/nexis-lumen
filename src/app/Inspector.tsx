// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Lumen                               ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝
//
// The inspector: Controls (seed, the generator's params, mouse warp), Palette
// (swatches, presets, files) and Export (stills up to 8K, WebM, embed).

import * as React from "react";
import {
  Button,
  ColorPicker,
  ControlRow,
  Field,
  GlidingTabs,
  Icon,
  Input,
  NumberInput,
  PanelSection,
  Progress,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  Slider,
  Tooltip,
  TooltipContent,
  TooltipTrigger,
} from "@nexis/design";
import type { GeneratorDef } from "../lib/generators";
import { RESOLUTION_PRESETS } from "../lib/export";
import { MAX_COLORS, MAX_SEED, MIN_COLORS, defaultParams, type Studio, type StudioAction } from "./studio";
import { setPrefs, usePrefs, type ExportFormat } from "./prefs";

export type InspectorTab = "controls" | "palette" | "export";

type Props = {
  tab: InspectorTab;
  onTab: (t: InspectorTab) => void;
  studio: Studio;
  generator: GeneratorDef;
  dispatch: React.Dispatch<StudioAction>;
  onReroll: () => void;
  onPickPalette: () => void;
  onRandomPalette: () => void;
  onOpenFile: () => void;
  onSaveScene: () => void;
  onSavePalette: () => void;
  onSaveHandoff: () => void;
  onExport: () => void;
  busy: { label: string; frac?: number } | null;
  maxExport: number;
};

const FORMATS: { id: ExportFormat; label: string }[] = [
  { id: "png", label: "PNG image" },
  { id: "jpg", label: "JPEG image" },
  { id: "webp", label: "WebP image" },
  { id: "webm", label: "WebM clip" },
  { id: "js", label: "Embed page (HTML)" },
];

export function Inspector(p: Props) {
  return (
    <div className="flex h-full flex-col">
      <div className="flex h-9 shrink-0 items-center border-b border-border/60 px-3">
        <GlidingTabs
          label="Inspector"
          value={p.tab}
          onChange={p.onTab}
          tabs={[
            { id: "controls", label: "Controls", icon: "gauge" },
            { id: "palette", label: "Palette", icon: "brush" },
            { id: "export", label: "Export", icon: "download" },
          ]}
        />
      </div>
      <div className="min-h-0 flex-1 overflow-y-auto nexis-scrollbar">
        {p.tab === "controls" ? <Controls {...p} /> : p.tab === "palette" ? <PaletteTab {...p} /> : <ExportTab {...p} />}
      </div>
    </div>
  );
}

function Controls({ studio, generator, dispatch, onReroll }: Props) {
  const params = studio.allParams[generator.id];
  const defaults = defaultParams(generator.id);
  const edited = generator.params.some((d) => params[d.uniform] !== defaults[d.uniform]);
  return (
    <div className="flex flex-col gap-3 p-3">
      <div>
        <div className="text-ui font-medium">{generator.name}</div>
        <p className="text-ui text-muted-foreground">{generator.tagline}</p>
      </div>
      <PanelSection title="Seed">
        <div className="flex items-center gap-2">
          <NumberInput aria-label="Seed" value={studio.seed} onChange={(v) => dispatch({ type: "seed", seed: v })} min={0} max={MAX_SEED} step={1} decimals={0} />
          <Tooltip>
            <TooltipTrigger asChild>
              <Button variant="outline" size="icon-sm" aria-label="New seed" onClick={onReroll}>
                <Icon name="shuffle" />
              </Button>
            </TooltipTrigger>
            <TooltipContent>New seed</TooltipContent>
          </Tooltip>
        </div>
      </PanelSection>
      <PanelSection
        title="Shape"
        actions={
          edited ? (
            <Button variant="ghost" size="xs" onClick={() => dispatch({ type: "resetParams" })}>
              Reset all
            </Button>
          ) : undefined
        }
      >
        <div className="flex flex-col gap-2">
          {generator.params.map((d) => (
            <ControlRow
              key={d.uniform}
              label={d.label}
              edited={params[d.uniform] !== d.default}
              onReset={() => dispatch({ type: "param", uniform: d.uniform, value: d.default })}
              value={fmt(params[d.uniform], d.step)}
            >
              <Slider className="w-full"
                aria-label={d.label}
                value={[params[d.uniform]]}
                min={d.min}
                max={d.max}
                step={d.step}
                onValueChange={([v]) => dispatch({ type: "param", uniform: d.uniform, value: v })}
              />
            </ControlRow>
          ))}
        </div>
      </PanelSection>
      <PanelSection title="Pointer">
        <ControlRow
          label="Mouse warp"
          hint="How strongly the field bends toward the pointer. Exports leave it out."
          edited={studio.mouseStrength !== 0.5}
          onReset={() => dispatch({ type: "mouse", value: 0.5 })}
          value={fmt(studio.mouseStrength, 0.01)}
        >
          <Slider className="w-full" aria-label="Mouse warp" value={[studio.mouseStrength]} min={0} max={1} step={0.01} onValueChange={([v]) => dispatch({ type: "mouse", value: v })} />
        </ControlRow>
      </PanelSection>
    </div>
  );
}

function PaletteTab({ studio, dispatch, onPickPalette, onRandomPalette, onOpenFile, onSaveScene, onSavePalette, onSaveHandoff }: Props) {
  const prefs = usePrefs();
  const { colors } = studio.palette;
  return (
    <div className="flex flex-col gap-3 p-3">
      <PanelSection title={studio.palette.name}>
        <div className="flex flex-col gap-2">
          {colors.map((c, i) => (
            <div key={i} className="flex items-center justify-between gap-2">
              <ColorPicker
                label={`Colour ${i + 1}`}
                value={c}
                onChange={(hex) => dispatch({ type: "color", index: i, hex })}
                swatches={colors.filter((_, j) => j !== i)}
              />
              <Button
                variant="ghost"
                size="icon-xs"
                aria-label={`Remove colour ${i + 1}`}
                disabled={colors.length <= MIN_COLORS}
                onClick={() => dispatch({ type: "removeColor", index: i })}
              >
                <Icon name="minus" />
              </Button>
            </div>
          ))}
          <Button variant="outline" size="sm" disabled={colors.length >= MAX_COLORS} onClick={() => dispatch({ type: "addColor" })}>
            <Icon name="add" /> Add colour
          </Button>
        <div className="grid grid-cols-2 gap-2">
          <Button variant="secondary" size="sm" onClick={onPickPalette}>
            <Icon name="library" /> Presets
          </Button>
          <Button variant="secondary" size="sm" onClick={onRandomPalette}>
            <Icon name="shuffle" /> Random
          </Button>
        </div>
        </div>
      </PanelSection>
      <PanelSection title="Files">
        <div className="flex flex-col gap-2">
          <Button variant="outline" size="sm" onClick={onOpenFile}>
            <Icon name="folder-open" /> Open scene or palette
          </Button>
          <Button variant="outline" size="sm" onClick={onSaveScene}>
            <Icon name="save" /> Save scene
          </Button>
          <Button variant="outline" size="sm" onClick={onSavePalette}>
            <Icon name="theme" /> Export palette to Nexis
          </Button>
        </div>
      </PanelSection>
      <PanelSection title="Workspace handoff">
        <div className="flex flex-col gap-2">
          <Field label="Workspace label" hint="Nexis files the scene under this workspace's lumen folder.">
            <Input value={prefs.workspaceLabel} maxLength={80} onChange={(e) => setPrefs({ workspaceLabel: e.target.value })} />
          </Field>
          <Button variant="outline" size="sm" onClick={onSaveHandoff}>
            <Icon name="share" /> Save handoff
          </Button>
        </div>
      </PanelSection>
    </div>
  );
}

function ExportTab({ onExport, busy, maxExport }: Props) {
  const prefs = usePrefs();
  const still = prefs.exportFormat === "png" || prefs.exportFormat === "jpg" || prefs.exportFormat === "webp";
  const clipOk = typeof MediaRecorder !== "undefined" && MediaRecorder.isTypeSupported("video/webm");
  const custom = prefs.exportPreset < 0;
  const size = custom ? [prefs.customWidth, prefs.customHeight] : [RESOLUTION_PRESETS[prefs.exportPreset].width, RESOLUTION_PRESETS[prefs.exportPreset].height];
  const tooBig = still && maxExport > 0 && Math.max(size[0], size[1]) > maxExport;
  return (
    <div className="flex flex-col gap-3 p-3">
      <Field label="Format">
        <Select value={prefs.exportFormat} onValueChange={(v) => setPrefs({ exportFormat: v as ExportFormat })}>
          <SelectTrigger className="w-full">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {FORMATS.map((f) => (
              <SelectItem key={f.id} value={f.id} disabled={f.id === "webm" && !clipOk}>
                {f.label}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
      </Field>
      {still && (
        <>
          <Field label="Size" hint="Rendered at this exact size, not scaled up.">
            <Select value={String(prefs.exportPreset)} onValueChange={(v) => setPrefs({ exportPreset: Number(v) })}>
              <SelectTrigger className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {RESOLUTION_PRESETS.map((r, i) => (
                  <SelectItem key={r.label} value={String(i)}>
                    {r.label}
                  </SelectItem>
                ))}
                <SelectItem value="-1">Custom size</SelectItem>
              </SelectContent>
            </Select>
          </Field>
          {custom && (
            <div className="grid grid-cols-2 gap-2">
              <Field label="Width">
                <NumberInput value={prefs.customWidth} onChange={(v) => setPrefs({ customWidth: v })} min={16} max={16384} step={1} decimals={0} suffix="px" />
              </Field>
              <Field label="Height">
                <NumberInput value={prefs.customHeight} onChange={(v) => setPrefs({ customHeight: v })} min={16} max={16384} step={1} decimals={0} suffix="px" />
              </Field>
            </div>
          )}
        </>
      )}
      {prefs.exportFormat === "webm" && (
        <Field label="Length" hint="Records the live canvas in real time.">
          <NumberInput value={prefs.clipSeconds} onChange={(v) => setPrefs({ clipSeconds: v })} min={3} max={30} step={1} decimals={0} suffix="s" />
        </Field>
      )}
      {prefs.exportFormat === "js" && <p className="text-ui text-muted-foreground">A small HTML page that replays this exact scene as a live background.</p>}
      {tooBig && <p className="text-ui text-destructive">This GPU renders at most {maxExport}px per side. Pick a smaller size.</p>}
      {!clipOk && prefs.exportFormat === "webm" && <p className="text-ui text-destructive">This system can't record WebM.</p>}
      {busy ? (
        <div className="flex flex-col gap-2" aria-live="polite">
          <span className="text-ui text-muted-foreground">{busy.label}</span>
          {busy.frac !== undefined && <Progress value={busy.frac * 100} aria-label={busy.label} />}
        </div>
      ) : (
        <Button variant="brand" onClick={onExport} disabled={tooBig || (prefs.exportFormat === "webm" && !clipOk)}>
          <Icon name="download" /> Export
        </Button>
      )}
    </div>
  );
}

function fmt(v: number, step: number) {
  const decimals = step >= 1 ? 0 : Math.min(3, Math.ceil(-Math.log10(step)));
  return v.toFixed(decimals);
}
