// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Lumen                               ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝
//
// Preset palettes, by category. Picking one applies it and closes.

import * as React from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, Select, SelectContent, SelectItem, SelectTrigger, SelectValue, cn, GlassScope } from "@nexis/design";
import { PALETTES, PALETTE_CATEGORIES, type Palette, type PaletteCategory } from "../lib/palettes";

export function PaletteDialog({
  open,
  onOpenChange,
  current,
  onPick,
}: {
  open: boolean;
  onOpenChange: (o: boolean) => void;
  current: Palette;
  onPick: (p: Palette) => void;
}) {
  const [category, setCategory] = React.useState<PaletteCategory>(PALETTE_CATEGORIES[0]);
  return (
    // Solid, not glass: text over a bright live wallpaper must stay readable (RULES R6.17).
    <GlassScope glass={false}>
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl" data-solid="">
        <DialogHeader>
          <DialogTitle>Palettes</DialogTitle>
          <DialogDescription>Every generator samples its colours from the palette, in order.</DialogDescription>
        </DialogHeader>
        {/* Twelve categories do not fit a segmented bar at dialog width (SCAFFOLD-ISSUES #34). */}
        <Select value={category} onValueChange={(v) => setCategory(v as PaletteCategory)}>
          <SelectTrigger aria-label="Category" className="w-56">
            <SelectValue />
          </SelectTrigger>
          <SelectContent>
            {PALETTE_CATEGORIES.map((c) => (
              <SelectItem key={c} value={c}>
                {c} ({PALETTES[c].length})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        <div className="grid max-h-[50vh] grid-cols-2 gap-2 overflow-y-auto nexis-scrollbar sm:grid-cols-3">
          {PALETTES[category].map((p) => {
            const selected = p.name === current.name && p.colors.join() === current.colors.join();
            return (
              <button
                key={p.name}
                type="button"
                aria-pressed={selected}
                onClick={() => {
                  onPick(p);
                  onOpenChange(false);
                }}
                className={cn(
                  "flex flex-col gap-2 rounded-lg border p-2 text-left text-ui hover:bg-muted",
                  selected ? "border-foreground/60" : "border-border",
                )}
              >
                <span className="flex h-8 overflow-hidden rounded-md" aria-hidden>
                  {p.colors.map((c, i) => (
                    <span key={i} className="flex-1" style={{ background: c }} />
                  ))}
                </span>
                <span className="truncate">{p.name}</span>
              </button>
            );
          })}
        </div>
      </DialogContent>
    </Dialog>
    </GlassScope>
  );
}
