import { useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api';

import type { Squad, TeamInjury, TeamPage, TeamSeason, TeamStats } from './types';

/**
 * A club's screen. Each part is read only when its tab is opened (the backend counts each as a provider
 * request the first time) and then kept: a club's profile and squad barely change, its matches change
 * when one ends.
 */
const MINUTE = 60_000;

const withLeague = (league: number | null) => (league ? `?league=${league}` : '');

/** `league` is the competition the club was opened from, when the app knows it. */
export const useTeamPage = (id: number, league: number | null) =>
  useQuery<TeamPage>({
    queryKey: ['team', id, league],
    queryFn: ({ signal }) => api<TeamPage>(`/mobile/teams/${id}${withLeague(league)}`, { signal }),
    staleTime: 60 * MINUTE,
  });

/** Fixtures and Results share this one list, so the second tab opens at once. */
export const useTeamSeason = (id: number, league: number | null, enabled: boolean) =>
  useQuery<TeamSeason>({
    queryKey: ['team', id, 'season', league],
    queryFn: ({ signal }) => api<TeamSeason>(`/mobile/teams/${id}/season${withLeague(league)}`, { signal }),
    enabled,
    staleTime: 5 * MINUTE,
  });

export const useTeamStats = (id: number, enabled: boolean) =>
  useQuery<TeamStats | null>({
    queryKey: ['team', id, 'stats'],
    queryFn: ({ signal }) => api<TeamStats | null>(`/mobile/teams/${id}/stats`, { signal }),
    enabled,
    staleTime: 30 * MINUTE,
  });

export const useTeamInjuries = (id: number, enabled: boolean) =>
  useQuery<TeamInjury[]>({
    queryKey: ['team', id, 'injuries'],
    queryFn: ({ signal }) => api<TeamInjury[]>(`/mobile/teams/${id}/injuries`, { signal }),
    enabled,
    staleTime: 60 * MINUTE,
  });

export const useTeamSquad = (id: number, enabled: boolean) =>
  useQuery<Squad>({
    queryKey: ['team', id, 'squad'],
    queryFn: ({ signal }) => api<Squad>(`/mobile/teams/${id}/squad-details`, { signal }),
    enabled,
    staleTime: 60 * MINUTE,
  });
