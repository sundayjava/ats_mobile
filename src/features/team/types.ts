import type { Injury, Meeting } from '@/features/match/types';

/** A club's header: its details and the competition it plays in. */
export interface TeamPage {
  team: {
    id: number;
    name: string;
    country: string | null;
    founded: number | null;
    national: boolean;
    venue: { name: string | null; city: string | null; capacity: number | null };
  };
  /** The competition the club was opened from, or its own league; null when neither is known. */
  league: { id: number; name: string; country: string } | null;
  /** The provider's season: 2025 for 2025/26. */
  season: number | null;
  /** One of the featured clubs: the only kind with Stats and Injuries. */
  featured: boolean;
}

export interface TeamSeason {
  /** Soonest first. */
  upcoming: Meeting[];
  /** Most recent first. */
  finished: Meeting[];
}

export interface Split {
  home: number | null;
  away: number | null;
  total: number | null;
}

export interface MinuteRow {
  label: string;
  total: number;
  percentage: string;
}

export interface TeamStats {
  form: string;
  played: Split;
  wins: Split;
  draws: Split;
  loses: Split;
  cleanSheet: Split;
  failedToScore: Split;
  goalsFor: Split;
  goalsAgainst: Split;
  averageFor: string | null;
  averageAgainst: string | null;
  minutesFor: MinuteRow[];
  minutesAgainst: MinuteRow[];
  yellow: MinuteRow[];
  red: MinuteRow[];
  overUnder: { line: string; scoredOver: number | null; scoredUnder: number | null; concededOver: number | null; concededUnder: number | null }[];
  records: {
    winStreak: number | null;
    drawStreak: number | null;
    loseStreak: number | null;
    biggestWinHome: string | null;
    biggestWinAway: string | null;
    biggestLossHome: string | null;
    biggestLossAway: string | null;
    mostScoredHome: number | null;
    mostScoredAway: number | null;
    mostConcededHome: number | null;
    mostConcededAway: number | null;
  };
  penalty: { total: number; scored: string; missed: string } | null;
  formations: { formation: string; played: number }[];
}

export type TeamInjury = Injury & { date: string };

export interface Squad {
  coach: { id: number; name: string; nationality: string | null } | null;
  players: { id: number; name: string; age: number | null; number: number | null; position: string }[];
}
