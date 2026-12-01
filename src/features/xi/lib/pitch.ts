import { PITCH } from "./projection";

/** The pitch's markings and grass, as shapes in metres from its centre. */
export type Shape = [number, number][];

/**
 * How big a player is, as a share of the pitch's smaller side on screen. The
 * board and the exported picture both use it, so they match.
 */
export const PLAYER_SIZE = 0.15;

const HALF_L = PITCH.length / 2;
const HALF_W = PITCH.width / 2;

const rect = (x0: number, y0: number, x1: number, y1: number): Shape => [
  [x0, y0],
  [x1, y0],
  [x1, y1],
  [x0, y1],
  [x0, y0],
];

function arc(
  cx: number,
  cy: number,
  r: number,
  from: number,
  to: number,
  steps = 40,
): Shape {
  const out: Shape = [];
  for (let i = 0; i <= steps; i++) {
    const a = from + ((to - from) * i) / steps;
    out.push([cx + r * Math.cos(a), cy + r * Math.sin(a)]);
  }
  return out;
}

const BOX = { width: 40.32, depth: 16.5 };
const SIX = { width: 18.32, depth: 5.5 };
const SPOT = 11;
const CIRCLE = 9.15;
const GOAL = { width: 7.32, depth: 2.2 };

/** Both ends are the same shapes, mirrored: `end` is 1 for the near goal, -1 for the far. */
function endMarkings(end: 1 | -1): Shape[] {
  const line = end * HALF_L;
  const toward = (depth: number) => line - end * depth;
  const spotY = toward(SPOT);

  // The penalty arc is the part of a circle round the spot that is outside the box.
  const arcPoints = arc(0, spotY, CIRCLE, 0, Math.PI * 2, 120).filter(
    ([, y]) => end * (y - toward(BOX.depth)) < 0,
  );
  // Order the kept points so the arc is one run, not two halves.
  arcPoints.sort((a, b) => a[0] - b[0]);

  return [
    rect(-BOX.width / 2, line, BOX.width / 2, toward(BOX.depth)),
    rect(-SIX.width / 2, line, SIX.width / 2, toward(SIX.depth)),
    arcPoints,
  ];
}

/** White markings. */
export const LINES: Shape[] = [
  rect(-HALF_W, -HALF_L, HALF_W, HALF_L),
  [
    [-HALF_W, 0],
    [HALF_W, 0],
  ],
  arc(0, 0, CIRCLE, 0, Math.PI * 2, 72),
  ...endMarkings(1),
  ...endMarkings(-1),
];

/** Small round spots: the centre and both penalty marks. */
export const SPOTS: [number, number][] = [
  [0, 0],
  [0, HALF_L - SPOT],
  [0, -(HALF_L - SPOT)],
];

/** Goals just behind each goal line: [outline, which end]. */
export const GOALS: Shape[] = ([1, -1] as const).map((end) =>
  rect(
    -GOAL.width / 2,
    end * HALF_L,
    GOAL.width / 2,
    end * (HALF_L + GOAL.depth),
  ),
);

/** Mown stripes across the pitch, alternating, from the far goal line to the near. */
export const STRIPE_COUNT = 12;
export function stripe(index: number): Shape {
  const step = PITCH.length / STRIPE_COUNT;
  const y0 = -HALF_L + index * step;
  return rect(-HALF_W, y0, HALF_W, y0 + step);
}

/** The border of the ground round the pitch. */
export const SURROUND: Shape = rect(
  -HALF_W - 7,
  -HALF_L - 7,
  HALF_W + 7,
  HALF_L + 7,
);
