import type { BoardPlayer } from "./board";
import { newCustomId } from "./customPhotos";
import { ROLE_LABEL, type Role } from "./formations";

/** The longest name kept for a player the visitor made up. */
export const MAX_CUSTOM_NAME = 30;

/**
 * A player the visitor made from their own picture. `photo` is a small image data
 * address (already cropped and shrunk), or none, in which case his initial shows.
 * Returns null when there is no usable name.
 */
export function makeCustomPlayer(
  input: { name: string; role: Role; number: string; photo?: string | null },
  taken: Iterable<number>,
): BoardPlayer | null {
  const name = input.name.replace(/\s+/g, " ").trim().slice(0, MAX_CUSTOM_NAME);
  if (!name) return null;
  const digits = input.number.replace(/\D/g, "");
  const number = digits ? Math.min(99, Number(digits)) : null;
  return {
    id: newCustomId(taken),
    name,
    number,
    position: ROLE_LABEL[input.role],
    // No club is known for him, so no badge (the visitor's club would be wrong).
    clubId: null,
    ...(input.photo ? { photo: input.photo } : {}),
  };
}
