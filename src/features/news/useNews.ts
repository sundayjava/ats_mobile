import { useInfiniteQuery, useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api';

import type { ArticleDetail, NewsPage } from './types';

const PAGE_SIZE = 12;

/**
 * The latest articles, a page at a time as the reader scrolls. The first page
 * is kept on the phone (see lib/query.ts) so the tab has something to show the
 * moment it opens, and is refreshed quietly every few minutes.
 */
export function useNews() {
  return useInfiniteQuery({
    queryKey: ['news'],
    queryFn: ({ pageParam, signal }) => api<NewsPage>(`/mobile/news?page=${pageParam}&limit=${PAGE_SIZE}`, { signal }),
    initialPageParam: 1,
    getNextPageParam: (last) => (last.hasNext ? last.page + 1 : undefined),
    staleTime: 3 * 60_000,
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
