/** One match in full, as the backend's /mobile/matches/:id sends it. */
export interface MatchEvent {
  time: { elapsed: number | null; extra: number | null };
  team: { id: number; name: string };
  player: { id: number | null; name: string | null };
  assist: { id: number | null; name: string | null };
  type: string;
  detail: string;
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
  };
  events: MatchEvent[];
  statistics: TeamStats[];
  lineups: Lineup[];
}
