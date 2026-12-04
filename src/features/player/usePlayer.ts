import { useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api';

import type { Absence, Bio, Career, Coach, PlayerStats, Transfer, Trophy } from './types';

/** A player's screen. The header loads at once; each view only when its tab opens. */
const HOUR = 60 * 60_000;

export const usePlayer = (id: number) =>
  useQuery<Bio>({ queryKey: ['player', id], queryFn: ({ signal }) => api<Bio>(`/mobile/players/${id}`, { signal }), staleTime: 24 * HOUR });

export const usePlayerStats = (id: number, season: number | null, enabled: boolean) =>
  useQuery<PlayerStats>({
    queryKey: ['player', id, 'stats', season],
    queryFn: ({ signal }) => api<PlayerStats>(`/mobile/players/${id}/stats${season ? `?season=${season}` : ''}`, { signal }),
    enabled,
    staleTime: HOUR,
  });

/**
 * The whole career: goals, assists and appearances over every season. The server reads a season at a
 * time, so this is asked for only when the person taps for it, and kept for a day on the phone.
 */
export const usePlayerCareer = (id: number, enabled: boolean) =>
  useQuery<Career>({
    queryKey: ['player', id, 'career'],
    queryFn: ({ signal }) => api<Career>(`/mobile/players/${id}/career`, { signal }),
    enabled,
    staleTime: 24 * HOUR,
    retry: 1,
  });

export const usePlayerTransfers = (id: number, enabled: boolean) =>
  useQuery<Transfer[]>({ queryKey: ['player', id, 'transfers'], queryFn: ({ signal }) => api<Transfer[]>(`/mobile/players/${id}/transfers`, { signal }), enabled, staleTime: 24 * HOUR });

export const usePlayerTrophies = (id: number, enabled: boolean) =>
  useQuery<Trophy[]>({ queryKey: ['player', id, 'trophies'], queryFn: ({ signal }) => api<Trophy[]>(`/mobile/players/${id}/trophies`, { signal }), enabled, staleTime: 24 * HOUR });

export const usePlayerAbsences = (id: number, enabled: boolean) =>
  useQuery<Absence[]>({ queryKey: ['player', id, 'absences'], queryFn: ({ signal }) => api<Absence[]>(`/mobile/players/${id}/injuries`, { signal }), enabled, staleTime: 6 * HOUR });

export const useCoach = (id: number) =>
  useQuery<Coach>({ queryKey: ['coach', id], queryFn: ({ signal }) => api<Coach>(`/mobile/coaches/${id}`, { signal }), staleTime: 24 * HOUR });
