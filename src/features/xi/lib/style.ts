/**
 * How the XI poster looks: the colour behind everything, the pitch, the title
 * and the players' names, whether the pitch has mown stripes, and the words at
 * the top. The board on screen and the exported picture are both drawn from
 * this one description, so they match.
 */
export interface XiStyle {
  /** Behind everything, round the pitch. */
  background: string;
  /** The pitch. */
  pitch: string;
  /** The title, and the strip under it. */
  title: string;
  /** The players' names. */
  names: string;
  /** Alternate lighter and darker bands across the pitch. */
  stripes: boolean;
  titleText: string;
  subtitleText: string;
}

export type Colours = Pick<
  XiStyle,
  "background" | "pitch" | "title" | "names" | "stripes"
>;

export interface Look extends Colours {
  id: string;
  label: string;
}

export const LOOKS: readonly Look[] = [
  {
    id: "classic",
    label: "Classic green",
    background: "#0b1f12",
    pitch: "#2f8f3f",
    title: "#ffffff",
    names: "#ffffff",
    stripes: true,
  },
  {
    id: "matchday",
    label: "Matchday yellow",
    background: "#ffd400",
    pitch: "#1f1f1f",
    title: "#0a0a0a",
    names: "#d4f31c",
    stripes: false,
  },
  {
    id: "night",
    label: "Night",
    background: "#020617",
    pitch: "#1e293b",
    title: "#e2e8f0",
    names: "#e2e8f0",
    stripes: true,
  },
  {
    id: "royal",
    label: "Royal blue",
    background: "#0a1233",
    pitch: "#2563eb",
    title: "#ffffff",
    names: "#ffffff",
    stripes: true,
  },
  {
    id: "crimson",
    label: "Crimson",
    background: "#2a0a0a",
    pitch: "#c0392b",
    title: "#ffffff",
    names: "#ffffff",
    stripes: true,
  },
  {
    id: "gold",
    label: "Gold",
    background: "#2a1d05",
    pitch: "#d4a017",
    title: "#fff7d6",
    names: "#ffffff",
    stripes: true,
  },
  {
    id: "violet",
    label: "Violet",
    background: "#1a0b2e",
    pitch: "#8b3fd9",
    title: "#ffffff",
    names: "#ffffff",
    stripes: true,
  },
  {
    id: "chalk",
    label: "Chalkboard",
    background: "#0a0a0a",
    pitch: "#262626",
    title: "#f5f5f5",
    names: "#f5f5f5",
    stripes: false,
  },
  {
    id: "paper",
    label: "Paper",
    background: "#e7e5e4",
    pitch: "#fafaf9",
    title: "#292524",
    names: "#292524",
    stripes: false,
  },
] as const;

export const DEFAULT_LOOK_ID = "classic";
export const TITLE_MAX = 36;
export const SUBTITLE_MAX = 60;
export const DEFAULT_TITLE = "My XI";

export const lookStyle = (
  look: Look,
  keep?: Pick<XiStyle, "titleText" | "subtitleText">,
): XiStyle => ({
  background: look.background,
  pitch: look.pitch,
  title: look.title,
  names: look.names,
  stripes: look.stripes,
  titleText: keep?.titleText ?? DEFAULT_TITLE,
  subtitleText: keep?.subtitleText ?? "",
});

export const DEFAULT_STYLE: XiStyle = lookStyle(LOOKS[0] as Look);

/* ------------------------------------------------------------------ colours */

const HEX = /^#[0-9a-f]{6}$/i;
export const isHex = (value: unknown): value is string =>
  typeof value === "string" && HEX.test(value);

const channels = (hex: string): [number, number, number] => [
  parseInt(hex.slice(1, 3), 16),
  parseInt(hex.slice(3, 5), 16),
  parseInt(hex.slice(5, 7), 16),
];

const toHex = (rgb: number[]) =>
  "#" +
  rgb
    .map((c) =>
      Math.round(Math.min(255, Math.max(0, c)))
        .toString(16)
        .padStart(2, "0"),
    )
    .join("");

/** `hex` mixed toward `target` by `amount` (0 is unchanged, 1 is all target). */
export function mix(
  hex: string,
  target: [number, number, number],
  amount: number,
): string {
  const from = channels(hex);
  return toHex(from.map((c, i) => c + (target[i]! - c) * amount));
}

const BLACK: [number, number, number] = [0, 0, 0];
const WHITE: [number, number, number] = [255, 255, 255];

/** How light a colour looks, 0 (black) to 1 (white). */
export function lightness(hex: string): number {
  const [r, g, b] = channels(hex);
  return (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
}

export interface PitchColours {
  stripeA: string;
  stripeB: string;
  /** The markings and goals. */
  line: string;
}

/**
 * What the pitch is drawn with, from its one colour: the stripes are it and a
 * slightly darker shade of it, and the markings are chosen to stay visible: soft
 * on a very dark pitch, dark on a light one, white in between.
 */
export function pitchColours(
  style: Pick<XiStyle, "pitch" | "stripes">,
): PitchColours {
  const base = isHex(style.pitch) ? style.pitch.toLowerCase() : "#2f8f3f";
  const light = lightness(base);
  return {
    stripeA: base,
    stripeB: style.stripes ? mix(base, BLACK, 0.1) : base,
    line:
      light > 0.62
        ? "#292524"
        : light < 0.25
          ? mix(base, WHITE, 0.4)
          : "#ffffff",
  };
}

/** A shadow colour that lifts text of colour `text` off whatever is behind it. */
export const textShadowFor = (text: string) =>
  lightness(isHex(text) ? text : "#ffffff") > 0.5
    ? "rgba(0,0,0,0.75)"
    : "rgba(255,255,255,0.7)";

/* ------------------------------------------------------------------ storage */

export const STYLE_STORAGE_KEY = "ats-xi-style";
/** The key used before there were four colours: a ready-made look's id or one #rrggbb colour. */
export const LEGACY_COLOUR_KEY = "ats-xi-board-colour";
const VERSION = 1;

/**
 * Words kept to one line of at most `max` characters. The ends are NOT trimmed:
 * this runs on every keystroke in the title box, and a space typed after a word
 * must survive until the next word is typed. Trim when the words are used.
 */
export const cleanText = (value: unknown, max: number, fallback: string) =>
  typeof value === "string"
    ? value.replace(/\s+/g, " ").slice(0, max)
    : fallback;

/** The title as it is shown: trimmed, and the default when nothing is left. */
export const shownTitle = (style: Pick<XiStyle, "titleText">) =>
  style.titleText.trim() || DEFAULT_TITLE;

/** A style read back from saved text; anything wrong falls back to the default for that part. */
export function parseStyle(raw: string | null): XiStyle {
  if (!raw) return { ...DEFAULT_STYLE };
  try {
    const data = JSON.parse(raw) as Record<string, unknown>;
    if (typeof data !== "object" || data === null || data.v !== VERSION)
      return { ...DEFAULT_STYLE };
    return {
      background: isHex(data.background)
        ? data.background.toLowerCase()
        : DEFAULT_STYLE.background,
      pitch: isHex(data.pitch) ? data.pitch.toLowerCase() : DEFAULT_STYLE.pitch,
      title: isHex(data.title) ? data.title.toLowerCase() : DEFAULT_STYLE.title,
      names: isHex(data.names) ? data.names.toLowerCase() : DEFAULT_STYLE.names,
      stripes:
        typeof data.stripes === "boolean"
          ? data.stripes
          : DEFAULT_STYLE.stripes,
      titleText: cleanText(data.titleText, TITLE_MAX, DEFAULT_TITLE),
      subtitleText: cleanText(data.subtitleText, SUBTITLE_MAX, ""),
    };
  } catch {
    return { ...DEFAULT_STYLE };
  }
}

/** The look a visitor chose before the four colours existed, as a style. */
export function styleFromLegacy(raw: string | null): XiStyle | null {
  const value = (raw ?? "").trim();
  if (!value) return null;
  const look = LOOKS.find((l) => l.id === value);
  if (look) return lookStyle(look);
  if (isHex(value)) {
    // One colour: the pitch is it, the rest is darker or readable against it.
    const pitch = value.toLowerCase();
    return {
      ...lookStyle(LOOKS[0] as Look),
      background: mix(pitch, BLACK, 0.8),
      pitch,
      title: lightness(pitch) > 0.62 ? "#292524" : "#ffffff",
      names: lightness(pitch) > 0.62 ? "#292524" : "#ffffff",
    };
  }
  return null;
}

export const serializeStyle = (style: XiStyle) =>
  JSON.stringify({ v: VERSION, ...style });
