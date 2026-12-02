import { useQuery } from '@tanstack/react-query';

import type { TeamInjury, TeamSeason } from '@/features/team/types';
import { api } from '@/lib/api';

import type { LeaderKind, Leader, LeaguePage } from './types';

const MINUTE = 60_000;

/** A competition's screen. The header at once; each tab only when it opens. */
export const useLeaguePage = (id: number) =>
  useQuery<LeaguePage>({ queryKey: ['league', id], queryFn: ({ signal }) => api<LeaguePage>(`/mobile/leagues/${id}`, { signal }), staleTime: 60 * MINUTE });

/** Fixtures and Results share this one list. */
export const useLeagueMatches = (id: number, enabled: boolean) =>
  useQuery<TeamSeason>({ queryKey: ['league', id, 'matches'], queryFn: ({ signal }) => api<TeamSeason>(`/mobile/leagues/${id}/matches`, { signal }), enabled, staleTime: 5 * MINUTE });

export const useLeaders = (id: number, kind: LeaderKind, enabled: boolean) =>
  useQuery<Leader[]>({ queryKey: ['league', id, 'leaders', kind], queryFn: ({ signal }) => api<Leader[]>(`/mobile/leagues/${id}/leaders?kind=${kind}`, { signal }), enabled, staleTime: 30 * MINUTE });

export const useLeagueInjuries = (id: number, enabled: boolean) =>
  useQuery<TeamInjury[]>({ queryKey: ['league', id, 'injuries'], queryFn: ({ signal }) => api<TeamInjury[]>(`/mobile/leagues/${id}/injuries`, { signal }), enabled, staleTime: 60 * MINUTE });
