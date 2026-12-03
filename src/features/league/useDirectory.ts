import { useInfiniteQuery } from '@tanstack/react-query';

import { api } from '@/lib/api';

export interface DirectoryCompetition {
  id: number;
  name: string;
  type: 'league' | 'cup';
  /** The provider's spelling: "World" for the international ones. */
  country: string;
}

export interface DirectoryPage {
  items: DirectoryCompetition[];
  total: number;
  /** Where the next page starts, or null on the last. */
  nextOffset: number | null;
}

/** The line under a competition's name: where it is, and that it is a cup. */
export function directorySubtitle(c: Pick<DirectoryCompetition, 'country' | 'type'>): string {
  const place = c.country === 'World' ? 'International' : c.country;
  return c.type === 'cup' ? `${place} · Cup` : place;
}

/** Each competition once, in order, however the pages overlapped (a season changing over between two taps). */
export function uniqueCompetitions(pages: readonly DirectoryPage[]): DirectoryCompetition[] {
  const seen = new Set<number>();
  const out: DirectoryCompetition[] = [];
  for (const c of pages.flatMap((p) => p.items)) {
    if (!seen.has(c.id)) {
      seen.add(c.id);
      out.push(c);
    }
  }
  return out;
}

/**
 * The competitions beyond the ones already listed, thirty at a time. Nothing is asked for until `enabled`
 * (the "Show more leagues" tap), so opening the screen costs nothing.
 */
export const useCompetitionDirectory = (exclude: readonly number[], enabled: boolean) =>
  useInfiniteQuery<DirectoryPage, Error, DirectoryPage[], (string | number)[], number>({
    queryKey: ['competitions', 'directory', exclude.join(',')],
    queryFn: ({ pageParam, signal }) => api<DirectoryPage>(`/mobile/competitions?offset=${pageParam}&exclude=${exclude.join(',')}`, { signal }),
    initialPageParam: 0,
    getNextPageParam: (last) => last.nextOffset ?? undefined,
    select: (data) => data.pages,
    enabled,
    staleTime: 60 * 60_000,
    retry: false,
  });
