import { PITCH } from './art/layers.generated';

/** The rubbish left on the pitch after a match. Each batch holds one of every kind, so ten different things. */
export const LITTER_KINDS = ['bottle', 'bag', 'can', 'paper', 'cup', 'crisps', 'peel', 'newspaper', 'box', 'wrapper'] as const;
export type LitterKind = (typeof LITTER_KINDS)[number];

/** Dollars for picking up one piece. */
export const DOLLARS_PER_ITEM = 2;
/** Extra for leaving the pitch spotless. */
export const SPOTLESS_BONUS = 5;
/** How long the pitch stays clean before the next batch of rubbish is dropped. */
export const NEXT_BATCH_MS = 5 * 60 * 1000;

export interface LitterItem {
  id: string;
  kind: LitterKind;
  /** Where it lies, in the artwork's units. */
  x: number;
  y: number;
  /** A little turn, so no two look the same. */
  angle: number;
}

/** Whether a point lies on the pitch (the four-sided shape the artwork draws in perspective). */
export function onPitch(x: number, y: number): boolean {
  let inside = false;
  for (let i = 0, j = PITCH.length - 1; i < PITCH.length; j = i++) {
    const [xi, yi] = PITCH[i];
    const [xj, yj] = PITCH[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

/** How large a thing looks at a given depth: nearer the viewer (lower on screen) is bigger. */
export const sizeAt = (y: number): number => 0.8 + ((y - 250) / 220) * 0.5;

/** A fresh batch: one of every kind, scattered over the pitch with room between them. */
export function spawnLitter(rand: () => number = Math.random, batch = Date.now()): LitterItem[] {
  const items: LitterItem[] = [];
  const MARGIN = 26;
  const SPACING = 62;
  for (const kind of LITTER_KINDS) {
    for (let attempt = 0; attempt < 200; attempt++) {
      const x = 110 + rand() * 580;
      const y = 262 + rand() * 196;
      const roomy = onPitch(x - MARGIN, y) && onPitch(x + MARGIN, y) && onPitch(x, y - MARGIN * 0.5) && onPitch(x, y + MARGIN * 0.5);
      if (!roomy) continue;
      if (items.some((i) => Math.hypot(i.x - x, (i.y - y) * 1.6) < SPACING) && attempt < 199) continue;
      items.push({ id: `${batch}-${kind}`, kind, x, y, angle: (rand() - 0.5) * 70 });
      break;
    }
  }
  return items;
}

/** The pieces a brush at (x, y) with the given radius touches. Each piece counts a little wider than it looks, so a quick swipe catches it. */
export function touched(items: readonly LitterItem[], x: number, y: number, radius: number): LitterItem[] {
  return items.filter((i) => Math.hypot(i.x - x, i.y - y) <= radius + 14 * sizeAt(i.y));
}

export const formatDollars = (amount: number): string => `$${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
