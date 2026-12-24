import { PITCH } from './art/layers.generated';

/** How wide each patch of mud is, in the artwork's own units (the pitch is about 580 wide). */
export const CELL = 20;
/** Dollars paid for wiping away one whole patch of mud. A full pitch is worth roughly twenty dollars. */
export const DOLLARS_PER_LEVEL = 0.1;

export interface Cell {
  cx: number;
  cy: number;
  /** 0 is clean grass, 1 is thick mud. */
  level: number;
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

/** One patch for every square of the pitch, starting partly muddy so there is something to clean at once. */
export function createField(rand: () => number = Math.random): Cell[] {
  const xs = PITCH.map((p) => p[0]);
  const ys = PITCH.map((p) => p[1]);
  const x0 = Math.min(...xs);
  const y0 = Math.min(...ys);
  const cells: Cell[] = [];
  for (let y = y0 + CELL / 2; y < Math.max(...ys); y += CELL) {
    for (let x = x0 + CELL / 2; x < Math.max(...xs); x += CELL) {
      if (onPitch(x, y))
        cells.push({
          cx: x,
          cy: y,
          level: rand() < 0.55 ? 0.5 + rand() * 0.5 : 0,
        });
    }
  }
  return cells;
}

/** Makes `count` random patches muddier. */
export function grow(cells: Cell[], count: number, step: number, rand: () => number = Math.random): void {
  for (let i = 0; i < count; i++) {
    const cell = cells[Math.floor(rand() * cells.length)];
    if (cell) cell.level = Math.min(1, cell.level + step);
  }
}

/**
 * Wipes at a point: every patch within `radius` loses mud, more at the centre than at the edge.
 * Returns how much mud was removed, in whole patches, which is what the player is paid for.
 */
export function wipe(cells: Cell[], x: number, y: number, radius: number, strength: number): number {
  let removed = 0;
  for (const cell of cells) {
    if (cell.level <= 0) continue;
    const d = Math.hypot(cell.cx - x, cell.cy - y);
    if (d > radius) continue;
    const take = Math.min(cell.level, strength * (1 - (d / radius) * 0.6));
    cell.level -= take;
    removed += take;
  }
  return removed;
}

/** How clean the pitch is, from 0 (all mud) to 1 (spotless). */
export function cleanliness(cells: Cell[]): number {
  if (cells.length === 0) return 1;
  return 1 - cells.reduce((sum, c) => sum + c.level, 0) / cells.length;
}

/** Mud drawn in quarter steps, so a patch is only redrawn when it visibly changes. */
export const quantise = (level: number): number => Math.round(level * 4);

export const formatDollars = (amount: number): string => `$${amount.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
