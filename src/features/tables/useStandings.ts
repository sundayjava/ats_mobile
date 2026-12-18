import { queryOptions, useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api';
import { askForFresh, freshParam } from '@/lib/fresh';

import type { StandingsGroup } from './types';

/**
 * A competition's table. It changes only when a match ends, and the backend
 * serves it from a day's cache, so it is kept for ten minutes here and what was
 * seen last is shown at once while a fresh copy loads quietly.
 */
export const standingsQuery = (leagueId: number) =>
  queryOptions({
    queryKey: ['standings', leagueId] as const,
    queryFn: ({ signal }) => api<StandingsGroup[]>(`/mobile/standings?league=${leagueId}${freshParam(`standings:${leagueId}`)}`, { signal }),
    staleTime: 10 * 60_000,
  });

export function useStandings(leagueId: number) {
  return useQuery({
    ...standingsQuery(leagueId),
    // The same table stays up while it refreshes; another competition shows its own loading state, never the last one's table.
    placeholderData: (previous, previousQuery) => (previousQuery?.queryKey[1] === leagueId ? previous : undefined),
  });
}

/** A pull-to-refresh on a table: the next read skips the shared copy (see lib/fresh.ts). */
export const askForFreshStandings = (leagueId: number) => askForFresh(`standings:${leagueId}`);
