import type { MatchDetail } from './types';

/** The tabs of a match, in the order the website shows them. */
export const MATCH_DETAIL_TABS = ['info', 'predictions', 'summary', 'highlights', 'stats', 'lineups', 'injuries', 'table', 'h2h'] as const;
export type MatchDetailTab = (typeof MATCH_DETAIL_TABS)[number];

const NOT_STARTED = ['NS', 'TBD'];

/**
 * Which tabs a match has, decided from what is already loaded (same rules as the website): info and
 * head to head always; predictions before kick-off; summary and stats once their data is there; line-ups always (the tab says
 * so when they are not out yet); injuries and the table only in the competitions we feature.
 */
export function availableTabs(
  data: Pick<MatchDetail, 'events' | 'lineups'> | undefined,
  status: string | undefined,
  hasStats: boolean,
  featured: boolean,
  hasHighlight = false,
): MatchDetailTab[] {
  return MATCH_DETAIL_TABS.filter((tab) => {
    switch (tab) {
      case 'info':
      case 'lineups':
        return true;
      case 'predictions':
        return !!status && NOT_STARTED.includes(status);
      case 'summary':
        return (data?.events.length ?? 0) > 0;
      case 'highlights':
        return hasHighlight;
      case 'stats':
        return hasStats;
      case 'h2h':
        return true;
      case 'injuries':
      case 'table':
        return featured;
    }
  });
}
