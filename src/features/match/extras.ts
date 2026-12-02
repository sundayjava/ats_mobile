import { useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api';

import type { Injury, Meeting, Prediction } from './types';

/**
 * The match screen's extra tabs. Each is read only once its tab is opened (the
 * backend counts each as a provider request the first time), and then kept:
 * none of it changes while a match is on, bar the occasional injury news.
 */
const HOUR = 60 * 60_000;

export const useHeadToHead = (id: number, enabled: boolean) =>
  useQuery<Meeting[]>({
    queryKey: ['match', id, 'h2h'],
    queryFn: ({ signal }) => api<Meeting[]>(`/mobile/matches/${id}/h2h`, { signal }),
    enabled,
    staleTime: 6 * HOUR,
  });

export const usePrediction = (id: number, enabled: boolean) =>
  useQuery<Prediction | null>({
    queryKey: ['match', id, 'prediction'],
    queryFn: ({ signal }) => api<Prediction | null>(`/mobile/matches/${id}/prediction`, { signal }),
    enabled,
    staleTime: 6 * HOUR,
  });

export const useInjuries = (id: number, enabled: boolean) =>
  useQuery<Injury[]>({
    queryKey: ['match', id, 'injuries'],
    queryFn: ({ signal }) => api<Injury[]>(`/mobile/matches/${id}/injuries`, { signal }),
    enabled,
    staleTime: HOUR,
  });
