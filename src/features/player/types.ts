export interface Bio {
  id: number;
  name: string;
  firstname: string | null;
  lastname: string | null;
  age: number | null;
  birthDate: string | null;
  birthPlace: string | null;
  birthCountry: string | null;
  nationality: string | null;
  height: string | null;
  weight: string | null;
  number: number | null;
  position: string | null;
}

export interface StatLine {
  league: { id: number; name: string; country: string };
  team: { id: number; name: string };
  appearances: number | null;
  lineups: number | null;
  minutes: number | null;
  position: string | null;
  rating: string | null;
  goals: number | null;
  assists: number | null;
  conceded: number | null;
  saves: number | null;
  shots: number | null;
  shotsOn: number | null;
  passes: number | null;
  keyPasses: number | null;
  passAccuracy: number | null;
  tackles: number | null;
  interceptions: number | null;
  blocks: number | null;
  duelsTotal: number | null;
  duelsWon: number | null;
  dribblesTried: number | null;
  dribblesWon: number | null;
  foulsDrawn: number | null;
  foulsCommitted: number | null;
  yellow: number | null;
  yellowRed: number | null;
  red: number | null;
  penaltiesScored: number | null;
  penaltiesMissed: number | null;
}

export interface PlayerStats {
  /** Oldest first. */
  seasons: number[];
  season: number | null;
  injured: boolean;
  lines: StatLine[];
}

/** A player's whole career, from the seasons the data holds. */
export interface Career {
  totals: { appearances: number; goals: number; assists: number; minutes: number; seasons: number };
  /** The latest first. */
  seasons: { season: number; appearances: number; goals: number; assists: number }[];
  /** Set when the totals were checked against a published source. */
  verified?: { source: string; asOf: string } | null;
}

export interface Transfer {
  date: string;
  type: string | null;
  from: { id: number; name: string } | null;
  to: { id: number; name: string } | null;
}

export interface Trophy {
  league: string;
  country: string;
  season: string;
  place: string;
}

export interface Absence {
  type: string;
  start: string | null;
  end: string | null;
}

export interface Coach {
  id: number;
  name: string;
  age: number | null;
  birthDate: string | null;
  birthPlace: string | null;
  birthCountry: string | null;
  nationality: string | null;
  team: { id: number; name: string } | null;
  career: { team: { id: number; name: string } | null; start: string | null; end: string | null }[];
}
