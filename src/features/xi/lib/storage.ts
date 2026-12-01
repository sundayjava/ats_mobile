import AsyncStorage from "@react-native-async-storage/async-storage";

import type { BoardState, PlacedPlayer } from "./board";
import { isStoredPhoto } from "./customPhotos";
import { FORMATIONS } from "./formations";

/**
 * The XI a visitor has built, kept on the phone so closing the app or a return
 * visit finds it as it was. Storage is the visitor's to edit, so nothing read
 * back is trusted: a wrong shape is "nothing saved", never a crash.
 */
export const XI_STORAGE_KEY = "ats-xi-board";
const VERSION = 1;

const POSITIONS = ["Goalkeeper", "Defender", "Midfielder", "Attacker"];

const isNumber = (value: unknown): value is number =>
  typeof value === "number" && Number.isFinite(value);

function parsePlayer(raw: unknown): PlacedPlayer | null {
  if (typeof raw !== "object" || raw === null) return null;
  const p = raw as Record<string, unknown>;

  if (
    !Number.isSafeInteger(p.id) ||
    (p.id as number) <= 0 ||
    typeof p.name !== "string" ||
    p.name.trim().length === 0 ||
    p.name.length > 100 ||
    typeof p.position !== "string" ||
    !POSITIONS.includes(p.position) ||
    !isNumber(p.x) ||
    !isNumber(p.y) ||
    !Number.isInteger(p.slot) ||
    (p.slot as number) < 0 ||
    (p.slot as number) > 10
  ) {
    return null;
  }

  return {
    id: p.id as number,
    name: p.name.trim(),
    number: Number.isInteger(p.number) ? (p.number as number) : null,
    position: p.position,
    ...(isStoredPhoto(p.photo) ? { photo: p.photo } : {}),
    ...(p.clubId === null
      ? { clubId: null }
      : Number.isSafeInteger(p.clubId) && (p.clubId as number) > 0
        ? { clubId: p.clubId as number }
        : {}),
    x: Math.min(0.98, Math.max(0.02, p.x)),
    y: Math.min(0.98, Math.max(0.02, p.y)),
    slot: p.slot as number,
  };
}

/** The saved text for a board. */
export const serializeBoard = (board: BoardState): string =>
  JSON.stringify({
    v: VERSION,
    formation: board.formation,
    players: board.players,
  });

/** A board read back from saved text, or null when there is none or it is damaged. */
export function parseBoard(raw: string | null): BoardState | null {
  if (!raw) return null;
  try {
    const data = JSON.parse(raw) as Record<string, unknown>;
    if (data.v !== VERSION || !Array.isArray(data.players)) return null;
    if (
      typeof data.formation !== "string" ||
      !(FORMATIONS as readonly string[]).includes(data.formation)
    ) {
      return null;
    }
    if (data.players.length > 11) return null;

    const players = data.players.map(parsePlayer);
    if (players.some((p) => p === null)) return null;
    const clean = players as PlacedPlayer[];

    // Two players can't be the same person or share a slot.
    if (new Set(clean.map((p) => p.id)).size !== clean.length) return null;
    if (new Set(clean.map((p) => p.slot)).size !== clean.length) return null;

    return { formation: data.formation, players: clean };
  } catch {
    return null;
  }
}

export async function readSavedBoard(): Promise<BoardState | null> {
  try {
    return parseBoard(await AsyncStorage.getItem(XI_STORAGE_KEY));
  } catch {
    return null;
  }
}

/** Saves the board; an empty one clears the save instead. False when the phone wouldn't keep it. */
export async function writeSavedBoard(board: BoardState): Promise<boolean> {
  try {
    if (board.players.length === 0) await AsyncStorage.removeItem(XI_STORAGE_KEY);
    else await AsyncStorage.setItem(XI_STORAGE_KEY, serializeBoard(board));
    return true;
  } catch {
    // Not saving is fine: the board still works for this visit.
    return false;
  }
}
