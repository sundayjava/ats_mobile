/**
 * The XI board's camera: a flat pitch seen in perspective, with no 3D library.
 *
 * The pitch is a plane. Turning it (yaw), tilting the camera and zooming are
 * all one small formula, so the same code that draws the pitch also turns a
 * finger position back into a spot on the grass (`unproject`), which is what
 * lets a player be dragged to exactly where the finger is, at any angle.
 *
 * Positions on the pitch are fractions: x from the left touchline (0) to the
 * right (1), y from the far goal line (0) to the near one (1), the near end
 * being the user's own goal.
 */
/**
 * The pitch's size in metres. A real pitch is 68 wide; this one is drawn wider,
 * as team-sheet graphics do, so it fills a poster's width and the players have
 * room to stand without crowding. The markings keep their real size.
 */
export const PITCH = { length: 105, width: 90 } as const;

/** Metres of border around the pitch that must stay in view (the goals stand 2m behind the line). */
const MARGIN = 3.5;

/** How far the camera is; larger is flatter, smaller is more dramatic. */
const CAMERA_DISTANCE = 235;

export const TILT_RANGE = { min: 30, max: 80 } as const;
export const ZOOM_RANGE = { min: 1, max: 2.6 } as const;

export interface View {
  /** Degrees the pitch is turned about its centre. */
  yaw: number;
  /** The camera's angle above the grass: 90 would be straight down. */
  tilt: number;
  zoom: number;
  /**
   * How far the picture is moved, as a share of the pitch area's width and
   * height (not pixels, so the same view looks the same at any size: on the
   * screen and in the exported picture).
   */
  panX: number;
  panY: number;
}

export const DEFAULT_VIEW: View = {
  yaw: 0,
  tilt: 56,
  zoom: 1,
  panX: 0,
  panY: 0,
};

export interface Size {
  width: number;
  height: number;
}

export interface ScreenPoint {
  x: number;
  y: number;
  /** 1 at the pitch's centre, larger nearer the camera: draw things this much bigger. */
  scale: number;
  /** Larger is nearer; draw in this order so near things cover far ones. */
  depth: number;
}

export interface Projector {
  /** A point in metres from the pitch centre (x across, y along). */
  projectWorld(x: number, y: number): ScreenPoint;
  /** A point as fractions of the pitch (see above). */
  project(nx: number, ny: number): ScreenPoint;
  /** The pitch fractions under a screen point, or null above the horizon. */
  unproject(sx: number, sy: number): { x: number; y: number } | null;
}

const rad = (degrees: number) => (degrees * Math.PI) / 180;
const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

/** How far the picture may be moved even when not zoomed in, as a share of the area. */
export const FREE_PAN = 0.15;

export const clampView = (view: View): View => {
  const zoom = clamp(view.zoom, ZOOM_RANGE.min, ZOOM_RANGE.max);
  // As far as the picture's edge when zoomed in, plus a little room either way.
  const reach = (zoom - 1) / 2 + FREE_PAN;
  const [reachX, reachY] = [reach, reach];
  return {
    yaw: ((view.yaw % 360) + 360) % 360,
    tilt: clamp(view.tilt, TILT_RANGE.min, TILT_RANGE.max),
    zoom,
    panX: clamp(view.panX, -reachX, reachX),
    panY: clamp(view.panY, -reachY, reachY),
  };
};

export function makeProjector(size: Size, rawView: View): Projector {
  const view = clampView(rawView);
  const yaw = rad(view.yaw);
  const tilt = rad(view.tilt);
  const [cosYaw, sinYaw] = [Math.cos(yaw), Math.sin(yaw)];
  const [cosTilt, sinTilt] = [Math.cos(tilt), Math.sin(tilt)];

  // Eye space for a point of the grass: turned, then seen from above and in front.
  const eye = (x: number, y: number) => {
    const turnedX = x * cosYaw - y * sinYaw;
    const turnedY = x * sinYaw + y * cosYaw;
    const depth = CAMERA_DISTANCE - turnedY * cosTilt;
    return {
      u: turnedX / depth,
      v: (turnedY * sinTilt) / depth,
      depth,
    };
  };

  // Fit: whatever the angle, the pitch and its border fill the box.
  const halfW = PITCH.width / 2 + MARGIN;
  const halfL = PITCH.length / 2 + MARGIN;
  const corners = [
    [-halfW, -halfL],
    [halfW, -halfL],
    [halfW, halfL],
    [-halfW, halfL],
  ].map(([x, y]) => eye(x!, y!));
  const us = corners.map((c) => c.u);
  const vs = corners.map((c) => c.v);
  const [minU, maxU] = [Math.min(...us), Math.max(...us)];
  const [minV, maxV] = [Math.min(...vs), Math.max(...vs)];
  const fit =
    Math.min(size.width / (maxU - minU), size.height / (maxV - minV)) * 0.98;
  const scale = fit * view.zoom;
  const [midU, midV] = [(minU + maxU) / 2, (minV + maxV) / 2];

  const projectWorld = (x: number, y: number): ScreenPoint => {
    const p = eye(x, y);
    return {
      x: size.width / 2 + view.panX * size.width + (p.u - midU) * scale,
      y: size.height / 2 + view.panY * size.height + (p.v - midV) * scale,
      scale: CAMERA_DISTANCE / p.depth,
      depth: -p.depth,
    };
  };

  return {
    projectWorld,
    project: (nx, ny) =>
      projectWorld((nx - 0.5) * PITCH.width, (ny - 0.5) * PITCH.length),
    unproject(sx, sy) {
      const u = (sx - size.width / 2 - view.panX * size.width) / scale + midU;
      const v = (sy - size.height / 2 - view.panY * size.height) / scale + midV;

      const bottom = sinTilt + v * cosTilt;
      if (bottom <= 1e-6) return null;

      const turnedY = (v * CAMERA_DISTANCE) / bottom;
      const turnedX = u * (CAMERA_DISTANCE - turnedY * cosTilt);
      const x = turnedX * cosYaw + turnedY * sinYaw;
      const y = -turnedX * sinYaw + turnedY * cosYaw;
      return { x: x / PITCH.width + 0.5, y: y / PITCH.length + 0.5 };
    },
  };
}
