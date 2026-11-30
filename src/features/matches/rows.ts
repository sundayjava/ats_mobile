import { insertAds, MATCH_LIST_ADS, type AdRow } from '@/features/ads/placement';

import { type Followed, groupFixtures } from './group';
import type { Fixture } from './types';

export type MatchListRow =
  | { type: 'header'; key: string; title: string; subtitle?: string }
  | { type: 'match'; key: string; fixture: Fixture; highlight: boolean; divider: boolean }
  | AdRow;

/**
 * The day as ONE flat list of rows (headings, matches, ads) so the screen can
 * draw only what is on screen, and an ad only loads when it is scrolled to.
 */
export function buildMatchRows(
  fixtures: readonly Fixture[],
  followed: Followed,
  labels: { yourClub: string; following: string; liveNow: string },
  withAds = true,
): MatchListRow[] {
  const { mine, following, live, leagues } = groupFixtures(fixtures, followed);
  const rows: MatchListRow[] = [];

  const section = (key: string, title: string, subtitle: string | undefined, list: readonly Fixture[], highlight = false) => {
    if (list.length === 0) return;
    rows.push({ type: 'header', key: `h-${key}`, title, subtitle });
    for (const fixture of list) rows.push({ type: 'match', key: `m-${fixture.id}`, fixture, highlight, divider: false });
  };

  section('mine', labels.yourClub, undefined, mine, true);
  section('following', labels.following, undefined, following, true);
  section('live', labels.liveNow, undefined, live);
  for (const { league, fixtures: list } of leagues) section(`l${league.id}`, league.name, league.country, list);

  // A line under a match only when another match follows it: between a match and a
  // heading or an ad there is space already, and a line there would be clutter.
  rows.forEach((row, i) => {
    if (row.type === 'match') row.divider = rows[i + 1]?.type === 'match';
  });

  if (!withAds) return rows;

  const withAdRows = insertAds(rows, (r) => r.type === 'match', MATCH_LIST_ADS) as MatchListRow[];
  // An ad now sits where two matches were: the line that was between them goes.
  withAdRows.forEach((row, i) => {
    if (row.type === 'match') row.divider = withAdRows[i + 1]?.type === 'match';
  });
  return withAdRows;
}
