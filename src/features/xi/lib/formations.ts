/** A player's place on the pitch guide: its role and where it sits (pitch fractions). */
export type Role = "GK" | "DEF" | "MID" | "ATT";

export interface Slot {
  role: Role;
  x: number;
  y: number;
}

export const FORMATIONS = [
  "4-3-3",
  "4-4-2",
  "4-2-3-1",
  "3-5-2",
  "3-4-3",
  "5-3-2",
  "4-1-4-1",
] as const;

export type Formation = (typeof FORMATIONS)[number];
export const DEFAULT_FORMATION: Formation = "4-3-3";

/** Where the lines of players stand, from the back line to the front, and the keeper. */
const GOALKEEPER_Y = 0.915;
const BACK_LINE_Y = 0.67;
const FRONT_LINE_Y = 0.11;

/** Players spread across the pitch with a margin from each touchline. */
const spread = (count: number) =>
  Array.from({ length: count }, (_, i) =>
    count === 1 ? 0.5 : 0.14 + (0.72 * i) / (count - 1),
  );

/** The eleven slots of a formation: the keeper first, then back to front. */
export function slotsOf(formation: string): Slot[] {
  const lines = formation.split("-").map(Number);
  const slots: Slot[] = [{ role: "GK", x: 0.5, y: GOALKEEPER_Y }];

  lines.forEach((count, index) => {
    const role: Role =
      index === 0 ? "DEF" : index === lines.length - 1 ? "ATT" : "MID";
    const y =
      lines.length === 1
        ? BACK_LINE_Y
        : BACK_LINE_Y -
          (index * (BACK_LINE_Y - FRONT_LINE_Y)) / (lines.length - 1);
    for (const x of spread(count)) slots.push({ role, x, y });
  });

  return slots;
}

/** The squad's position names as the data provider spells them. */
export function roleOf(position: string): Role {
  switch (position) {
    case "Goalkeeper":
      return "GK";
    case "Defender":
      return "DEF";
    case "Midfielder":
      return "MID";
    default:
      return "ATT";
  }
}

export const ROLE_LABEL: Record<Role, string> = {
  GK: "Goalkeeper",
  DEF: "Defender",
  MID: "Midfielder",
  ATT: "Attacker",
};
