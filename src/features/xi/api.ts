import { useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api';

export interface SquadPlayer {
  id: number;
  name: string;
  number: number | null;
  /** Goalkeeper, Defender, Midfielder or Attacker. */
  position: string;
}

export interface PlayerHit {
  id: number;
  name: string;
  displayName: string;
  position: string;
  number: number | null;
  nationality: string | null;
}

/** The provider's photo of a player, by id. Players without one show an initial instead. */
export const playerPhoto = (id: number) => `https://media.api-sports.io/football/players/${id}.png`;

/** A club's squad. It changes a few times a season, so it is kept for an hour. */
export function useSquad(clubId: number | null) {
  return useQuery({
    queryKey: ['squad', clubId],
    queryFn: ({ signal }) => api<SquadPlayer[]>(`/mobile/teams/${clubId}/squad`, { signal }),
    enabled: clubId !== null,
    staleTime: 60 * 60_000,
  });
}

/** Any player from any club, by name; asks only once there are three letters to search. */
export function usePlayerSearch(term: string) {
  return useQuery({
    queryKey: ['player-search', term.toLowerCase()],
    queryFn: ({ signal }) => api<PlayerHit[]>(`/mobile/players/search?q=${encodeURIComponent(term)}`, { signal }),
    enabled: term.length >= 3,
    staleTime: 10 * 60_000,
  });
}
