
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
