import { DEFAULT_FORMATION, roleOf, type Slot, slotsOf } from "./formations";

export interface BoardPlayer {
  id: number;
  name: string;
  number: number | null;
  /** As the data provider spells it: "Goalkeeper", "Defender", ... */
  position: string;
  /**
   * The club he plays for, for the badge beside him. Absent: the badge falls
   * back to the visitor's own club. `null`: he was found by search and his club
   * isn't known, so he has no badge (the fallback would be wrong for him).
   */
  clubId?: number | null;
  /** A picture the visitor uploaded for him (a small image address), instead of the provider's photo. */
  photo?: string;
}

/** The club whose badge goes beside a player, or null for none. */
export const badgeClubOf = (
  player: BoardPlayer,
  fallbackClubId: number | null,
): number | null =>
  player.clubId === null ? null : (player.clubId ?? fallbackClubId);

/** A player on the pitch: where he stands (pitch fractions) and the guide slot he took. */
export interface PlacedPlayer extends BoardPlayer {
  x: number;
  y: number;
  slot: number;
}

export interface BoardState {
  formation: string;
  players: PlacedPlayer[];
}

export const MAX_PLAYERS = 11;
export const initialBoard = (
  formation: string = DEFAULT_FORMATION,
): BoardState => ({
  formation,
  players: [],
});

/** A player can stand a little over the touchline's edge, not off the ground. */
const EDGE = 0.02;
const clamp01 = (value: number) => Math.min(1 - EDGE, Math.max(EDGE, value));

/**
 * The free slot a player takes: one of his own role if there is one, else any
 * free slot. `null` only when all eleven are taken.
 */
function freeSlot(
  slots: Slot[],
  taken: Set<number>,
  position: string,
): number | null {
  const role = roleOf(position);
  const free = slots
    .map((slot, index) => ({ slot, index }))
    .filter(({ index }) => !taken.has(index));
  const own = free.find(({ slot }) => slot.role === role);
  return (own ?? free[0])?.index ?? null;
}

export type BoardAction =
  /** `slot`: the guide spot he was added to (an empty one tapped on the board); otherwise the first fitting free one. */
  | { type: "add"; player: BoardPlayer; slot?: number }
  | { type: "move"; id: number; x: number; y: number }
  | { type: "remove"; id: number }
  | { type: "formation"; formation: string }
  | { type: "clear" }
  /** Puts a saved board back (what was kept in the browser). */
  | { type: "load"; board: BoardState };

export function boardReducer(
  state: BoardState,
  action: BoardAction,
): BoardState {
  switch (action.type) {
    case "add": {
      if (state.players.length >= MAX_PLAYERS) return state;
      if (state.players.some((p) => p.id === action.player.id)) return state;

      const slots = slotsOf(state.formation);
      const taken = new Set(state.players.map((p) => p.slot));
      const wanted = action.slot;
      const index =
        wanted !== undefined && slots[wanted] && !taken.has(wanted)
          ? wanted
          : freeSlot(slots, taken, action.player.position);
      if (index === null) return state;

      const { x, y } = slots[index]!;
      return {
        ...state,
        players: [...state.players, { ...action.player, x, y, slot: index }],
      };
    }

    case "move":
      return {
        ...state,
        players: state.players.map((p) =>
          p.id === action.id
            ? { ...p, x: clamp01(action.x), y: clamp01(action.y) }
            : p,
        ),
      };

    case "remove":
      return {
        ...state,
        players: state.players.filter((p) => p.id !== action.id),
      };

    case "formation": {
      if (action.formation === state.formation) return state;
      // Everyone is re-seated in the new shape, keepers and defenders first so
      // each keeps a slot of his own role where there is one.
      const slots = slotsOf(action.formation);
      const order = ["GK", "DEF", "MID", "ATT"];
      const seated = new Set<number>();
      const players = [...state.players]
        .sort(
          (a, b) =>
            order.indexOf(roleOf(a.position)) -
            order.indexOf(roleOf(b.position)),
        )
        .map((player) => {
          const index = freeSlot(slots, seated, player.position)!;
          seated.add(index);
          return {
            ...player,
            x: slots[index]!.x,
            y: slots[index]!.y,
            slot: index,
          };
        });
      return { formation: action.formation, players };
    }

    case "clear":
      return { ...state, players: [] };

    case "load":
      return action.board;
  }
}
