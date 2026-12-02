import { insertAds, MATCH_LIST_ADS, type AdRow } from '@/features/ads/placement';

import { groupFixtures } from './group';
import type { TeamFixtures } from './teamFixtures';
import { type Fixture, isLive } from './types';

export type MatchListRow =
  | { type: 'header'; key: string; title: string; subtitle?: string }
  | { type: 'match'; key: string; fixture: Fixture; highlight: boolean; divider: boolean }
  | AdRow;

/** The words the lists use, passed in so the building stays pure and testable. */
export interface RowLabels {
  liveNow: string;
  following: string;
  comingUp: string;
  nextMatches: string;
  recent: string;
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

/** A day's matches as the "Live" tab shows them: what is in play first, then the rest by competition. Clubs followed are marked. */
export function buildLiveRows(fixtures: readonly Fixture[], followed: ReadonlySet<number>, labels: RowLabels, withAds = true): MatchListRow[] {
  const { live, leagues } = groupFixtures(fixtures, { primary: null, others: [] });
  const { rows } = builder();
  const mark = (list: readonly Fixture[]) => list.filter((f) => plays(f, followed));

  // A followed club's match is marked wherever it sits.
  const sectionMarked = (key: string, title: string, subtitle: string | undefined, list: readonly Fixture[]) => {
    const marked = new Set(mark(list).map((f) => f.id));
    if (list.length === 0) return;
    rows.push({ type: 'header', key: `h-${key}`, title, subtitle });
    for (const fixture of list) rows.push({ type: 'match', key: `m-${key}-${fixture.id}`, fixture, highlight: marked.has(fixture.id), divider: false });
  };

  sectionMarked('live', labels.liveNow, undefined, live);
  for (const { league, fixtures: list } of leagues) sectionMarked(`l${league.id}`, league.name, league.country, list);
  return finish(rows, withAds);
}

/** "Your club": what is in play, then what is coming day by day, then the last results. */
export function buildClubRows(team: TeamFixtures, labels: RowLabels): MatchListRow[] {
  const { rows, section } = builder();
  section('club-live', labels.liveNow, undefined, team.live, true);

  const days = new Map<string, Fixture[]>();
  for (const fixture of team.upcoming) {
    const key = dayOf(fixture.date);
    days.set(key, [...(days.get(key) ?? []), fixture]);
  }
  for (const [key, list] of days) section(`club-${key}`, labels.formatDay(list[0]!.date), undefined, list, true);

  section('club-recent', labels.recent, undefined, team.recent);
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

  if (mine.length > 0) {
    const { rows, section } = builder();
    section('f-live', labels.liveNow, undefined, mine.filter(isLive), true);
    section('f-day', labels.following, undefined, mine.filter((f) => !isLive(f)), true);
    return { rows: finish(rows, withAds), kind: 'day' };
  }

  // The same match can be the next of two followed clubs: listed once.
  const ahead = [...new Map(next.map((f) => [f.id, f])).values()].sort(byKickoff).slice(0, 6);
  if (ahead.length > 0) {
    const { rows, section } = builder();
    section('a-live', labels.liveNow, undefined, ahead.filter(isLive), true);
    const days = new Map<string, Fixture[]>();
    for (const fixture of ahead.filter((f) => !isLive(f))) days.set(dayOf(fixture.date), [...(days.get(dayOf(fixture.date)) ?? []), fixture]);
    for (const [key, list] of days) section(`a-${key}`, labels.formatDay(list[0]!.date), undefined, list, true);
    return { rows: finish(rows, false), kind: 'ahead' };
  }

  return { rows: buildLiveRows(dayFixtures, followed, labels, withAds), kind: 'fallback' };
}
