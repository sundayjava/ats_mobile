import type { Fixture } from './types';

/**
 * How much a match is worth putting first: the same ranking the website's fixtures page uses
 * (all-time-scores-v2 src/lib/football/importance.ts). Display only; change both together.
 */

/** The featured competitions, in the order the website shows them. */
const FEATURED_ORDER = [39, 140, 78, 2, 135, 61, 3, 848, 94, 88, 203, 307, 40, 144, 179];
const FEATURED_AT = new Map(FEATURED_ORDER.map((id, i) => [id, i]));
export const isFeatured = (leagueId: number) => FEATURED_AT.has(leagueId);
export const featuredRank = (leagueId: number) => FEATURED_AT.get(leagueId) ?? Infinity;

/** The competitions readers come for. */
const TOP_COMPETITIONS: ReadonlySet<number> = new Set([2, 39, 140, 135, 78, 61, 1, 4, 5, 6, 9]);
/** Worth showing, behind the top tier. */
const NOTABLE_COMPETITIONS: ReadonlySet<number> = new Set([536, 36]);
/** Domestic cups: low on their own, lifted when a big side is in the tie. */
const CUPS: ReadonlySet<number> = new Set([45, 48, 143, 137, 81, 66]);

/** Clubs and national teams whose matches draw readers whatever the competition (exact provider team ids). */
const STAR_TEAMS: ReadonlySet<number> = new Set([
  33, 50, 40, 42, 49, 47, // England
  541, 529, 530, // Spain
  157, 165, // Germany
  85, // France
  496, 505, 489, 492, // Italy
  211, 212, 194, // Portugal, Netherlands
  9, 10, 2, 25, 6, 26, 27, 768, 1118, 1, 3, 7, 8, 2384, 16, // national teams
  19, 1504, 13, 31, 32, 1530, 1501, 1532, // Africa
]);

/** Higher is more important: the competition sets the base (3 top, 2 notable or featured, 1 cup, 0 other), each star team adds one. */
export function matchImportance(f: Pick<Fixture, 'league' | 'home' | 'away'>): number {
  const id = f.league.id;
  const competition = TOP_COMPETITIONS.has(id) ? 3 : NOTABLE_COMPETITIONS.has(id) || isFeatured(id) ? 2 : CUPS.has(id) ? 1 : 0;
  return competition + Number(STAR_TEAMS.has(f.home.id)) + Number(STAR_TEAMS.has(f.away.id));
}
