import {
  clampView,
  DEFAULT_VIEW,
  type Size,
  type View,
  ZOOM_RANGE,
} from "./projection";

/**
 * What fingers do to the board's view. Pure arithmetic, so the feel can be
 * tested: the board only feeds it where the fingers were and are.
 *
 *   one finger   spin (sideways) and tilt (up and down), like turning an object in the hand
 *   two fingers  pinch to zoom, twist to turn, drag to move the picture
 */
export interface Point {
  x: number;
  y: number;
}

export interface Pair {
  a: Point;
  b: Point;
}

/** Degrees of spin for each pixel a finger moves sideways. */
export const SPIN_PER_PX = 0.4;
/** Degrees of tilt for each pixel a finger moves up or down. */
export const TILT_PER_PX = 0.25;
/** Fingers closer together than this are too jittery to read a pinch or twist from. */
const MIN_FINGER_GAP = 12;

/**
 * One finger moved by (dx, dy). The near edge of the pitch follows the finger
 * sideways, and dragging down tips the pitch toward a view from above.
 */
export function orbit(view: View, dx: number, dy: number): View {
  return {
    ...view,
    yaw: view.yaw - dx * SPIN_PER_PX,
    tilt: view.tilt + dy * TILT_PER_PX,
  };
}

/** One finger moved by (dx, dy) with the picture grabbed (Shift on a mouse). */
export function drag(view: View, dx: number, dy: number, size: Size): View {
  return clampView({
    ...view,
    panX: view.panX + dx / size.width,
    panY: view.panY + dy / size.height,
  });
}

const midpoint = ({ a, b }: Pair): Point => ({
  x: (a.x + b.x) / 2,
  y: (a.y + b.y) / 2,
});
const gap = ({ a, b }: Pair) => Math.hypot(b.x - a.x, b.y - a.y);
const angle = ({ a, b }: Pair) =>
  (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI;

/** The shortest turn from one angle to another, in degrees, between -180 and 180. */
export const shortestTurn = (from: number, to: number) =>
  ((((to - from) % 360) + 540) % 360) - 180;

/**
 * Two fingers moved from `from` to `to`. The spot between them stays under
 * them: it is zoomed about, turned about and carried along.
 */
export function twoFingers(view: View, from: Pair, to: Pair, size: Size): View {
  if (gap(from) < MIN_FINGER_GAP || gap(to) < MIN_FINGER_GAP) return view;

  const zoom = Math.min(
    ZOOM_RANGE.max,
    Math.max(ZOOM_RANGE.min, view.zoom * (gap(to) / gap(from))),
  );
  const grown = zoom / view.zoom;
  const before = midpoint(from);
  const after = midpoint(to);

  // The picture's offset in pixels, so the arithmetic below is about the screen.
  const offsetX = view.panX * size.width;
  const offsetY = view.panY * size.height;

  return clampView({
    ...view,
    zoom,
    yaw: view.yaw + shortestTurn(angle(from), angle(to)),
    // Zoom about the spot between the fingers, then follow it as it moves.
    panX:
      (offsetX +
        (1 - grown) * (before.x - size.width / 2 - offsetX) +
        (after.x - before.x)) /
      size.width,
    panY:
      (offsetY +
        (1 - grown) * (before.y - size.height / 2 - offsetY) +
        (after.y - before.y)) /
      size.height,
  });
}

/** A tap is quick and barely moves; two close together are a double-tap. */
export const TAP = {
  maxMs: 300,
  maxMovePx: 8,
  doubleMs: 350,
  doublePx: 40,
} as const;

export interface Tap {
  at: number;
  x: number;
  y: number;
}

export function isDoubleTap(previous: Tap | null, current: Tap): boolean {
  return (
    previous !== null &&
    current.at - previous.at <= TAP.doubleMs &&
    Math.hypot(current.x - previous.x, current.y - previous.y) <= TAP.doublePx
  );
}

/** What a double-tap does. */
export const RESET_VIEW: View = DEFAULT_VIEW;

/**
 * The spin left after a finger lets go, in degrees per millisecond: it keeps
 * turning a little and slows to a stop. `null` once it is too slow to see.
 */
export const COAST_HALF_LIFE_MS = 260;
export const COAST_MIN = 0.004;

/**
 * The fastest a flick may keep turning, in degrees per millisecond: a hard flick
 * should spin the pitch a good way, not several times round.
 */
export const MAX_SPIN = 0.5;
export const limitSpin = (velocity: number) =>
  Math.max(-MAX_SPIN, Math.min(MAX_SPIN, velocity));

export function coast(velocity: number, elapsedMs: number): number | null {
  const next = velocity * Math.pow(0.5, elapsedMs / COAST_HALF_LIFE_MS);
  return Math.abs(next) < COAST_MIN ? null : next;
}
