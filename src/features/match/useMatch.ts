import { useQuery, useQueryClient } from '@tanstack/react-query';

import { type Fixture, isLive } from '@/features/matches/types';
import { api } from '@/lib/api';

import type { MatchDetail } from './types';

const LIVE_REFRESH_MS = 20_000;

/**
 * One match in full. While it is live it refreshes every 20 seconds and
 * otherwise is read once. It is shown from what the matches list already knew
 * the moment the screen opens (see `useListedFixture`), so the header never
 * waits on this request.
 */
export function useMatch(id: number) {
  return useQuery<MatchDetail>({
    queryKey: ['match', id],
    queryFn: ({ signal }) => api<MatchDetail>(`/mobile/matches/${id}`, { signal }),
    refetchInterval: (query) => {
      const status = query.state.data?.fixture.fixture.status.short;
      return status && isLive({ status: { short: status } } as Fixture) ? LIVE_REFRESH_MS : false;
    },
    staleTime: 15_000,
  });
}

/** The match as the list on the Matches tab has it, if that list has been loaded: enough to draw the header at once. */
export function useListedFixture(id: number): Fixture | undefined {
  const client = useQueryClient();
  for (const [, days] of client.getQueriesData<Fixture[]>({ queryKey: ['fixtures'] })) {
    const found = days?.find((f) => f.id === id);
    if (found) return found;
  }
  return undefined;
}
