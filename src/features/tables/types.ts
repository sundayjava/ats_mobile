export interface StandingRow {
  rank: number;
  team: { id: number; name: string };
  played: number;
  win: number;
  draw: number;
  lose: number;
  goalsFor: number;
  goalsAgainst: number;
  goalDiff: number;
  points: number;
  /** Latest result last: "WDLWW". */
  form: string;
  /** What the position means, e.g. "Promotion - Champions League (Group Stage)"; null mid-table. */
  zone: string | null;
}

export interface StandingsGroup {
  name: string;
  rows: StandingRow[];
}
