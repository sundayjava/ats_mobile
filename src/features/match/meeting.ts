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
