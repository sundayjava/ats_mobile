
import AsyncStorage from "@react-native-async-storage/async-storage";

import { boardReducer, type BoardState, initialBoard } from "../board";
import {
  parseBoard,
  readSavedBoard,
  serializeBoard,
  writeSavedBoard,
  XI_STORAGE_KEY,
} from "../storage";

const board: BoardState = {
  formation: "4-4-2",
  players: [
    {
      id: 1,
      name: "David Raya",
      number: 22,
      position: "Goalkeeper",
      x: 0.5,
      y: 0.9,
      slot: 0,
    },
    {
      id: 2,
      name: "B. Saka",
      number: null,
      position: "Attacker",
      x: 0.3,
      y: 0.2,
      slot: 10,
    },
  ],
};

afterEach(async () => {
  await AsyncStorage.clear();
  jest.restoreAllMocks();
});

describe("the saved XI", () => {
  it("comes back exactly as it was saved", async () => {
    expect(parseBoard(serializeBoard(board))).toEqual(board);
    await writeSavedBoard(board);
    expect(await readSavedBoard()).toEqual(board);
  });

  it("clears the save when the pitch is emptied", async () => {
    await writeSavedBoard(board);
    await writeSavedBoard({ ...board, players: [] });
    expect(await AsyncStorage.getItem(XI_STORAGE_KEY)).toBeNull();
    expect(await readSavedBoard()).toBeNull();
  });

  it("is null for nothing, damaged text, or another version", () => {
    expect(parseBoard(null)).toBeNull();
    expect(parseBoard("")).toBeNull();
    expect(parseBoard("{not json")).toBeNull();
    expect(parseBoard("null")).toBeNull();
    expect(
      parseBoard(JSON.stringify({ v: 2, formation: "4-4-2", players: [] })),
    ).toBeNull();
  });

  it("refuses a made-up formation, too many players, repeats and clashing slots", () => {
    const ok = JSON.parse(serializeBoard(board));
    expect(
      parseBoard(JSON.stringify({ ...ok, formation: "9-9-9" })),
    ).toBeNull();

    const same = {
      ...ok,
      players: [ok.players[0], { ...ok.players[1], id: 1 }],
    };
    expect(parseBoard(JSON.stringify(same))).toBeNull();

    const clash = {
      ...ok,
      players: [ok.players[0], { ...ok.players[1], slot: 0 }],
    };
    expect(parseBoard(JSON.stringify(clash))).toBeNull();

    const many = {
      ...ok,
      players: Array.from({ length: 12 }, (_, i) => ({
        ...ok.players[0],
        id: i + 1,
        slot: i % 11,
      })),
    };
    expect(parseBoard(JSON.stringify(many))).toBeNull();
  });

  it("refuses a player with a wrong field, whatever it is", () => {
    const ok = JSON.parse(serializeBoard(board));
    for (const bad of [
      { id: 0 },
      { id: "1" },
      { name: "" },
      { name: "x".repeat(101) },
      { position: "Wizard" },
      { x: "left" },
      { y: Number.NaN },
      { slot: 11 },
      { slot: -1 },
      { slot: 1.5 },
    ]) {
      const players = [{ ...ok.players[0], ...bad }];
      expect(parseBoard(JSON.stringify({ ...ok, players }))).toBeNull();
    }
  });

  it("keeps a player on the ground whatever the saved spot", () => {
    const ok = JSON.parse(serializeBoard(board));
    const players = [{ ...ok.players[0], x: -5, y: 9 }];
    expect(
      parseBoard(JSON.stringify({ ...ok, players }))!.players[0],
    ).toMatchObject({ x: 0.02, y: 0.98 });
  });

  it("copes with storage being blocked", async () => {
    jest.spyOn(AsyncStorage, "getItem").mockRejectedValue(new Error("blocked"));
    jest.spyOn(AsyncStorage, "setItem").mockRejectedValue(new Error("blocked"));
    expect(await readSavedBoard()).toBeNull();
    await expect(writeSavedBoard(board)).resolves.toBe(false);
  });

  it("keeps each player's club, and ignores a club that isn't a number", () => {
    const ok = JSON.parse(serializeBoard(board));
    const withClub = {
      ...ok,
      players: [
        { ...ok.players[0], clubId: 42 },
        { ...ok.players[1], clubId: "x" },
      ],
    };
    const parsed = parseBoard(JSON.stringify(withClub))!;
    expect(parsed.players[0]!.clubId).toBe(42);
    expect(parsed.players[1]).not.toHaveProperty("clubId");
    // A board saved before badges existed has none, and still loads.
    expect(parseBoard(serializeBoard(board))!.players[0]).not.toHaveProperty(
      "clubId",
    );
  });

  it("is put back by the board's load action", () => {
    expect(boardReducer(initialBoard(), { type: "load", board })).toEqual(
      board,
    );
  });
});
