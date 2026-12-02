import type { MatchDetail } from './types';

/** The tabs of a match, in the order the website shows them. */
export const MATCH_DETAIL_TABS = ['info', 'predictions', 'summary', 'stats', 'lineups', 'injuries', 'table', 'h2h'] as const;
export type MatchDetailTab = (typeof MATCH_DETAIL_TABS)[number];

const NOT_STARTED = ['NS', 'TBD'];

/**
 * Which tabs a match has, decided from what is already loaded (same rules as the
 * website): info always; summary, stats and line-ups only once their data is
 * there; predictions only before kick-off; and predictions, injuries, table and
 * head to head only in the competitions we feature.
 */
export function availableTabs(
  data: Pick<MatchDetail, 'events' | 'statistics' | 'lineups' | 'featured'> | undefined,
  status: string | undefined,
  hasStats: boolean,
): MatchDetailTab[] {
  return MATCH_DETAIL_TABS.filter((tab) => {
    switch (tab) {
      case 'info':
        return true;
      case 'predictions':
        return data?.featured === true && !!status && NOT_STARTED.includes(status);
      case 'summary':
        return (data?.events.length ?? 0) > 0;
      case 'stats':
        return hasStats;
      case 'lineups':
        return (data?.lineups.length ?? 0) >= 2;
      case 'injuries':
      case 'table':
      case 'h2h':
        return data?.featured === true;
    }
  });
}
