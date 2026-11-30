import { type Fixture, isLive } from './types';

export interface LeagueGroup {
  league: Fixture['league'];
  fixtures: Fixture[];
}

/** The competitions people look for first, in this order; every other one follows by country then name. */
const FIRST = [2, 39, 140, 135, 78, 61, 3, 848, 94, 88, 203, 307, 253];

const rank = (leagueId: number) => {
  const at = FIRST.indexOf(leagueId);
  return at === -1 ? FIRST.length : at;
};

const byKickoff = (a: Fixture, b: Fixture) => a.date.localeCompare(b.date) || a.id - b.id;

/**
 * The day as the screen lists it: the followed club's match on its own at the
 * top, then live matches, then the rest grouped by competition.
 */
export function groupFixtures(
  fixtures: readonly Fixture[],
  favoriteClubId: number | null,
): { mine: Fixture[]; live: Fixture[]; leagues: LeagueGroup[] } {
  const isMine = (f: Fixture) =>
    favoriteClubId !== null && (f.home.id === favoriteClubId || f.away.id === favoriteClubId);

  const mine = fixtures.filter(isMine).sort(byKickoff);
  const rest = fixtures.filter((f) => !isMine(f));
  const live = rest.filter(isLive).sort(byKickoff);

  const groups = new Map<number, LeagueGroup>();
  for (const fixture of rest.filter((f) => !isLive(f)).sort(byKickoff)) {
    const group = groups.get(fixture.league.id) ?? { league: fixture.league, fixtures: [] };
    group.fixtures.push(fixture);
    groups.set(fixture.league.id, group);
  }

  const leagues = [...groups.values()].sort(
    (a, b) =>
      rank(a.league.id) - rank(b.league.id) ||
      a.league.country.localeCompare(b.league.country) ||
      a.league.name.localeCompare(b.league.name),
  );

  return { mine, live, leagues };
}
