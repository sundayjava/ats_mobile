import { queryOptions, useQueries, useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api';

import type { Fixture } from './types';
import { isLive } from './types';

/** One club's matches as the backend sends them: in play now, still to come, and just played. */
export interface TeamFixtures {
  live: Fixture[];
  upcoming: Fixture[];
  recent: Fixture[];
}

const LIVE_REFRESH_MS = 20_000;
const QUIET_REFRESH_MS = 5 * 60_000;

/** A club's current and upcoming matches. Shared by the "Your club" tab and the "Following" tab's look-ahead, so a club is asked for once. */
export const teamFixturesQuery = (teamId: number) =>
  queryOptions({
    queryKey: ['team-fixtures', teamId] as const,
    queryFn: ({ signal }) => api<TeamFixtures>(`/mobile/teams/${teamId}/fixtures`, { signal }),
    staleTime: 60_000,
  });

/** Your club's matches. While one is in play it refreshes every 20 seconds, otherwise every five minutes. */
export function useTeamFixtures(teamId: number | null) {
  return useQuery({
    ...teamFixturesQuery(teamId ?? 0),
    enabled: teamId !== null,
    refetchInterval: (query) => (query.state.data?.live.some(isLive) ? LIVE_REFRESH_MS : QUIET_REFRESH_MS),
    placeholderData: (previous) => previous,
  });
}

/**
 * The next match of each club in `teamIds`, for the Following tab on a day when none of them plays.
 * Nothing is asked for unless `enabled`, so a day that has matches costs nothing extra.
 */
export function useNextMatches(teamIds: readonly number[], enabled: boolean) {
  const results = useQueries({
    queries: teamIds.map((id) => ({ ...teamFixturesQuery(id), enabled })),
  });

  const settled = results.every((r) => !r.isPending);
  const matches = results.flatMap((r) => [...(r.data?.live ?? []), ...(r.data?.upcoming.slice(0, 1) ?? [])]);

  return {
    matches,
    /** Still waiting on at least one club (and nothing to show yet). */
    isPending: enabled && !settled && matches.length === 0,
    /** Every club failed. */
    isError: enabled && results.length > 0 && results.every((r) => r.isError),
  };
}
