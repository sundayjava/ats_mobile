import { useInfiniteQuery, useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api';
import { askForFresh, freshParam } from '@/lib/fresh';

import { deviceRegion, playableIn } from './region';
import type { Highlight, HighlightsPage } from './types';

const PAGE_SIZE = 20;

/** The phone's country, so the server gives the version of a match's video that plays here. */
const countryParam = (lead = '&') => {
  const region = deviceRegion();
  return region ? `${lead}country=${region}` : '';
};
const FRESH = 'highlights';

/** A pull-to-refresh: the next read of the first page skips the shared copy (see lib/fresh.ts). */
export const askForFreshHighlights = () => askForFresh(FRESH);

/** The newest highlights from the official channels, a page at a time. */
export function useHighlights() {
  return useInfiniteQuery({
    queryKey: ['highlights'],
    queryFn: ({ pageParam, signal }) =>
      api<HighlightsPage>(`/mobile/highlights?page=${pageParam}&limit=${PAGE_SIZE}${countryParam()}${pageParam === 1 ? freshParam(FRESH) : ''}`, { signal }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.hasNext ? last.page + 1 : undefined),
    staleTime: 2 * 60_000,
    // Videos that cannot play in the person's country are not shown at all.
    select: (data) => {
      const region = deviceRegion();
      return { ...data, pages: data.pages.map((page) => ({ ...page, items: page.items.filter((h) => playableIn(h, region)) })) };
    },
  });
}

/**
 * The highlight of one match, 'blocked' when there is one this country cannot play, or null when there is none. Only asked for once the match is over; a match that
 * has none yet is asked again after a few minutes, since a video can appear an hour or more after the whistle.
 */
export function useMatchHighlight(fixtureId: number, finished: boolean) {
  return useQuery<Highlight | null, Error, Highlight | 'blocked' | null>({
    queryKey: ['highlight', fixtureId],
    queryFn: ({ signal }) => api<Highlight | null>(`/mobile/matches/${fixtureId}/highlight${countryParam('?')}`, { signal }),
    enabled: finished,
    staleTime: 5 * 60_000,
    // A video that exists but cannot play in this country is reported as 'blocked', so the screen can hold its place.
    select: (highlight) => (highlight ? (playableIn(highlight, deviceRegion()) ? highlight : 'blocked') : null),
  });
}
