import { insertAds, MATCH_LIST_ADS, type AdRow } from '@/features/ads/placement';

import { groupFixtures } from './group';
import type { Fixture } from './types';

export type MatchListRow =
  | { type: 'header'; key: string; title: string; subtitle?: string }
  | { type: 'match'; key: string; fixture: Fixture; highlight: boolean }
  | AdRow;

/**
 * The day as ONE flat list of rows (headings, matches, ads) so the screen can
 * draw only what is on screen, and an ad only loads when it is scrolled to.
 */
export function buildMatchRows(
  fixtures: readonly Fixture[],
  favoriteClubId: number | null,
  labels: { yourClub: string; liveNow: string },
  withAds = true,
): MatchListRow[] {
  const { mine, live, leagues } = groupFixtures(fixtures, favoriteClubId);
  const rows: MatchListRow[] = [];

  const section = (key: string, title: string, subtitle: string | undefined, list: readonly Fixture[], highlight = false) => {
    if (list.length === 0) return;
    rows.push({ type: 'header', key: `h-${key}`, title, subtitle });
    for (const fixture of list) rows.push({ type: 'match', key: `m-${fixture.id}`, fixture, highlight });
  };

  section('mine', labels.yourClub, undefined, mine, true);
  section('live', labels.liveNow, undefined, live);
  for (const { league, fixtures: list } of leagues) section(`l${league.id}`, league.name, league.country, list);

  return withAds ? (insertAds(rows, (r) => r.type === 'match', MATCH_LIST_ADS) as MatchListRow[]) : rows;
}
