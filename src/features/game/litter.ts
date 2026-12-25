import { PITCH } from './art/layers.generated';

/** What a crowd leaves behind. Each day's mess is ten different things picked from these twenty. */
export const LITTER_KINDS = [
  'bottle',
  'bag',
  'can',
  'paper',
  'cup',
  'crisps',
  'peel',
  'newspaper',
  'box',
  'wrapper',
  'ticket',
  'programme',
  'scarf',
  'horn',
  'popcorn',
  'sock',
  'glove',
  'carton',
  'tape',
  'flag',
] as const;
/** How many pieces lie on the pitch each day. */
export const BATCH_SIZE = 10;
export type LitterKind = (typeof LITTER_KINDS)[number];

/** Dollars paid once, when the last piece is picked up and the pitch is clean. Nothing is paid for single pieces. */
export const CLEANUP_REWARD = 25;

/** A number for the local calendar day, the same all day and different tomorrow. */
export const dayNumber = (now: number): number => {
  const d = new Date(now);
  return Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / 86400000);
};

/** The local calendar day written YYYY-MM-DD: what the server is told, so a day pays only once. */
export const localDay = (now: number): string => {
  const d = new Date(now);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
};

/** Midnight at the start of the next local day: when the next mess is dropped, as if another match had been played. */
export const startOfNextDay = (now: number): number => {
  const d = new Date(now);
  return new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1).getTime();
};

/** Today's ten kinds: the same for everyone on the same day, different from day to day. */
export function kindsForDay(day: number): LitterKind[] {
  let seed = ((Math.abs(day) * 2654435761) % 2147483646) + 1;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  const pool = [...LITTER_KINDS];
  for (let i = pool.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [pool[i], pool[j]] = [pool[j], pool[i]];
  }
  return pool.slice(0, BATCH_SIZE);
}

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

/** A fresh batch: today's ten kinds, scattered over the pitch with room between them. */
export function spawnLitter(rand: () => number = Math.random, batch = Date.now(), kinds: readonly LitterKind[] = kindsForDay(dayNumber(batch))): LitterItem[] {
  const items: LitterItem[] = [];
  const MARGIN = 26;
  const SPACING = 62;
  for (const kind of kinds) {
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
