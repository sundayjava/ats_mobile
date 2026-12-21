import { insertAds, MATCH_LIST_ADS, type AdRow } from '@/features/ads/placement';

import { groupByLeague } from './group';
import type { TeamFixtures } from './teamFixtures';
import { type Fixture, isLive } from './types';

export type MatchListRow =
  | { type: 'header'; key: string; title: string; subtitle?: string; /** A competition's heading shows its logo. */ leagueId?: number }
  | { type: 'match'; key: string; fixture: Fixture; highlight: boolean }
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
    for (const fixture of list) rows.push({ type: 'match', key: `m-${key}-${fixture.id}`, fixture, highlight });
  };
  return { rows, section };
}

/** Ads, last: they go between the matches, never first or last. */
function finish(rows: MatchListRow[], withAds: boolean): MatchListRow[] {
  return withAds ? (insertAds(rows, (r) => r.type === 'match', MATCH_LIST_ADS) as MatchListRow[]) : rows;
}

/**
 * A day's matches as the "All" tab shows them, the way the website's fixtures page does: grouped by
 * competition, the competition with the most important match first (then our featured order, then
 * name), and by kick-off inside each. A match in play stays in its competition and shows its red
 * minute, so nothing jumps to the top and back. Clubs followed are marked wherever they sit.
 */
export function buildDayRows(fixtures: readonly Fixture[], followed: ReadonlySet<number>, _labels?: RowLabels, withAds = true): MatchListRow[] {
  const { rows } = builder();
  for (const { league, fixtures: list } of groupByLeague(fixtures)) {
    rows.push({ type: 'header', key: `h-l${league.id}`, title: league.name, subtitle: league.country, leagueId: league.id });
    for (const fixture of list) {
      rows.push({ type: 'match', key: `m-${fixture.id}`, fixture, highlight: plays(fixture, followed) });
    }
  }
  return finish(rows, withAds);
}

/** "Live": only the matches in play right now, grouped and ordered as "All" is. */
export function buildLiveRows(fixtures: readonly Fixture[], followed: ReadonlySet<number>, withAds = true): MatchListRow[] {
  return buildDayRows(fixtures.filter(isLive), followed, undefined, withAds);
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
    rows.push({ type: 'match', key: `m-club-live-${fixture.id}`, fixture, highlight: false });
  }
  byDay('club-next', team.upcoming);
  byDay('club-past', team.recent);
  return finish(rows, false);
}

/** What the Following tab shows, and why: the day's own matches, a look-ahead, or the day's matches as a fallback. */
export type FollowingKind = 'day' | 'ahead' | 'fallback';

/**
 * "Following": every match of every followed club on the chosen day, by kick-off. If none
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
    list.map((fixture): MatchListRow => ({ type: 'match', key: `m-${key}-${fixture.id}`, fixture, highlight: false }));

  if (mine.length > 0) {
    // No headings and no marks: it is all the followed clubs'. By kick-off; a match in play keeps its place
    // and key, so it never jumps (or redraws) when it kicks off or finishes.
    return { rows: finish(plain(mine, 'f-day'), withAds), kind: 'day' };
  }

  // The same match can be the next of two followed clubs: listed once.
  const ahead = [...new Map(next.map((f) => [f.id, f])).values()].sort(byKickoff).slice(0, 6);
  if (ahead.length > 0) {
    const { rows, section } = builder();
    const days = new Map<string, Fixture[]>();
    for (const fixture of ahead) days.set(dayOf(fixture.date), [...(days.get(dayOf(fixture.date)) ?? []), fixture]);
    for (const [key, list] of days) section(`a-${key}`, labels.formatDay(list[0]!.date), undefined, list);
    return { rows: finish(rows, false), kind: 'ahead' };
  }

  return { rows: buildDayRows(dayFixtures, followed, labels, withAds), kind: 'fallback' };
}
