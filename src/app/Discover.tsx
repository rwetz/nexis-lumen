// ╔══════════════════════════════════════╗
// ║  Ryan Wetzstein                      ║
// ║  Lumen                               ║
// ║  2026                                ║
// ╚══════════════════════════════════════╝
//
// Discover: a grid of random composed generators (source, transform, look),
// drawn in the current palette. Pin any part to explore around it, open one
// to tune it, and save the ones worth keeping to the sidebar.

import * as React from "react";
import {
  Alert,
  AlertDescription,
  AlertTitle,
  Button,
  CardBadge,
  Icon,
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
  ThumbnailCard,
  ThumbnailGrid,
  Toolbar,
  ToolbarSpacer,
} from "@nexis/design";
import { LOOKS, SOURCES, TRANSFORMS, composeGenerator, randomRecipe, recipeId, type Part, type Recipe } from "../lib/generators/compose";
import { renderThumbnail } from "../lib/webgl/thumbs";
import { usePrefs } from "./prefs";

const COUNT = 12;
const ANY = "any";

type Item = { id: string; name: string; meta: string; image: string | null };
type Batch = { kind: "ready"; items: Item[] } | { kind: "error"; message: string };

/** Twelve distinct recipes; falls back to repeats only when the pins leave fewer than twelve. */
function deal(pin: Partial<Recipe>): Recipe[] {
  const seen = new Set<string>();
  const out: Recipe[] = [];
  for (let tries = 0; out.length < COUNT && tries < 400; tries++) {
    const r = randomRecipe(pin);
    if (seen.has(recipeId(r)) && tries < 300) continue;
    seen.add(recipeId(r));
    out.push(r);
  }
  return out;
}

export function Discover({ colors, current, onOpen }: { colors: string[]; current: string; onOpen: (id: string) => void }) {
  const prefs = usePrefs();
  const [pin, setPin] = React.useState<Partial<Recipe>>({});
  const [deck, setDeck] = React.useState(0);
  const [batch, setBatch] = React.useState<Batch>({ kind: "ready", items: [] });

  // Deal a hand, then paint the thumbnails one per frame so the page stays live.
  React.useEffect(() => {
    const recipes = deal(pin);
    const items: Item[] = recipes.map((r) => {
      const def = composeGenerator(r);
      return { id: def.id, name: def.name, meta: def.tagline, image: null };
    });
    setBatch({ kind: "ready", items });
    let i = 0;
    let raf = 0;
    const seed = 1000 + deck;
    const step = () => {
      try {
        const image = renderThumbnail(composeGenerator(recipes[i]), { colors, seed });
        const at = i;
        setBatch((b) => (b.kind === "ready" ? { kind: "ready", items: b.items.map((it, j) => (j === at ? { ...it, image } : it)) } : b));
      } catch (e) {
        setBatch({ kind: "error", message: e instanceof Error ? e.message : "The preview could not be drawn" });
        return;
      }
      if (++i < recipes.length) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
    // colors is compared by value so a palette edit redraws, not every render
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [pin, deck, colors.join()]);

  const picker = (label: string, parts: Part[], key: keyof Recipe) => (
    <Select value={pin[key] ?? ANY} onValueChange={(v) => setPin((p) => ({ ...p, [key]: v === ANY ? undefined : v }))}>
      <SelectTrigger aria-label={label} className="w-36" size="sm">
        <SelectValue />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={ANY}>Any {label.toLowerCase()}</SelectItem>
        {parts.map((p) => (
          <SelectItem key={p.id} value={p.id}>
            {p.name}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );

  return (
    <div className="flex h-full min-h-0 flex-col">
      <Toolbar>
        {picker("Source", SOURCES, "source")}
        {picker("Transform", TRANSFORMS, "transform")}
        {picker("Look", LOOKS, "look")}
        <ToolbarSpacer />
        <Button variant="brand" size="sm" onClick={() => setDeck((d) => d + 1)}>
          <Icon name="shuffle" /> Shuffle
        </Button>
      </Toolbar>
      <div className="min-h-0 flex-1 overflow-y-auto p-4 nexis-scrollbar">
        {batch.kind === "error" ? (
          <Alert variant="destructive">
            <Icon name="alert-circle" />
            <AlertTitle>Lumen couldn't draw the previews</AlertTitle>
            <AlertDescription className="flex flex-col items-start gap-2">
              {batch.message}
              <Button size="sm" variant="secondary" onClick={() => setDeck((d) => d + 1)}>
                <Icon name="refresh" /> Retry
              </Button>
            </AlertDescription>
          </Alert>
        ) : (
          <ThumbnailGrid min="13rem" maxColumns={4}>
            {batch.items.map((it) => (
              <ThumbnailCard
                key={it.id}
                image={it.image}
                loading={!it.image}
                aspect="landscape"
                title={it.name}
                meta={it.meta}
                selected={it.id === current}
                overlay={prefs.saved.includes(it.id) ? <CardBadge>Saved</CardBadge> : undefined}
                onClick={() => onOpen(it.id)}
              />
            ))}
          </ThumbnailGrid>
        )}
      </div>
    </div>
  );
}
