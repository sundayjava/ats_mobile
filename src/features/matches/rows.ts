import { insertAds, MATCH_LIST_ADS, type AdRow } from '@/features/ads/placement';

import { TABLE_LEAGUES } from '@/features/tables/leagues';

import { groupByLeague, rank } from './group';
import type { TeamFixtures } from './teamFixtures';
import { type Fixture, isLive } from './types';

export type MatchListRow =
  | { type: 'header'; key: string; title: string; subtitle?: string; /** A competition's heading shows its logo. */ leagueId?: number }
  | { type: 'match'; key: string; fixture: Fixture; highlight: boolean; divider: boolean }
  | AdRow;

/** The words the lists use, passed in so the building stays pure and testable. */
export interface RowLabels {
  /** "Saturday 6 Dec" for a match's day, in the phone's language. */
  formatDay: (iso: string) => string;
}

const byKickoff = (a: Fixture, b: Fixture) => a.date.localeCompare(b.date) || a.id - b.id;
const plays = (f: Fixture, ids: ReadonlySet<number>) => ids.has(f.home.id) || ids.has(f.away.id);

/** The local calendar day of a match, to group the days of an upcoming list. */
const dayOf = (iso: string) => {
  const d = new Date(iso);
  return `${d.getFullYear()}-${d.getMonth()}-${d.getDate()}`;
};

/** Rows being assembled: a heading and its matches at a time. */
function builder() {
  const rows: MatchListRow[] = [];
  const section = (key: string, title: string, subtitle: string | undefined, list: readonly Fixture[], highlight = false) => {
    if (list.length === 0) return;
    rows.push({ type: 'header', key: `h-${key}`, title, subtitle });
    for (const fixture of list) rows.push({ type: 'match', key: `m-${key}-${fixture.id}`, fixture, highlight, divider: false });
  };
  return { rows, section };
}

/**
 * Lines and ads, last. A line under a match only when another match follows it: between a match
 * and a heading or an ad there is space already, and a line there would be clutter.
 */
function finish(rows: MatchListRow[], withAds: boolean): MatchListRow[] {
  const lines = (list: MatchListRow[]) =>
    list.forEach((row, i) => {
      if (row.type === 'match') row.divider = list[i + 1]?.type === 'match';
    });

  if (!withAds) {
    lines(rows);
    return rows;
  }

  const withAdRows = insertAds(rows, (r) => r.type === 'match', MATCH_LIST_ADS) as MatchListRow[];
  lines(withAdRows);
  return withAdRows;
}

/** The competitions we feature (the ones with tables): their matches come ahead of all others. */
const FEATURED = new Set(TABLE_LEAGUES.map((l) => l.id));

/**
 * A day's matches as the "Live" tab shows them: every match in play first, in one run with no league
 * heading (the red minute says it; the featured competitions' matches lead it, the others follow by
 * ranking), then the rest grouped by competition under its name: the featured
 * competitions first, then every other one by how much people look for it. Clubs followed are marked
 * wherever they sit.
 */
export function buildLiveRows(fixtures: readonly Fixture[], followed: ReadonlySet<number>, _labels?: RowLabels, withAds = true): MatchListRow[] {
  const { rows } = builder();

  // The live run: featured competitions' matches first, the others by how much people look for their competition, then by kick-off.
  const byImportance = (a: Fixture, b: Fixture) =>
    Number(FEATURED.has(b.league.id)) - Number(FEATURED.has(a.league.id)) ||
    rank(a.league.id) - rank(b.league.id) ||
    a.league.country.localeCompare(b.league.country) ||
    a.league.name.localeCompare(b.league.name) ||
    byKickoff(a, b);

  for (const fixture of fixtures.filter(isLive).sort(byImportance)) {
    rows.push({ type: 'match', key: `m-live-${fixture.id}`, fixture, highlight: plays(fixture, followed), divider: false });
  }

  // groupByLeague orders by how much people look for a competition; the featured ones are lifted ahead.
  const groups = groupByLeague(fixtures.filter((f) => !isLive(f)));
  const ordered = [...groups.filter((g) => FEATURED.has(g.league.id)), ...groups.filter((g) => !FEATURED.has(g.league.id))];

  for (const { league, fixtures: list } of ordered) {
    rows.push({ type: 'header', key: `h-l${league.id}`, title: league.name, subtitle: league.country, leagueId: league.id });
    for (const fixture of list) {
      rows.push({ type: 'match', key: `m-l${league.id}-${fixture.id}`, fixture, highlight: plays(fixture, followed), divider: false });
    }
  }
  return finish(rows, withAds);
}

/**
 * "Your club": what is in play, then what is coming, then the last results. The only headings are
 * the days (a match's date is information); there is no "live", "recent" or club heading, and no mark
 * on the rows, because everything on this tab is the club's.
 */
export function buildClubRows(team: TeamFixtures, labels: RowLabels): MatchListRow[] {
  const { rows, section } = builder();
  const byDay = (key: string, list: readonly Fixture[]) => {
    const days = new Map<string, Fixture[]>();
    for (const fixture of list) days.set(dayOf(fixture.date), [...(days.get(dayOf(fixture.date)) ?? []), fixture]);
    for (const [day, matches] of days) section(`${key}-${day}`, labels.formatDay(matches[0]!.date), undefined, matches);
  };

  const live = new Map(team.live.map((f) => [f.id, f]));
  // What is in play sits at the top with no heading of its own.
  for (const fixture of live.values()) {
    rows.push({ type: 'match', key: `m-club-live-${fixture.id}`, fixture, highlight: false, divider: false });
  }
  byDay('club-next', team.upcoming);
  byDay('club-past', team.recent);
  return finish(rows, false);
}

/** What the Following tab shows, and why: the day's own matches, a look-ahead, or the day's matches as a fallback. */
export type FollowingKind = 'day' | 'ahead' | 'fallback';

/**
 * "Following": every match of every followed club on the chosen day (what is in play first). If none
 * of them plays that day: the next match of each club, by day; and if even that is not known, the
 * day's matches, so the screen is never empty.
 */
export function buildFollowingRows(
  dayFixtures: readonly Fixture[],
  followed: ReadonlySet<number>,
  next: readonly Fixture[],
  labels: RowLabels,
  withAds = true,
): { rows: MatchListRow[]; kind: FollowingKind } {
  const mine = dayFixtures.filter((f) => plays(f, followed)).sort(byKickoff);

  const plain = (list: readonly Fixture[], key: string) =>
    list.map((fixture): MatchListRow => ({ type: 'match', key: `m-${key}-${fixture.id}`, fixture, highlight: false, divider: false }));

  if (mine.length > 0) {
    // No headings and no marks: it is all the followed clubs'. What is in play is first.
    const rows = [...plain(mine.filter(isLive), 'f-live'), ...plain(mine.filter((f) => !isLive(f)), 'f-day')];
    return { rows: finish(rows, withAds), kind: 'day' };
  }

  // The same match can be the next of two followed clubs: listed once.
  const ahead = [...new Map(next.map((f) => [f.id, f])).values()].sort(byKickoff).slice(0, 6);
  if (ahead.length > 0) {
    const { rows, section } = builder();
    for (const row of plain(ahead.filter(isLive), 'a-live')) rows.push(row);
    const days = new Map<string, Fixture[]>();
    for (const fixture of ahead.filter((f) => !isLive(f))) days.set(dayOf(fixture.date), [...(days.get(dayOf(fixture.date)) ?? []), fixture]);
    for (const [key, list] of days) section(`a-${key}`, labels.formatDay(list[0]!.date), undefined, list);
    return { rows: finish(rows, false), kind: 'ahead' };
  }

  return { rows: buildLiveRows(dayFixtures, followed, labels, withAds), kind: 'fallback' };
}
