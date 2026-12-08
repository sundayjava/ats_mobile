import { useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api';

export interface LineupMatch {
  fixtureId: number;
  leagueId: number;
  leagueName: string;
  kickoff: number;
  home: { id: number; name: string };
  away: { id: number; name: string };
}

/** The matches whose starting elevens are out, soonest first. */
export function useLineups() {
  return useQuery<LineupMatch[]>({
    queryKey: ['lineups-feed'],
    queryFn: ({ signal }) => api<LineupMatch[]>('/mobile/lineups', { signal }),
    staleTime: 60_000,
    refetchInterval: 2 * 60_000,
  });
}
