import { type AdRow, insertAds, NEWS_LIST_ADS } from '@/features/ads/placement';

import type { ArticleSummary } from './types';

export type NewsRow = { type: 'article'; key: string; article: ArticleSummary } | AdRow;

/** The articles as one list with ads between them: after 3, then gaps of 4, 3, 5 repeating. Each article once, whichever page brought it. */
export function buildNewsRows(articles: readonly ArticleSummary[], withAds = true): NewsRow[] {
  const seen = new Set<string>();
  const rows: NewsRow[] = [];
  for (const article of articles) {
    if (seen.has(article.id)) continue;
    seen.add(article.id);
    rows.push({ type: 'article', key: `a-${article.id}`, article });
  }
  return withAds ? (insertAds(rows, (r) => r.type === 'article', NEWS_LIST_ADS) as NewsRow[]) : rows;
}
