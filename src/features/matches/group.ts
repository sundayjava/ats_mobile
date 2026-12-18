import { featuredRank, matchImportance } from './importance';
import { type Fixture, isLive } from './types';

export interface LeagueGroup {
  league: Fixture['league'];
  fixtures: Fixture[];
}

/** The competitions people look for first, in this order; every other one follows by country then name. */
const FIRST = [2, 39, 140, 135, 78, 61, 3, 848, 94, 88, 203, 307, 40, 144, 179, 253];

export const rank = (leagueId: number) => {
  const at = FIRST.indexOf(leagueId);
  return at === -1 ? FIRST.length : at;
};

const byKickoff = (a: Fixture, b: Fixture) => a.date.localeCompare(b.date) || a.id - b.id;

/** The clubs followed: the first is "your club". */
export interface Followed {
  primary: number | null;
  others: readonly number[];
}

/**
 * The day as the screen lists it: your club's match at the top, then matches of
 * the other clubs followed, then live matches, then the rest grouped by
 * competition. A match belongs to one group only (your club's, if it involves
 * it), so two followed clubs meeting are not listed twice.
 */
export function groupFixtures(
  fixtures: readonly Fixture[],
  followed: Followed,
): { mine: Fixture[]; following: Fixture[]; live: Fixture[]; leagues: LeagueGroup[] } {
  const plays = (f: Fixture, id: number | null) => id !== null && (f.home.id === id || f.away.id === id);
  const isMine = (f: Fixture) => plays(f, followed.primary);
  const isFollowing = (f: Fixture) => followed.others.some((id) => plays(f, id));

  const mine = fixtures.filter(isMine).sort(byKickoff);
  const following = fixtures.filter((f) => !isMine(f) && isFollowing(f)).sort(byKickoff);
  const rest = fixtures.filter((f) => !isMine(f) && !isFollowing(f));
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

  return { mine, following, live, leagues };
}

/**
 * Every match grouped by competition, as the website's fixtures page does: the competition with the
 * best match (see matchImportance) first, then our featured order, then name. Inside a group,
 * kick-off order, ties by team name, so nothing shuffles when a match goes live or finishes.
 */
export function groupByLeague(fixtures: readonly Fixture[]): LeagueGroup[] {
  const groups = new Map<number, LeagueGroup>();
  for (const fixture of fixtures) {
    const group = groups.get(fixture.league.id) ?? { league: fixture.league, fixtures: [] };
    group.fixtures.push(fixture);
    groups.set(fixture.league.id, group);
  }

  for (const group of groups.values()) group.fixtures.sort((a, b) => byKickoff(a, b) || a.home.name.localeCompare(b.home.name));

  const best = (g: LeagueGroup) => Math.max(...g.fixtures.map(matchImportance));
  return [...groups.values()].sort(
    (a, b) => best(b) - best(a) || featuredRank(a.league.id) - featuredRank(b.league.id) || a.league.name.localeCompare(b.league.name),
  );
}
