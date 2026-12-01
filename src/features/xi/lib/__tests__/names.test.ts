
import { cut, shortenName } from "../names";

const tenPx = (text: string) => text.length * 10;

describe("shortening a name", () => {
  it("keeps one that fits", () => {
    expect(shortenName(tenPx, "B. Saka", 200)).toBe("B. Saka");
  });

  it("goes from the full name to an initial, to the last name, to a cut one", () => {
    expect(shortenName(tenPx, "Gabriel Magalhães", 130)).toBe("G. Magalhães");
    expect(shortenName(tenPx, "Gabriel Magalhães", 100)).toBe("Magalhães");
    expect(shortenName(tenPx, "Gabriel Magalhães", 60)).toBe("Magal…");
  });

  it("cuts a single long name, and tidies spaces", () => {
    expect(shortenName(tenPx, "Wolfeschlegelsteinhausen", 80)).toBe("Wolfesc…");
    expect(shortenName(tenPx, "  B.   Saka ", 200)).toBe("B. Saka");
  });

  it("copes with a name made of one letter, and with nothing to fit into", () => {
    expect(shortenName(tenPx, "X", 5)).toBe("X…");
    expect(() => shortenName(tenPx, "Bukayo Saka", 0)).not.toThrow();
  });

  it("cuts text to a width", () => {
    expect(cut(tenPx, "Short", 100)).toBe("Short");
    expect(cut(tenPx, "A long piece of text", 100).endsWith("…")).toBe(true);
    expect(
      cut(tenPx, "A long piece of text", 100).length * 10,
    ).toBeLessThanOrEqual(100);
  });
});
