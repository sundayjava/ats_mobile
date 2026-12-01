
import { slotsOf } from "../formations";
import {
  clampView,
  DEFAULT_VIEW,
  FREE_PAN,
  makeProjector,
  type View,
} from "../projection";

const size = { width: 560, height: 640 };

describe("the board's camera", () => {
  const views: [string, View][] = [
    ["default", DEFAULT_VIEW],
    ["turned 37°", { ...DEFAULT_VIEW, yaw: 37 }],
    ["turned right round", { ...DEFAULT_VIEW, yaw: 180 }],
    ["flat on", { ...DEFAULT_VIEW, tilt: 30 }],
    ["almost from above", { ...DEFAULT_VIEW, tilt: 80, yaw: 90 }],
    [
      "zoomed and moved",
      { yaw: 15, tilt: 50, zoom: 2, panX: 0.12, panY: -0.07 },
    ],
  ];

  it.each(views)(
    "puts a finger back on the same spot of grass (%s)",
    (_name, view) => {
      const camera = makeProjector(size, view);
      for (const [nx, ny] of [
        [0.5, 0.5],
        [0.1, 0.1],
        [0.9, 0.2],
        [0.3, 0.95],
        [0.75, 0.6],
      ] as const) {
        const at = camera.project(nx, ny);
        const back = camera.unproject(at.x, at.y)!;
        expect(back.x).toBeCloseTo(nx, 6);
        expect(back.y).toBeCloseTo(ny, 6);
      }
    },
  );

  it("shows the pitch in perspective: the far end is smaller and higher up", () => {
    const camera = makeProjector(size, DEFAULT_VIEW);
    const far = camera.project(0.5, 0);
    const near = camera.project(0.5, 1);
    expect(far.y).toBeLessThan(near.y);
    expect(far.scale).toBeLessThan(near.scale);
    const farWidth = camera.project(1, 0).x - camera.project(0, 0).x;
    const nearWidth = camera.project(1, 1).x - camera.project(0, 1).x;
    expect(farWidth).toBeLessThan(nearWidth);
  });

  it("keeps the whole pitch in the box at every angle", () => {
    for (const yaw of [0, 45, 90, 135, 180, 270]) {
      for (const tilt of [30, 56, 80]) {
        const camera = makeProjector(size, { ...DEFAULT_VIEW, yaw, tilt });
        for (const [nx, ny] of [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1],
        ] as const) {
          const p = camera.project(nx, ny);
          expect(p.x).toBeGreaterThanOrEqual(-1);
          expect(p.x).toBeLessThanOrEqual(size.width + 1);
          expect(p.y).toBeGreaterThanOrEqual(-1);
          expect(p.y).toBeLessThanOrEqual(size.height + 1);
        }
      }
    }
  });

  it("puts nearer things later in the drawing order", () => {
    const camera = makeProjector(size, DEFAULT_VIEW);
    expect(camera.project(0.5, 0.9).depth).toBeGreaterThan(
      camera.project(0.5, 0.1).depth,
    );
  });

  it("turning the pitch half a turn swaps which end is near", () => {
    const camera = makeProjector(size, { ...DEFAULT_VIEW, yaw: 180 });
    expect(camera.project(0.5, 0).y).toBeGreaterThan(camera.project(0.5, 1).y);
  });

  it("answers nothing for a point above the horizon", () => {
    const camera = makeProjector(size, { ...DEFAULT_VIEW, tilt: 30, zoom: 1 });
    expect(camera.unproject(280, -100000)).toBeNull();
  });

  it("limits zoom, tilt and how far the picture can be moved", () => {
    const view = clampView({
      yaw: -90,
      tilt: 5,
      zoom: 9,
      panX: 9999,
      panY: -9999,
    });
    expect(view.yaw).toBe(270);
    expect(view.tilt).toBe(30);
    expect(view.zoom).toBeCloseTo(2.6);
    // As far as the picture's edge when zoomed in, plus a little room: shares of the area.
    expect(view.panX).toBeCloseTo((2.6 - 1) / 2 + FREE_PAN);
    expect(view.panY).toBeCloseTo(-((2.6 - 1) / 2 + FREE_PAN));
    // Not zoomed in, it can still be nudged, but only a little.
    expect(clampView({ ...DEFAULT_VIEW, panX: 0.05 }).panX).toBeCloseTo(0.05);
    expect(clampView({ ...DEFAULT_VIEW, panX: 5 }).panX).toBeCloseTo(FREE_PAN);
  });

  it("moves the picture by a share of the area, so it looks the same at any size", () => {
    const view = { ...DEFAULT_VIEW, zoom: 2, panX: 0.2, panY: -0.1 };
    const small = makeProjector({ width: 400, height: 500 }, view);
    const large = makeProjector({ width: 800, height: 1000 }, view);
    const [a, b] = [small.project(0.3, 0.7), large.project(0.3, 0.7)];
    expect(b.x).toBeCloseTo(a.x * 2, 4);
    expect(b.y).toBeCloseTo(a.y * 2, 4);
  });
});

describe("formation slots", () => {
  it("has a keeper and ten outfield players for every formation", () => {
    for (const name of [
      "4-3-3",
      "4-4-2",
      "4-2-3-1",
      "3-5-2",
      "5-3-2",
      "4-1-4-1",
      "3-4-3",
    ]) {
      const slots = slotsOf(name);
      expect(slots).toHaveLength(11);
      expect(slots.filter((s) => s.role === "GK")).toHaveLength(1);
    }
  });

  it("lines a 4-3-3 up back to front", () => {
    const slots = slotsOf("4-3-3");
    const count = (role: string) => slots.filter((s) => s.role === role).length;
    expect([count("DEF"), count("MID"), count("ATT")]).toEqual([4, 3, 3]);
    const y = (role: string) => slots.find((s) => s.role === role)!.y;
    expect(y("GK")).toBeGreaterThan(y("DEF"));
    expect(y("DEF")).toBeGreaterThan(y("MID"));
    expect(y("MID")).toBeGreaterThan(y("ATT"));
  });

  it("splits a 4-2-3-1 into two midfield lines", () => {
    const mids = slotsOf("4-2-3-1").filter((s) => s.role === "MID");
    expect(mids).toHaveLength(5);
    expect(new Set(mids.map((m) => m.y)).size).toBe(2);
  });

  it("keeps every slot on the pitch and a single player in the middle", () => {
    for (const slot of slotsOf("5-3-2")) {
      expect(slot.x).toBeGreaterThan(0.05);
      expect(slot.x).toBeLessThan(0.95);
    }
    expect(slotsOf("4-3-3")[0]!.x).toBe(0.5);
  });
});
