/** One match in full, as the backend's /mobile/matches/:id sends it. */
export interface MatchEvent {
  time: { elapsed: number | null; extra: number | null };
  team: { id: number; name: string };
  player: { id: number | null; name: string | null };
  assist: { id: number | null; name: string | null };
  type: string;
  /** The provider sometimes sends none (a VAR check with no stated outcome). */
  detail: string | null;
  comments: string | null;
}

export interface TeamStats {
  team: { id: number; name: string };
  statistics: { type: string; value: string | number | null }[];
}

export interface LineupPlayer {
  player: { id: number; name: string; number: number | null; pos: string | null; grid: string | null };
}

export interface Lineup {
  team: { id: number; name: string };
  formation: string | null;
  coach: { name: string | null } | null;
  startXI: LineupPlayer[];
  substitutes: LineupPlayer[];
}

export interface Score {
  home: number | null;
  away: number | null;
}

export interface MatchDetail {
  fixture: {
    fixture: {
      id: number;
      date: string;
      referee?: string | null;
      venue?: { name?: string | null; city?: string | null };
      status: { short: string; elapsed: number | null; extra: number | null };
    };
    league: { id: number; name: string; round?: string; country?: string };
    teams: { home: { id: number; name: string }; away: { id: number; name: string } };
    goals: { home: number | null; away: number | null };
    score?: { halftime?: Score; fulltime?: Score };
  };
  events: MatchEvent[];
  statistics: TeamStats[];
  lineups: Lineup[];
  /** A competition we feature: the one kind that has predictions, injuries, a table and head to head. */
  featured?: boolean;
  /** Player ratings by id, to one decimal; only for matches that have been played. */
  ratings?: Record<number, string>;
}

export interface Meeting {
  id: number;
  date: string;
  status: string;
  league: { id: number; name: string; round?: string };
  home: { id: number; name: string; winner: boolean | null };
  away: { id: number; name: string; winner: boolean | null };
  goals: { home: number | null; away: number | null };
}

export interface Prediction {
  winner: { id: number | null; name: string | null; comment: string | null } | null;
  advice: string | null;
  percent: { home: number; draw: number; away: number };
  goals: { home: string | null; away: string | null; total: string | null };
  comparison: { factor: string; home: number; away: number }[];
}

export interface Injury {
  player: { id: number; name: string };
  team: { id: number; name: string };
  /** "Missing Fixture" (ruled out) or "Questionable" (a doubt). */
  type: string;
  reason: string;
}
