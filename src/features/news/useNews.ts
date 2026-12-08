import { useInfiniteQuery, useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api';
import { askForFresh, freshParam } from '@/lib/fresh';

import { type Fixture, isLive } from '@/features/matches/types';

import type { ArticleDetail, ArticleSummary, NewsPage } from './types';

const PAGE_SIZE = 12;

const NEWS_FRESH = 'news';

/** A pull-to-refresh: the next read of the first page skips the shared copy (see lib/fresh.ts). */
export const askForFreshNews = () => askForFresh(NEWS_FRESH);

/**
 * The latest articles, a page at a time as the reader scrolls. The first page
 * is kept on the phone (see lib/query.ts) so the tab has something to show the
 * moment it opens, and is refreshed whenever it is opened more than half a minute after it was last fetched,
 * so a story an editor has just published appears within about a minute.
 */
export function useNews() {
  return useInfiniteQuery({
    queryKey: ['news'],
    queryFn: ({ pageParam, signal }) => {
      const fresh = pageParam === 1 ? freshParam(NEWS_FRESH) : '';
      return api<NewsPage>(`/mobile/news?page=${pageParam}&limit=${PAGE_SIZE}${fresh}`, { signal });
    },
    initialPageParam: 1,
    getNextPageParam: (last) => (last.hasNext ? last.page + 1 : undefined),
    staleTime: 30_000,
  });
}

/** One article. Articles change only when an editor edits them, so it is kept for ten minutes. */
export function useArticle(category: string, slug: string) {
  return useQuery({
    queryKey: ['article', category, slug],
    queryFn: ({ signal }) =>
      api<ArticleDetail>(`/mobile/news/${encodeURIComponent(category)}/${encodeURIComponent(slug)}`, { signal }),
    staleTime: 10 * 60_000,
  });
}

/** What sits under an article: stories to read next, and today's matches of the clubs it is tagged with. */
export function useRelated(category: string, slug: string) {
  return useQuery({
    queryKey: ['article', category, slug, 'related'],
    queryFn: ({ signal }) =>
      api<{ stories: ArticleSummary[]; fixtures: Fixture[] }>(`/mobile/news/${encodeURIComponent(category)}/${encodeURIComponent(slug)}/related`, { signal }),
    staleTime: 60_000,
    // A match in play keeps its score fresh while the article is open.
    refetchInterval: (query) => (query.state.data?.fixtures.some(isLive) ? 30_000 : false),
  });
}
