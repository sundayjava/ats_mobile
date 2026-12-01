import type { Size } from "./projection";

/**
 * The exported picture's size, always: 1024 by 1280 (4:5, a feed post), the
 * same size as the team-sheet graphics this is modelled on. The board on
 * screen is the same shape, so what is seen is what is made.
 */
export const POSTER_SIZE = { width: 1024, height: 1280 } as const;

/**
 * Where the pitch sits on the poster: below the headline and above the foot,
 * as shares of the poster's height. The pitch is drawn to fit this area, and
 * zooming makes it grow past it, over the headline and the foot, to the
 * poster's own edge, where it is cut off.
 */
export const POSTER_LAYOUT = { header: 330 / 1350, footer: 84 / 1350 } as const;

export interface Area {
  top: number;
  width: number;
  height: number;
}

/** The pitch's area on a poster (or board) of `size`. */
export function pitchArea(size: Size): Area {
  return {
    top: size.height * POSTER_LAYOUT.header,
    width: size.width,
    height: size.height * (1 - POSTER_LAYOUT.header - POSTER_LAYOUT.footer),
  };
}
