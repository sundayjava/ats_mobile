
import {
  DEFAULT_STYLE,
  isHex,
  lightness,
  LOOKS,
  lookStyle,
  mix,
  parseStyle,
  pitchColours,
  serializeStyle,
  shownTitle,
  styleFromLegacy,
  SUBTITLE_MAX,
  textShadowFor,
  TITLE_MAX,
} from "../style";

describe("the poster's looks", () => {
  it("are ready-made, with distinct ids and every colour a #rrggbb", () => {
    expect(new Set(LOOKS.map((l) => l.id)).size).toBe(LOOKS.length);
    for (const look of LOOKS) {
      for (const colour of [
        look.background,
        look.pitch,
        look.title,
        look.names,
      ])
        expect(isHex(colour)).toBe(true);
    }
  });

  it("start from the classic one, with a title and no subtitle", () => {
    expect(DEFAULT_STYLE).toMatchObject({
      background: LOOKS[0]!.background,
      titleText: "My XI",
      subtitleText: "",
    });
    expect(DEFAULT_STYLE).not.toHaveProperty("id");
    expect(DEFAULT_STYLE).not.toHaveProperty("label");
  });

  it("keep the visitor's own words when a look is applied", () => {
    const style = lookStyle(LOOKS[1]!, {
      titleText: "Dortmund's XI",
      subtitleText: "If they didn't sell",
    });
    expect(style).toMatchObject({
      background: "#ffd400",
      titleText: "Dortmund's XI",
      subtitleText: "If they didn't sell",
    });
  });
});

describe("the pitch's colours", () => {
  it("stripes are the pitch colour and a darker shade when on, the same when off", () => {
    const on = pitchColours({ pitch: "#2f8f3f", stripes: true });
    expect(on.stripeA).toBe("#2f8f3f");
    expect(lightness(on.stripeB)).toBeLessThan(lightness(on.stripeA));
    const off = pitchColours({ pitch: "#2f8f3f", stripes: false });
    expect(off.stripeB).toBe(off.stripeA);
  });

  it("keeps the markings visible on a very dark, a middling and a light pitch", () => {
    expect(pitchColours({ pitch: "#1f1f1f", stripes: false }).line).not.toBe(
      "#1f1f1f",
    );
    expect(
      lightness(pitchColours({ pitch: "#1f1f1f", stripes: false }).line),
    ).toBeGreaterThan(0.2);
    expect(pitchColours({ pitch: "#2f8f3f", stripes: true }).line).toBe(
      "#ffffff",
    );
    expect(pitchColours({ pitch: "#fafaf9", stripes: false }).line).toBe(
      "#292524",
    );
  });

  it("never produces a broken colour from a bad one", () => {
    expect(pitchColours({ pitch: "nope", stripes: true }).stripeA).toMatch(
      /^#[0-9a-f]{6}$/,
    );
  });

  it("mixes and measures colours", () => {
    expect(mix("#ffffff", [0, 0, 0], 0.5)).toBe("#808080");
    expect(lightness("#000000")).toBe(0);
    expect(lightness("#ffffff")).toBeCloseTo(1);
  });

  it("gives light text a dark shadow and dark text a light one", () => {
    expect(textShadowFor("#ffffff")).toContain("0,0,0");
    expect(textShadowFor("#111111")).toContain("255,255,255");
    expect(textShadowFor("garbage")).toContain("0,0,0");
  });
});

describe("keeping the style", () => {
  const style = {
    ...lookStyle(LOOKS[1]!),
    titleText: "My dream XI",
    subtitleText: "Best I've seen",
  };

  it("comes back as it was saved", () => {
    expect(parseStyle(serializeStyle(style))).toEqual(style);
  });

  it("is the default for nothing, damage, or another version", () => {
    for (const raw of [
      null,
      "",
      "{nope",
      "null",
      JSON.stringify({ v: 2, background: "#000000" }),
    ]) {
      expect(parseStyle(raw)).toEqual(DEFAULT_STYLE);
    }
  });

  it("falls back colour by colour, so one bad value doesn't lose the rest", () => {
    const saved = JSON.stringify({
      v: 1,
      ...style,
      pitch: "red",
      names: 5,
      stripes: "yes",
    });
    expect(parseStyle(saved)).toMatchObject({
      background: style.background,
      pitch: DEFAULT_STYLE.pitch,
      names: DEFAULT_STYLE.names,
      stripes: DEFAULT_STYLE.stripes,
      title: style.title,
    });
  });

  it("keeps the words short, on one line, and falls back to defaults when they aren't words", () => {
    const parsed = parseStyle(
      JSON.stringify({
        v: 1,
        ...style,
        titleText: "A\n\n  B ".repeat(30),
        subtitleText: "x".repeat(500),
      }),
    );
    expect(parsed.titleText.length).toBeLessThanOrEqual(TITLE_MAX);
    expect(parsed.titleText).not.toMatch(/\n/);
    expect(parsed.titleText).not.toMatch(/\s\s/);
    expect(parsed.subtitleText).toHaveLength(SUBTITLE_MAX);
    expect(
      parseStyle(
        JSON.stringify({ v: 1, ...style, titleText: 7, subtitleText: null }),
      ),
    ).toMatchObject({
      titleText: "My XI",
      subtitleText: "",
    });
  });

  it("keeps a space typed after a word, so the title can be typed", () => {
    expect(
      parseStyle(JSON.stringify({ v: 1, ...style, titleText: "My " }))
        .titleText,
    ).toBe("My ");
    expect(shownTitle({ titleText: "  My XI " })).toBe("My XI");
    expect(shownTitle({ titleText: "   " })).toBe("My XI");
  });

  it("lower-cases colours so the same colour is stored one way", () => {
    expect(
      parseStyle(JSON.stringify({ v: 1, ...style, pitch: "#AABBCC" })).pitch,
    ).toBe("#aabbcc");
  });
});

describe("the choice made before there were four colours", () => {
  it("becomes the matching look, or a style built round one colour", () => {
    expect(styleFromLegacy("matchday")).toMatchObject({
      background: "#ffd400",
    });
    const custom = styleFromLegacy("#336699")!;
    expect(custom.pitch).toBe("#336699");
    expect(lightness(custom.background)).toBeLessThan(lightness(custom.pitch));
    expect(styleFromLegacy("#fafaf9")!.title).toBe("#292524");
  });

  it("is nothing for nothing or nonsense", () => {
    for (const raw of [null, "", "red", "<script>", "#12"])
      expect(styleFromLegacy(raw)).toBeNull();
  });
});
