/**
 * The pitch's size in metres, on its own so the gesture maths can read it without
 * importing the camera (which imports the gestures' neighbours). Kept equal to
 * PITCH in projection.ts by a test.
 */
export const PITCH = { length: 105, width: 90 } as const;
