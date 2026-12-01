import { type AdRow, insertAds, NEWS_FEED_ADS } from '@/features/ads/placement';

import { type Topic, topicsOf } from './topics';
import type { ArticleSummary } from './types';

/**
 * The news feed as blocks: a lead story, two rows of two stories side by side, and
 * a compact list of three headlines (just titles and times) that is either
 * "Trending" or about one subject ("Premier League", "La Liga"...); then it starts
 * again. Ads go between blocks, never inside one.
 *
 * ONE RULE ABOVE ALL: a story appears once. Every block takes its stories from the
 * same pool of ones not yet shown, and a story a subject block claims is removed
 * from that pool, so no later block (and no later page) can show it again.
 */
export type NewsSection =
  | { type: 'hero'; key: string; article: ArticleSummary }
  | { type: 'pair'; key: string; articles: ArticleSummary[] }
  | {
      type: 'headlines';
      key: string;
      articles: ArticleSummary[];
      /** The subject's name, or null for "Trending". */
      topic: Topic | null;
    }
  | AdRow;

/** A cycle: 1 + 2 + 2 + 3 = 8 articles. */
export const CYCLE = [
  { type: 'hero', take: 1 },
  { type: 'pair', take: 2 },
  { type: 'pair', take: 2 },
  { type: 'headlines', take: 3 },
] as const;

/** A subject block looks this far ahead among the stories not yet shown for ones on the same subject. */
export const LOOKAHEAD = 10;

/**
 * `complete`: no more pages are coming. While more are, a block the loaded
 * articles can't settle is held back, not shown: it would be drawn, then change
 * (shorter, or on another subject) when the next page arrived, which on a scrolling
 * list is a visible jump. Once the end is reached, what is left is shown as it is.
 */
export function buildNewsSections(
  articles: readonly ArticleSummary[],
  { complete, withAds = true }: { complete: boolean; withAds?: boolean },
): NewsSection[] {
  const seen = new Set<string>();
  const pool = articles.filter((a) => (seen.has(a.id) ? false : (seen.add(a.id), true)));
  const used = new Set<string>();

  /** The next `n` stories not yet shown, in order. */
  const unused = (n: number) => {
    const out: ArticleSummary[] = [];
    for (const a of pool) {
      if (!used.has(a.id)) out.push(a);
      if (out.length === n) break;
    }
    return out;
  };
  const claim = (list: readonly ArticleSummary[]) => list.forEach((a) => used.add(a.id));

  const sections: NewsSection[] = [];
  let lastTopic: string | null = null;
  let headlineBlocks = 0;

  for (let step = 0; unused(1).length > 0; step++) {
    const { type, take } = CYCLE[step % CYCLE.length]!;
    const key = `s${step}`;

    if (type === 'headlines') {
      // Enough stories ahead to decide the block for good, or the end of the list.
      const window = unused(LOOKAHEAD);
      if (!complete && window.length < LOOKAHEAD) break;

      const picked = pickHeadlines(window, take, lastTopic, headlineBlocks);
      if (picked.articles.length === 0) break;
      claim(picked.articles);
      lastTopic = picked.topic?.id ?? null;
      headlineBlocks += 1;
      sections.push({ type, key, articles: picked.articles, topic: picked.topic });
      continue;
    }

    const chunk = unused(take);
    if (chunk.length < take && !complete) break;
    claim(chunk);
    if (type === 'hero') sections.push({ type, key, article: chunk[0]! });
    else sections.push({ type, key, articles: chunk });
  }

  return withAds ? (insertAds(sections, (s) => s.type !== 'ad', NEWS_FEED_ADS) as NewsSection[]) : sections;
}

/**
 * Three stories for a headlines block, from the next few not yet shown.
 *
 * If three of them are about the same subject, the block is about that subject and
 * those stories are taken (the subject with the most, then the one that comes first
 * in the rotation: the starting point moves with each block, so the same subject
 * doesn't lead every time). Failing that it is "Trending": simply the next three.
 * A subject is not used twice running when another qualifies, so the blocks vary.
 */
function pickHeadlines(
  window: readonly ArticleSummary[],
  take: number,
  lastTopic: string | null,
  blockNumber: number,
): { articles: ArticleSummary[]; topic: Topic | null } {
  const byTopic = new Map<string, { topic: Topic; stories: ArticleSummary[] }>();
  for (const story of window) {
    for (const topic of topicsOf(story)) {
      const entry = byTopic.get(topic.id) ?? { topic, stories: [] };
      entry.stories.push(story);
      byTopic.set(topic.id, entry);
    }
  }

  const candidates = [...byTopic.values()].filter((e) => e.stories.length >= take);
  if (candidates.length > 0) {
    const order = [...byTopic.keys()];
    const rank = (id: string) => (order.indexOf(id) + blockNumber) % Math.max(order.length, 1);
    const fresh = candidates.filter((e) => e.topic.id !== lastTopic);
    const pool = fresh.length > 0 ? fresh : candidates;
    pool.sort((a, b) => b.stories.length - a.stories.length || rank(a.topic.id) - rank(b.topic.id));
    const best = pool[0]!;
    return { articles: best.stories.slice(0, take), topic: best.topic };
  }

  return { articles: window.slice(0, take), topic: null };
}
