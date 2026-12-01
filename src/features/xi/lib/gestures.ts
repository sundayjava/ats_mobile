import { PITCH } from "./pitch-size";
import {
  clampView,
  DEFAULT_VIEW,
  makeProjector,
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

/** A board this wide feels right at TILT_PER_PX; others scale with it, so a swipe across the board tilts the same on any screen. */
export const REFERENCE_WIDTH = 360;

/**
 * One finger moved from `from` to `to` (points in the pitch area): the spot of
 * grass that was under the finger stays under it.
 *
 * Turning is worked out from where on the grass the finger was and is, as angles
 * about the pitch's centre, so it is exactly 1:1 and follows the finger whichever
 * half of the pitch it is on. (Turning by "pixels moved sideways", as a mouse does,
 * makes the grass under a finger on the far half go the opposite way, which feels
 * like turning the wrong way, and a fixed number of degrees per pixel is too much
 * on a small board and too little on a large one.) Moving up or down tilts the pitch.
 *
 * Above the horizon (a very low camera) there is no grass under the finger to
 * follow, so it falls back to turning by the sideways distance.
 */
export function followFinger(
  view: View,
  from: Point,
  to: Point,
  size: Size,
): View {
  const camera = makeProjector(size, view);
  const before = camera.unproject(from.x, from.y);
  const after = camera.unproject(to.x, to.y);

  const tilt =
    view.tilt + ((to.y - from.y) * TILT_PER_PX * REFERENCE_WIDTH) / size.width;

  if (!before || !after) {
    return clampView({
      ...view,
      yaw: view.yaw - ((to.x - from.x) * SPIN_PER_PX * REFERENCE_WIDTH) / size.width,
      tilt,
    });
  }

  // Grass coordinates from the pitch's centre, in metres.
  const g0 = { x: (before.x - 0.5) * PITCH.width, y: (before.y - 0.5) * PITCH.length };
  const g1 = { x: (after.x - 0.5) * PITCH.width, y: (after.y - 0.5) * PITCH.length };

  // Too close to the centre to have a direction: nothing to turn about.
  if (Math.hypot(g0.x, g0.y) < 1 || Math.hypot(g1.x, g1.y) < 1) {
    return clampView({ ...view, tilt });
  }

  const wanted = (Math.atan2(g0.y, g0.x) * 180) / Math.PI;
  const angleUnder = (candidate: View) => {
    const spot = makeProjector(size, candidate).unproject(to.x, to.y);
    return spot
      ? (Math.atan2((spot.y - 0.5) * PITCH.length, (spot.x - 0.5) * PITCH.width) * 180) / Math.PI
      : null;
  };

  // The camera rescales the pitch to fit the screen as it turns, so the same screen point lands on
  // slightly different grass at each angle and one step is not exact. A few rounds of correction are.
  let yaw =
    view.yaw +
    shortestTurn(wanted, (Math.atan2(g1.y, g1.x) * 180) / Math.PI);
  for (let round = 0; round < 12; round++) {
    const now = angleUnder({ ...view, yaw, tilt });
    if (now === null) break;
    const miss = shortestTurn(wanted, now);
    if (Math.abs(miss) < 0.05) break;
    yaw += miss;
  }
  const turn = yaw - view.yaw;

  return clampView({ ...view, yaw: view.yaw + turn, tilt });
}
