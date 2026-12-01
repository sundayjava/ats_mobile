
import { PITCH as CAMERA_PITCH } from "../projection";
import { PITCH as SIZE_PITCH } from "../pitch-size";
import { followFinger, REFERENCE_WIDTH } from "../gestures";
import {
  coast,
  drag,
  isDoubleTap,
  limitSpin,
  MAX_SPIN,
  orbit,
  type Pair,
  shortestTurn,
  SPIN_PER_PX,
  TILT_PER_PX,
  twoFingers,
} from "../gestures";
import {
  DEFAULT_VIEW,
  FREE_PAN,
  makeProjector,
  type View,
} from "../projection";

const size = { width: 400, height: 400 };
const pair = (ax: number, ay: number, bx: number, by: number): Pair => ({
  a: { x: ax, y: ay },
  b: { x: bx, y: by },
});

describe("one finger", () => {
  it("spins the pitch with the finger: the near edge goes the way the finger goes", () => {
    const view = orbit(DEFAULT_VIEW, 100, 0);
    expect(view.yaw).toBeCloseTo(-100 * SPIN_PER_PX);

    // With the pitch turned that way, the near end has moved to the right.
    const before = makeProjector(size, DEFAULT_VIEW).project(0.5, 1);
    const after = makeProjector(size, {
      ...view,
      yaw: ((view.yaw % 360) + 360) % 360,
    }).project(0.5, 1);
    expect(after.x).toBeGreaterThan(before.x);
  });

  it("tilts: dragging down looks from higher, dragging up from lower", () => {
    expect(orbit(DEFAULT_VIEW, 0, 40).tilt).toBeCloseTo(
      DEFAULT_VIEW.tilt + 40 * TILT_PER_PX,
    );
    expect(orbit(DEFAULT_VIEW, 0, -40).tilt).toBeLessThan(DEFAULT_VIEW.tilt);
  });

  it("does nothing for no movement", () => {
    expect(orbit(DEFAULT_VIEW, 0, 0)).toEqual(DEFAULT_VIEW);
  });

  it("moves the picture when grabbed, by a share of the area, but only as far as it can go", () => {
    const zoomed: View = { ...DEFAULT_VIEW, zoom: 2 };
    // 40px of a 400px-wide area is a tenth of it; 100px of a 400px-high one a quarter.
    const moved = drag(zoomed, 40, -100, size);
    expect(moved.panX).toBeCloseTo(0.1);
    expect(moved.panY).toBeCloseTo(-0.25);
    expect(drag(zoomed, 99999, 0, size).panX).toBeCloseTo(
      (2 - 1) / 2 + FREE_PAN,
    );
    // Not zoomed in it can only be nudged.
    expect(drag(DEFAULT_VIEW, 5000, 5000, size)).toMatchObject({
      panX: FREE_PAN,
      panY: FREE_PAN,
    });
  });
});

describe("two fingers", () => {
  it("zooms by how much the fingers spread", () => {
    const view = twoFingers(
      DEFAULT_VIEW,
      pair(150, 200, 250, 200),
      pair(100, 200, 300, 200),
      size,
    );
    expect(view.zoom).toBeCloseTo(2);
  });

  it("pinching in zooms out, never past the whole pitch", () => {
    const zoomed: View = { ...DEFAULT_VIEW, zoom: 2 };
    expect(
      twoFingers(
        zoomed,
        pair(100, 200, 300, 200),
        pair(150, 200, 250, 200),
        size,
      ).zoom,
    ).toBeCloseTo(1);
    expect(
      twoFingers(
        DEFAULT_VIEW,
        pair(100, 200, 300, 200),
        pair(190, 200, 210, 200),
        size,
      ).zoom,
    ).toBe(1);
  });

  it("stops zooming at the limit", () => {
    expect(
      twoFingers(
        DEFAULT_VIEW,
        pair(190, 200, 210, 200),
        pair(0, 200, 400, 200),
        size,
      ).zoom,
    ).toBeCloseTo(2.6);
  });

  it("keeps the spot between the fingers under them while zooming", () => {
    const from = pair(120, 150, 220, 250);
    const to = pair(100, 130, 240, 270); // same centre, spread
    const view = twoFingers(DEFAULT_VIEW, from, to, size);
    const centre = { x: 170, y: 200 };

    // The point of the pitch that was under the fingers' centre still is.
    const startCamera = makeProjector(size, DEFAULT_VIEW);
    const endCamera = makeProjector(size, view);
    const under = startCamera.unproject(centre.x, centre.y)!;
    const now = endCamera.project(under.x, under.y);
    expect(now.x).toBeCloseTo(centre.x, 0);
    expect(now.y).toBeCloseTo(centre.y, 0);
  });

  it("turns the pitch with a twist, the way the fingers turn", () => {
    // Fingers side by side, then turned a quarter clockwise on screen.
    const view = twoFingers(
      DEFAULT_VIEW,
      pair(150, 200, 250, 200),
      pair(200, 150, 200, 250),
      size,
    );
    expect(view.yaw).toBeCloseTo(90);
    const back = twoFingers(
      DEFAULT_VIEW,
      pair(150, 200, 250, 200),
      pair(200, 250, 200, 150),
      size,
    );
    expect(back.yaw).toBeCloseTo(270);
  });

  it("takes the short way round a twist across the half-turn mark", () => {
    expect(shortestTurn(170, -170)).toBeCloseTo(20);
    expect(shortestTurn(-170, 170)).toBeCloseTo(-20);
    expect(shortestTurn(10, 10)).toBeCloseTo(0);
  });

  it("carries the picture along when both fingers move together", () => {
    const zoomed: View = { ...DEFAULT_VIEW, zoom: 2 };
    const view = twoFingers(
      zoomed,
      pair(150, 200, 250, 200),
      pair(170, 180, 270, 180),
      size,
    );
    // 20px left and 20px up, of a 400px area: a twentieth of it each way.
    expect(view.panX).toBeCloseTo(0.05);
    expect(view.panY).toBeCloseTo(-0.05);
    expect(view.zoom).toBeCloseTo(2);
  });

  it("ignores fingers too close together to read", () => {
    expect(
      twoFingers(
        DEFAULT_VIEW,
        pair(200, 200, 204, 200),
        pair(100, 200, 300, 200),
        size,
      ),
    ).toBe(DEFAULT_VIEW);
  });
});

describe("taps and coasting", () => {
  it("knows a double-tap from two taps far apart or far apart in time", () => {
    expect(
      isDoubleTap({ at: 0, x: 10, y: 10 }, { at: 200, x: 20, y: 15 }),
    ).toBe(true);
    expect(
      isDoubleTap({ at: 0, x: 10, y: 10 }, { at: 900, x: 10, y: 10 }),
    ).toBe(false);
    expect(
      isDoubleTap({ at: 0, x: 10, y: 10 }, { at: 200, x: 300, y: 10 }),
    ).toBe(false);
    expect(isDoubleTap(null, { at: 0, x: 0, y: 0 })).toBe(false);
  });

  it("slows a spin to a stop", () => {
    const v1 = coast(0.5, 100)!;
    expect(v1).toBeLessThan(0.5);
    expect(v1).toBeGreaterThan(0);
    expect(coast(-0.5, 100)).toBeCloseTo(-v1);
    expect(coast(0.5, 5000)).toBeNull();
    expect(coast(0.001, 16)).toBeNull();
  });

  it("limits how fast a flick may keep turning, either way", () => {
    expect(limitSpin(0.2)).toBe(0.2);
    expect(limitSpin(5)).toBe(MAX_SPIN);
    expect(limitSpin(-5)).toBe(-MAX_SPIN);
    // Even the hardest flick settles within about half a turn.
    let degrees = 0;
    let v: number | null = limitSpin(9);
    while (v !== null) {
      degrees += v * 16;
      v = coast(v, 16);
    }
    expect(degrees).toBeLessThan(200);
  });
});

describe("following the finger", () => {
  const area = { width: 360, height: 311 };
  // In metres from the pitch's centre: the pitch is not square, so fractions would bend the angles.
  const angleAbout = (p: { x: number; y: number }) => Math.atan2((p.y - 0.5) * SIZE_PITCH.length, (p.x - 0.5) * SIZE_PITCH.width);

  it("keeps the two copies of the pitch's size equal", () => {
    expect(SIZE_PITCH).toEqual(CAMERA_PITCH);
  });

  it("keeps the spot of grass under the finger under the finger for a sideways move, wherever on the pitch it is", () => {
    const view = { ...DEFAULT_VIEW, yaw: 20, tilt: 56 };
    for (const [from, to] of [
      [{ x: 100, y: 230 }, { x: 160, y: 230 }], // lower half, to the right
      [{ x: 100, y: 90 }, { x: 160, y: 90 }], // upper half, to the right
      [{ x: 250, y: 150 }, { x: 250, y: 150 + 0.001 }],
      [{ x: 300, y: 180 }, { x: 220, y: 180 }], // to the left
    ] as const) {
      const before = makeProjector(area, view).unproject(from.x, from.y)!;
      const next = followFinger(view, from, to, area);
      const after = makeProjector(area, next).unproject(to.x, to.y)!;
      // The same direction from the centre of the grass: what was under the finger is under it now.
      const turned = Math.abs(
        ((angleAbout(after) - angleAbout(before)) * 180) / Math.PI,
      );
      expect(Math.min(turned, 360 - turned)).toBeLessThan(0.6);
    }
  });

  it("turns the OPPOSITE way for a finger on the far half, so the grass under each finger follows it", () => {
    const lower = followFinger(DEFAULT_VIEW, { x: 120, y: 240 }, { x: 180, y: 240 }, area);
    const upper = followFinger(DEFAULT_VIEW, { x: 120, y: 60 }, { x: 180, y: 60 }, area);
    const turned = (v: { yaw: number }) => ((v.yaw + 180) % 360) - 180;
    expect(Math.sign(turned(lower))).toBe(-Math.sign(turned(upper)));
  });

  it("does not turn for a finger that has not moved, and tilts for one that moves up or down", () => {
    const still = followFinger(DEFAULT_VIEW, { x: 100, y: 200 }, { x: 100, y: 200 }, area);
    expect(still.yaw).toBeCloseTo(0);
    expect(still.tilt).toBeCloseTo(DEFAULT_VIEW.tilt);
    expect(followFinger(DEFAULT_VIEW, { x: 180, y: 100 }, { x: 180, y: 140 }, area).tilt).toBeGreaterThan(DEFAULT_VIEW.tilt);
    expect(followFinger(DEFAULT_VIEW, { x: 180, y: 140 }, { x: 180, y: 100 }, area).tilt).toBeLessThan(DEFAULT_VIEW.tilt);
  });

  it("tilts the same for a swipe across the board whatever the board's width", () => {
    const small = followFinger(DEFAULT_VIEW, { x: 100, y: 100 }, { x: 100, y: 100 + 100 }, { width: 300, height: 260 });
    const large = followFinger(DEFAULT_VIEW, { x: 100, y: 100 }, { x: 100, y: 100 + 200 }, { width: 600, height: 520 });
    expect(small.tilt - DEFAULT_VIEW.tilt).toBeCloseTo(large.tilt - DEFAULT_VIEW.tilt, 1);
    expect(REFERENCE_WIDTH).toBeGreaterThan(0);
  });

  it("keeps the view legal: tilt within its range, yaw within a turn", () => {
    const next = followFinger(DEFAULT_VIEW, { x: 100, y: 10 }, { x: 140, y: 400 }, area);
    expect(next.tilt).toBeLessThanOrEqual(80);
    expect(next.yaw).toBeGreaterThanOrEqual(0);
    expect(next.yaw).toBeLessThan(360);
  });

  it("falls back to turning by the sideways distance above the horizon, instead of failing", () => {
    const low = { ...DEFAULT_VIEW, tilt: 30 };
    const next = followFinger(low, { x: 100, y: -5000 }, { x: 160, y: -5000 }, area);
    expect(Number.isFinite(next.yaw)).toBe(true);
    expect(next.yaw).not.toBeCloseTo(0);
  });
});
