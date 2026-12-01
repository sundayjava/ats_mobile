
import {
  type BoardPlayer,
  boardReducer,
  type BoardState,
  initialBoard,
  MAX_PLAYERS,
} from "../board";
import { slotsOf } from "../formations";

const player = (id: number, position: string): BoardPlayer => ({
  id,
  name: `Player ${id}`,
  number: id,
  position,
});

const add = (state: BoardState, p: BoardPlayer) =>
  boardReducer(state, { type: "add", player: p });

describe("the board", () => {
  it("seats a player in a slot of his own role, at the slot's spot", () => {
    const state = add(initialBoard("4-3-3"), player(1, "Goalkeeper"));
    const [keeper] = state.players;
    expect(slotsOf("4-3-3")[keeper!.slot]!.role).toBe("GK");
    expect([keeper!.x, keeper!.y]).toEqual([0.5, 0.915]);
  });

  it("gives two defenders two different slots", () => {
    let state = initialBoard("4-4-2");
    state = add(state, player(1, "Defender"));
    state = add(state, player(2, "Defender"));
    expect(state.players[0]!.slot).not.toBe(state.players[1]!.slot);
  });

  it("uses another role's slot when his own are full", () => {
    let state = initialBoard("4-3-3");
    for (let id = 1; id <= 5; id++) state = add(state, player(id, "Defender"));
    expect(state.players).toHaveLength(5);
    expect(new Set(state.players.map((p) => p.slot)).size).toBe(5);
  });

  it("holds eleven and no player twice", () => {
    let state = initialBoard();
    for (let id = 1; id <= 14; id++)
      state = add(state, player(id, "Midfielder"));
    expect(state.players).toHaveLength(MAX_PLAYERS);
    expect(add(state, player(1, "Midfielder"))).toBe(state);
    expect(add(initialBoard(), player(1, "Defender")).players).toHaveLength(1);
    const once = add(initialBoard(), player(1, "Defender"));
    expect(add(once, player(1, "Defender"))).toBe(once);
  });

  it("moves a player anywhere, but not off the ground", () => {
    let state = add(initialBoard(), player(1, "Attacker"));
    state = boardReducer(state, { type: "move", id: 1, x: 0.31, y: 0.44 });
    expect([state.players[0]!.x, state.players[0]!.y]).toEqual([0.31, 0.44]);
    state = boardReducer(state, { type: "move", id: 1, x: -4, y: 9 });
    expect([state.players[0]!.x, state.players[0]!.y]).toEqual([0.02, 0.98]);
  });

  it("frees the slot when a player is removed, and the next one takes it", () => {
    let state = add(
      add(initialBoard(), player(1, "Goalkeeper")),
      player(2, "Defender"),
    );
    const freed = state.players[0]!.slot;
    state = boardReducer(state, { type: "remove", id: 1 });
    expect(state.players).toHaveLength(1);
    state = add(state, player(3, "Goalkeeper"));
    expect(state.players.find((p) => p.id === 3)!.slot).toBe(freed);
  });

  it("re-seats everyone when the formation changes, each in a slot of his role", () => {
    let state = initialBoard("4-3-3");
    state = add(state, player(1, "Goalkeeper"));
    state = add(state, player(2, "Attacker"));
    state = add(state, player(3, "Attacker"));
    state = boardReducer(state, { type: "move", id: 2, x: 0.3, y: 0.3 });
    state = boardReducer(state, { type: "formation", formation: "5-3-2" });

    expect(state.formation).toBe("5-3-2");
    const slots = slotsOf("5-3-2");
    for (const p of state.players) {
      expect([p.x, p.y]).toEqual([slots[p.slot]!.x, slots[p.slot]!.y]);
    }
    expect(slots[state.players.find((p) => p.id === 1)!.slot]!.role).toBe("GK");
    expect(slots[state.players.find((p) => p.id === 3)!.slot]!.role).toBe(
      "ATT",
    );
    expect(new Set(state.players.map((p) => p.slot)).size).toBe(3);
  });

  it("clears the pitch and keeps the formation", () => {
    const state = boardReducer(
      add(initialBoard("3-5-2"), player(1, "Defender")),
      { type: "clear" },
    );
    expect(state).toEqual({ formation: "3-5-2", players: [] });
  });
});
