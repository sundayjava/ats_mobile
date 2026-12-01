import { type AdRow, insertAds, NEWS_FEED_ADS } from '@/features/ads/placement';

import type { ArticleSummary } from './types';

/**
 * The news feed as blocks, in the rhythm the website uses: a lead story, two rows
 * of two stories side by side, and a compact "Trending" list of just titles and
 * times; then it starts again. Ads go between blocks, never inside one.
 */
export type NewsSection =
  | { type: 'hero'; key: string; article: ArticleSummary }
  | { type: 'pair'; key: string; articles: ArticleSummary[] }
  | { type: 'headlines'; key: string; articles: ArticleSummary[] }
  | AdRow;

/** What each block takes, in order, repeating. 1 + 2 + 2 + 5 = 10 articles a cycle. */
export const CYCLE = [
  { type: 'hero', take: 1 },
  { type: 'pair', take: 2 },
  { type: 'pair', take: 2 },
  { type: 'headlines', take: 5 },
] as const;

/**
 * `complete`: no more pages are coming. While more are, a block the loaded
 * articles can't fill is held back, not shown half-empty: it would be drawn short
 * and then change shape when the next page arrived, which on a scrolling list is a
 * visible jump. Once the end is reached, the last block is shown as it is.
 */
export function buildNewsSections(
  articles: readonly ArticleSummary[],
  { complete, withAds = true }: { complete: boolean; withAds?: boolean },
): NewsSection[] {
  const seen = new Set<string>();
  const unique = articles.filter((a) => (seen.has(a.id) ? false : (seen.add(a.id), true)));

  const sections: NewsSection[] = [];
  let at = 0;
  for (let step = 0; at < unique.length; step++) {
    const { type, take } = CYCLE[step % CYCLE.length]!;
    const chunk = unique.slice(at, at + take);

    // A pair with one story is fine at the very end; a longer list short of stories is not worth a block.
    if (chunk.length < take && !complete) break;

    at += chunk.length;
    const key = `s${step}`;
    if (type === 'hero') sections.push({ type, key, article: chunk[0]! });
    else sections.push({ type, key, articles: chunk });
  }

  return withAds ? (insertAds(sections, (s) => s.type !== 'ad', NEWS_FEED_ADS) as NewsSection[]) : sections;
}
