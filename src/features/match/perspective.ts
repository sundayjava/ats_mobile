/**
 * A pitch seen from behind its own goal, tilted: the near end (the keeper's) is wide and the far end narrower.
 * The pitch is described in two numbers: `u` across it (0 left, 1 right) and `v` along it (0 the far goal line, 1 the near one).
 */
export interface Frame {
  left: number;
  top: number;
  width: number;
  height: number;
  /** How wide the far end is next to the near end. */
  far: number;
}

export interface Point {
  x: number;
  y: number;
  /** 1 at the near end, `far` at the far end: how big a player standing here is drawn. */
  scale: number;
}

export function project(frame: Frame, u: number, v: number): Point {
  const scale = frame.far + (1 - frame.far) * v;
  return { x: frame.left + frame.width / 2 + (u - 0.5) * frame.width * scale, y: frame.top + v * frame.height, scale };
}

const W = 68;
const L = 105;

const path = (frame: Frame, pts: readonly (readonly [number, number])[], close = false) =>
  pts
    .map(([u, v], i) => {
      const p = project(frame, u, v);
      return `${i === 0 ? 'M' : 'L'}${p.x.toFixed(1)} ${p.y.toFixed(1)}`;
    })
    .join('') + (close ? 'Z' : '');

/** A circle or an arc of the given radius in metres around a spot, as points in (u, v). */
function arc(centre: readonly [number, number], metres: number, from: number, to: number): [number, number][] {
  const out: [number, number][] = [];
  const steps = 32;
  for (let i = 0; i <= steps; i++) {
    const a = from + ((to - from) * i) / steps;
    out.push([centre[0] + (metres * Math.cos(a)) / W, centre[1] + (metres * Math.sin(a)) / L]);
  }
  return out;
}

/** The markings of the whole pitch as one path, plus the dots (spots) and the stripes as polygons. */
export function pitchShapes(frame: Frame) {
  const lines: string[] = [path(frame, [[0, 0], [1, 0], [1, 1], [0, 1]], true), path(frame, [[0, 0.5], [1, 0.5]]), path(frame, arc([0.5, 0.5], 9.15, 0, Math.PI * 2), true)];
  const spots: [number, number][] = [[0.5, 0.5]];
  for (const end of [0, 1]) {
    const flip = (v: number) => (end === 1 ? v : 1 - v);
    lines.push(path(frame, [[13.85 / W, flip(1)], [13.85 / W, flip(1 - 16.5 / L)], [54.15 / W, flip(1 - 16.5 / L)], [54.15 / W, flip(1)]]));
    lines.push(path(frame, [[24.84 / W, flip(1)], [24.84 / W, flip(1 - 5.5 / L)], [43.16 / W, flip(1 - 5.5 / L)], [43.16 / W, flip(1)]]));
    const spotV = flip(1 - 11 / L);
    spots.push([0.5, spotV]);
    // The "D" is the part of the circle round the spot that lies outside the box.
    const edge = Math.asin(5.5 / 9.15);
    const d = end === 1 ? arc([0.5, spotV], 9.15, -Math.PI + edge, -edge) : arc([0.5, spotV], 9.15, edge, Math.PI - edge);
    lines.push(path(frame, d));
  }
  const stripes: string[] = [];
  const bands = 10;
  for (let i = 0; i < bands; i += 2) stripes.push(path(frame, [[0, i / bands], [1, i / bands], [1, (i + 1) / bands], [0, (i + 1) / bands]], true));
  return { lines: lines.join(''), stripes: stripes.join(''), spots: spots.map(([u, v]) => project(frame, u, v)) };
}

/** Where each row of a formation stands along the pitch: the keeper near his goal, the others spread up to the attack. Row 0 is the keeper. */
export function rowDepths(rows: number): number[] {
  if (rows <= 1) return [0.9];
  const out = [0.9];
  const outfield = rows - 1;
  for (let i = 0; i < outfield; i++) out.push(0.72 - (outfield === 1 ? 0 : (i * 0.6) / (outfield - 1)));
  return out;
}
