import { parseBoard, serializeBoard } from "../storage";
import { isCustomId } from "../customPhotos";
import { makeCustomPlayer } from "../customPlayer";

const photo = "data:image/jpeg;base64,/9j/4AAQ";

describe("a player made from the visitor's own picture", () => {
  it("is tidied, given a high id, a role and no badge", () => {
    const p = makeCustomPlayer({ name: "  My   friend  ", role: "MID", number: "x7y", photo }, [1, 2])!;
    expect(p).toMatchObject({ name: "My friend", number: 7, position: "Midfielder", clubId: null, photo });
    expect(isCustomId(p.id)).toBe(true);
  });

  it("needs a name, and keeps number and photo optional", () => {
    expect(makeCustomPlayer({ name: "   ", role: "GK", number: "" }, [])).toBeNull();
    const p = makeCustomPlayer({ name: "Ada", role: "GK", number: "" }, [])!;
    expect(p.number).toBeNull();
    expect(p).not.toHaveProperty("photo");
  });

  it("caps the name and the shirt number", () => {
    const p = makeCustomPlayer({ name: "n".repeat(80), role: "ATT", number: "123" }, [])!;
    expect(p.name).toHaveLength(30);
    expect(p.number).toBe(99);
  });

  it("survives being saved and loaded with its photo", () => {
    const p = makeCustomPlayer({ name: "Ada", role: "DEF", number: "4", photo }, [])!;
    const board = { formation: "4-4-2", players: [{ ...p, x: 0.5, y: 0.5, slot: 0 }] };
    expect(parseBoard(serializeBoard(board))!.players[0]).toMatchObject({ photo, clubId: null });
  });
});
