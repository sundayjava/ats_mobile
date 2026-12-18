import type { Fixture } from '@/features/matches/types';

import type { Meeting } from './types';

/**
 * A league's or club's listed match in the shape the match list's row draws, so every list of matches
 * in the app looks the same. Whatever the list does not carry (a minute, a country) is left empty.
 */
export function meetingToFixture(m: Meeting): Fixture {
  return {
    id: m.id,
    date: m.date,
    status: { short: m.status, elapsed: null, extra: null },
    league: { id: m.league.id, name: m.league.name, country: '' },
    home: { id: m.home.id, name: m.home.name },
    away: { id: m.away.id, name: m.away.name },
    goals: m.goals,
  };
}

/** What a past-matches list row may carry: the head-to-head and form lists hold a loose mix of the two shapes. */
type LooseRow = Pick<Meeting, 'id' | 'date' | 'goals'> & {
  status?: string | Fixture['status'];
  league: { id: number; name: string };
  home: { id: number; name: string };
  away: { id: number; name: string };
};

/** Any listed past match as the match list's row draws it; with no status given, a score means it is over. */
export function rowToFixture(m: LooseRow): Fixture {
  const known = m.status;
  const finished = m.goals.home !== null || m.goals.away !== null;
  return {
    id: m.id,
    date: m.date,
    status: typeof known === 'object' ? known : { short: known ?? (finished ? 'FT' : 'NS'), elapsed: null, extra: null },
    league: { id: m.league.id, name: m.league.name, country: '' },
    home: { id: m.home.id, name: m.home.name },
    away: { id: m.away.id, name: m.away.name },
    goals: m.goals,
  };
}
