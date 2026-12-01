/**
 * Players the visitor added from their own picture.
 *
 * A player from the data provider has a photo at an address made from his id.
 * One the visitor uploads has no such address: his picture lives in the
 * browser, as a small cropped image kept with him on the board. Both go through
 * `photoUrl(id)` (see images.ts), so the board and the shared picture load
 * either kind the same way; this is the lookup that tells them apart.
 *
 * Their ids start high, far above any the provider uses, so they can never
 * be mistaken for a real player's.
 */
export const CUSTOM_ID_BASE = 2_000_000_000;

export const isCustomId = (id: number) => id >= CUSTOM_ID_BASE;

/** A new id for an uploaded player, not already taken by anyone on the board. */
export function newCustomId(taken: Iterable<number>): number {
  const used = new Set(taken);
  for (;;) {
    const id = CUSTOM_ID_BASE + Math.floor(Math.random() * 900_000_000);
    if (!used.has(id)) return id;
  }
}

/** The biggest picture kept with a player (as text), so a few of them can't fill the browser's storage. */
export const MAX_PHOTO_CHARS = 400_000;

/** A picture as kept: an image data address, and not unreasonably big. */
export const isStoredPhoto = (value: unknown): value is string =>
  typeof value === "string" &&
  value.length <= MAX_PHOTO_CHARS &&
  /^data:image\/(png|jpeg|webp);base64,[A-Za-z0-9+/=]+$/.test(value);

const photos = new Map<number, string>();

export function registerCustomPhoto(id: number, dataUrl: string): void {
  photos.set(id, dataUrl);
}

export const customPhoto = (id: number): string | undefined => photos.get(id);
