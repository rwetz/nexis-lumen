// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Lumen                               ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝
//
// First run: one sentence on what Lumen is, one action (RULES R10.4), over a
// generator that is already drawing behind it.

import { Button, Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, Icon, Switch, GlassScope } from "@nexis/design";
import { AppLogo } from "../AppLogo";
import { setPrefs, usePrefs } from "./prefs";

export function Welcome({ open, onOpenChange, generatorName }: { open: boolean; onOpenChange: (o: boolean) => void; generatorName: string }) {
  const prefs = usePrefs();
  return (
    // Solid, not glass: text over a bright live wallpaper must stay readable (RULES R6.17).
    <GlassScope glass={false}>
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-md" data-solid="">
        <DialogHeader className="items-start gap-3">
          <AppLogo className="size-10 text-brand" />
          <DialogTitle>Welcome to Lumen</DialogTitle>
          <DialogDescription>
            Animated wallpapers drawn by shaders. Pick a generator on the left, shape it on the right, and export a still up to 8K, a clip, or a
            live embed. That's {generatorName} behind this card.
          </DialogDescription>
        </DialogHeader>
        <Button variant="brand" onClick={() => onOpenChange(false)}>
          <Icon name="arrow-right" /> Start
        </Button>
        <label className="flex items-center gap-2 text-ui text-muted-foreground">
          <Switch size="sm" checked={prefs.showWelcome} onCheckedChange={(v) => setPrefs({ showWelcome: v })} />
          Show this when Lumen starts
        </label>
      </DialogContent>
    </Dialog>
    </GlassScope>
  );
}
