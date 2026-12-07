// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Lumen                               ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝
//
// Settings, on the design system's settings layout (RULES R4.2). Every change
// applies at once.

import {
  Button,
  Icon,
  GlassTintControl,
  InterfaceSizeControl,
  listBuiltinThemes,
  NumberInput,
  PropertyList,
  Segmented,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  SettingRow,
  SettingsGroup,
  SettingsLayout,
  SettingsPage,
  SidebarNav,
  Slider,
  Switch,
  useTheme,
} from "@nexis/design";
import pkg from "../../package.json?raw";
import { RESOLUTION_PRESETS } from "../lib/export";
import { GENERATORS } from "../lib/generators";
import { DEFAULT_PREFS, setPrefs, usePrefs, type ExportFormat } from "./prefs";

export type SettingsSection = "general" | "appearance" | "export" | "about";

const VERSION = (JSON.parse(pkg) as { version: string }).version;

export function Settings({ section, onSection, onClose }: { section: SettingsSection; onSection: (s: SettingsSection) => void; onClose: () => void }) {
  return (
    <SettingsLayout
      nav={
        <SidebarNav
          label="Settings"
          value={section}
          onChange={onSection}
          sections={[
            {
              items: [
                { id: "general", label: "General", icon: "settings" },
                { id: "appearance", label: "Appearance", icon: "theme" },
                { id: "export", label: "Export", icon: "download" },
                { id: "about", label: "About", icon: "info" },
              ],
            },
          ]}
          footer={
            <Button variant="ghost" size="sm" className="w-full justify-start" onClick={onClose}>
              <Icon name="chevron-left" /> Back to the studio
            </Button>
          }
        />
      }
    >
      {section === "general" && <General key="general" />}
      {section === "appearance" && <Appearance key="appearance" />}
      {section === "export" && <ExportDefaults key="export" />}
      {section === "about" && <About key="about" />}
    </SettingsLayout>
  );
}

function General() {
  const prefs = usePrefs();
  return (
    <SettingsPage title="General" description="How Lumen starts and moves.">
      <SettingsGroup>
        <SettingRow label="Welcome card" description="Show the welcome card when Lumen starts." htmlFor="show-welcome">
          <Switch id="show-welcome" checked={prefs.showWelcome} onCheckedChange={(v) => setPrefs({ showWelcome: v })} />
        </SettingRow>
        <SettingRow label="Reduced motion" description="Start paused when the system asks for less motion. Press Space to play." htmlFor="reduced">
          <Switch id="reduced" checked={prefs.respectReducedMotion} onCheckedChange={(v) => setPrefs({ respectReducedMotion: v })} />
        </SettingRow>
        <SettingRow label="Mouse warp" description="How strongly new scenes bend toward the pointer." align="stretch">
          <Slider aria-label="Mouse warp" value={[prefs.mouseStrength]} min={0} max={1} step={0.01} onValueChange={([v]) => setPrefs({ mouseStrength: v })} />
        </SettingRow>
      </SettingsGroup>
    </SettingsPage>
  );
}

function Appearance() {
  const theme = useTheme();
  return (
    <SettingsPage title="Appearance" description="How Lumen's panels look. Wallpapers keep their own palette.">
      <SettingsGroup>
        <SettingRow label="Mode" description="Follow the system, or always light or dark.">
          <Segmented
            label="Mode"
            value={theme.mode}
            onChange={theme.setMode}
            segments={[
              { id: "light", label: "Light", icon: "theme-light" },
              { id: "dark", label: "Dark", icon: "theme-dark" },
              { id: "system", label: "System", icon: "computer" },
            ]}
          />
        </SettingRow>
        <SettingRow label="Theme" description="The palette for the app's panels." htmlFor="theme" align="stretch">
          <Select value={theme.themeId} onValueChange={theme.setThemeId}>
            <SelectTrigger id="theme" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              {listBuiltinThemes().map((t) => (
                <SelectItem key={t.id} value={t.id}>
                  <span
                    aria-hidden
                    className="size-2.5 shrink-0 rounded-full"
                    style={{ background: t.variants[theme.resolvedMode]?.colors?.ring ?? t.variants[theme.resolvedMode]?.colors?.primary ?? "var(--brand)" }}
                  />
                  {t.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </SettingRow>
        <SettingRow label="Interface size" description="Auto follows the window's width." align="stretch">
          <InterfaceSizeControl />
        </SettingRow>
        <SettingRow label="Glass" description="Panels as frosted glass over the wallpaper." align="stretch">
          <GlassTintControl />
        </SettingRow>
        <SettingRow label="High contrast" description="On top of any theme. Follows the OS under System." htmlFor="contrast" align="stretch">
          <Select value={theme.contrast} onValueChange={(v) => theme.setContrast(v as typeof theme.contrast)}>
            <SelectTrigger id="contrast" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="system">System</SelectItem>
              <SelectItem value="standard">Off</SelectItem>
              <SelectItem value="high">On</SelectItem>
            </SelectContent>
          </Select>
        </SettingRow>
      </SettingsGroup>
    </SettingsPage>
  );
}

function ExportDefaults() {
  const prefs = usePrefs();
  return (
    <SettingsPage title="Export" description="What the Export tab starts with.">
      <SettingsGroup>
        <SettingRow label="Format" htmlFor="format" align="stretch">
          <Select value={prefs.exportFormat} onValueChange={(v) => setPrefs({ exportFormat: v as ExportFormat })}>
            <SelectTrigger id="format" className="w-full">
              <SelectValue />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="png">PNG image</SelectItem>
              <SelectItem value="jpg">JPEG image</SelectItem>
              <SelectItem value="webp">WebP image</SelectItem>
              <SelectItem value="webm">WebM clip</SelectItem>
              <SelectItem value="js">Embed page (HTML)</SelectItem>
            </SelectContent>
          </Select>
        </SettingRow>
        <SettingRow label="Still size" htmlFor="size" align="stretch">
          <Select value={String(prefs.exportPreset)} onValueChange={(v) => setPrefs({ exportPreset: Number(v) })}>
            <SelectTrigger id="size" className="w-full">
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
        </SettingRow>
        <SettingRow label="Clip length" description="WebM clips record in real time.">
          <NumberInput value={prefs.clipSeconds} onChange={(v) => setPrefs({ clipSeconds: v })} min={3} max={30} step={1} decimals={0} suffix="s" />
        </SettingRow>
        <SettingRow label="Defaults" description="Put every export setting back.">
          <Button
            variant="outline"
            size="sm"
            onClick={() =>
              setPrefs({
                exportFormat: DEFAULT_PREFS.exportFormat,
                exportPreset: DEFAULT_PREFS.exportPreset,
                customWidth: DEFAULT_PREFS.customWidth,
                customHeight: DEFAULT_PREFS.customHeight,
                clipSeconds: DEFAULT_PREFS.clipSeconds,
              })
            }
          >
            Reset
          </Button>
        </SettingRow>
      </SettingsGroup>
    </SettingsPage>
  );
}

function About() {
  return (
    <SettingsPage title="About" description="Generative wallpapers from WebGL2 shaders, in the Nexis family.">
      <PropertyList
        items={[
          { label: "Lumen", value: VERSION, mono: true },
          { label: "Generators", value: GENERATORS.length, mono: true },
          { label: "Link scheme", value: "nexis-lumen://g/<generator>", mono: true },
          { label: "Source", value: "github.com/rwetz/nexis-lumen", mono: true },
        ]}
      />
    </SettingsPage>
  );
}
