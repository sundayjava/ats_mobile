import { buildNewsSections, type NewsSection } from '../rows';
import { readTime, timeAgo } from '../time';
import type { ArticleSummary } from '../types';

const article = (id: string, title = `Title ${id}`, tags: string[] = []): ArticleSummary => ({
  id,
  title,
  slug: `slug-${id}`,
  excerpt: '',
  publishedAt: null,
  readingTime: 2,
  isBreaking: false,
  category: { name: 'Analysis', slug: 'analysis' },
  contentType: 'football',
  tags,
  cover: null,
});

describe('how long ago', () => {
  const now = Date.parse('2026-11-30T12:00:00Z');
  const ago = (ms: number) => new Date(now - ms).toISOString();
  const MIN = 60_000;
  const HOUR = 60 * MIN;

  it('says it in the unit that fits', () => {
    expect(timeAgo(ago(20_000), now)).toBe('just now');
    expect(timeAgo(ago(5 * MIN), now)).toBe('5 min ago');
    expect(timeAgo(ago(59 * MIN), now)).toBe('59 min ago');
    expect(timeAgo(ago(3 * HOUR), now)).toBe('3 h ago');
    expect(timeAgo(ago(30 * HOUR), now)).toBe('yesterday');
    expect(timeAgo(ago(4 * 24 * HOUR), now)).toBe('4 days ago');
  });

  it('falls back to a date after a week', () => {
    expect(timeAgo(ago(10 * 24 * HOUR), now)).toMatch(/\d/);
    expect(timeAgo(ago(10 * 24 * HOUR), now)).not.toContain('ago');
  });

  it('is never negative or odd: a time ahead of this clock is "just now"; nothing or nonsense is empty', () => {
    expect(timeAgo(new Date(now + 5 * MIN).toISOString(), now)).toBe('just now');
    expect(timeAgo(null, now)).toBe('');
    expect(timeAgo('not a date', now)).toBe('');
  });

  it('reads the reading time', () => {
    expect(readTime(3)).toBe('3 min read');
    expect(readTime(0)).toBe('');
  });
});

describe('the news feed as blocks', () => {
  const many = (n: number) => Array.from({ length: n }, (_, i) => article(String(i + 1)));
  const shape = (sections: NewsSection[]) =>
    sections.map((s) => (s.type === 'ad' ? 'ad' : s.type === 'hero' ? 'hero' : `${s.type}:${s.articles.length}`));
  const idsOf = (sections: NewsSection[]) =>
    sections.flatMap((s) => (s.type === 'ad' ? [] : s.type === 'hero' ? [s.article.id] : s.articles.map((a) => a.id)));
  const topicsIn = (sections: NewsSection[]) =>
    sections.flatMap((s) => (s.type === 'headlines' ? [s.topic?.label ?? 'Trending'] : []));

  it('deals articles out as a lead, two rows of two, and three headlines, then again', () => {
    expect(shape(buildNewsSections(many(16), { complete: true, withAds: false }))).toEqual([
      'hero', 'pair:2', 'pair:2', 'headlines:3', 'hero', 'pair:2', 'pair:2', 'headlines:3',
    ]);
  });

  it('calls a block of headlines "Trending" when no subject has enough stories', () => {
    expect(topicsIn(buildNewsSections(many(8), { complete: true, withAds: false }))).toEqual(['Trending']);
  });

  it('makes a block about a subject when three of the next stories are about it, and takes exactly those', () => {
    // 10 stories after the lead and the two pairs: positions 6, 8, 9 (0-based) are Premier League.
    const list = many(15).map((a, i) =>
      [6, 8, 9].includes(i) ? { ...a, title: `Arsenal hold off Chelsea in the Premier League (${a.id})` } : a,
    );
    const [, , , block] = buildNewsSections(list, { complete: true, withAds: false });
    expect(block).toMatchObject({ type: 'headlines', topic: { label: 'Premier League' } });
    expect((block as { articles: ArticleSummary[] }).articles.map((a) => a.id)).toEqual(['7', '9', '10']);
  });

  it('NEVER shows a story twice: the ones a subject block took are not in the main flow again', () => {
    const list = many(30).map((a, i) => (i % 3 === 1 ? { ...a, title: `La Liga news ${a.id}` } : a));
    const ids = idsOf(buildNewsSections(list, { complete: true, withAds: false }));
    expect(new Set(ids).size).toBe(ids.length);
    expect(ids.sort()).toEqual(list.map((a) => a.id).sort());
  });

  it('never shows a story twice for any mix of subjects, and never loses one', () => {
    const words = ['Premier League', 'La Liga', 'Serie A', 'Bundesliga', 'transfer', 'nothing', 'nothing', 'Champions League'];
    for (let seed = 1; seed <= 40; seed++) {
      let x = seed;
      const rand = () => (x = (x * 1103515245 + 12345) % 2147483648) / 2147483648;
      const n = 1 + Math.floor(rand() * 80);
      const list = Array.from({ length: n }, (_, i) =>
        article(String(i + 1), `Story ${i + 1} about ${words[Math.floor(rand() * words.length)]}`, rand() < 0.3 ? ['Premier League'] : []),
      );
      const ids = idsOf(buildNewsSections(list, { complete: true }));
      expect(new Set(ids).size).toBe(ids.length);
      expect(ids.length).toBe(n);
    }
  });

  it('does not change what it has already shown when more stories arrive (so the list never jumps)', () => {
    const words = ['Premier League', 'La Liga', 'nothing', 'Serie A', 'nothing'];
    const all = Array.from({ length: 60 }, (_, i) => article(String(i + 1), `Story ${i + 1} ${words[i % words.length]}`));
    let previous: NewsSection[] = [];
    for (const loaded of [12, 24, 36, 48]) {
      const now = buildNewsSections(all.slice(0, loaded), { complete: false, withAds: false });
      expect(now.slice(0, previous.length)).toEqual(previous);
      previous = now;
    }
  });

  it('holds back a block it cannot settle while more pages are coming', () => {
    // Only 7 stories after the lead and the pairs: not enough to look ahead, so the block waits.
    expect(shape(buildNewsSections(many(10), { complete: false, withAds: false }))).toEqual(['hero', 'pair:2', 'pair:2']);
    expect(shape(buildNewsSections(many(3), { complete: false, withAds: false }))).toEqual(['hero', 'pair:2']);
    expect(shape(buildNewsSections(many(2), { complete: false, withAds: false }))).toEqual(['hero']);
  });

  it('shows what is left at the end of the list, even a short block', () => {
    expect(shape(buildNewsSections(many(2), { complete: true, withAds: false }))).toEqual(['hero', 'pair:1']);
    expect(shape(buildNewsSections(many(7), { complete: true, withAds: false }))).toEqual(['hero', 'pair:2', 'pair:2', 'headlines:2']);
    expect(shape(buildNewsSections(many(1), { complete: true, withAds: false }))).toEqual(['hero']);
  });

  it('does not use the same subject twice running when another qualifies', () => {
    const titled = (i: number) => (i % 2 === 0 ? 'Premier League story' : 'La Liga story');
    const list = Array.from({ length: 40 }, (_, i) => article(String(i + 1), `${titled(i)} ${i + 1}`));
    const topics = topicsIn(buildNewsSections(list, { complete: true, withAds: false }));
    expect(topics.length).toBeGreaterThan(1);
    topics.forEach((t, i) => i > 0 && expect(t).not.toBe(topics[i - 1]));
  });

  it('shows an article once even when two pages both carry it', () => {
    const dup = [article('1'), article('2'), article('1'), article('3')];
    expect(idsOf(buildNewsSections(dup, { complete: true, withAds: false }))).toEqual(['1', '2', '3']);
  });

  it('puts ads between blocks, after the third and then every three or four, never first, last or inside one', () => {
    const sections = buildNewsSections(many(80), { complete: true });
    const types = sections.map((s) => s.type);
    expect(types.slice(0, 7)).toEqual(['hero', 'pair', 'pair', 'ad', 'headlines', 'hero', 'pair']);
    expect(types[0]).not.toBe('ad');
    expect(types[types.length - 1]).not.toBe('ad');
    types.forEach((t, i) => t === 'ad' && expect(types[i - 1]).not.toBe('ad'));
  });

  it('has no ad in a very short feed, and every key is unique', () => {
    expect(buildNewsSections(many(3), { complete: true }).some((s) => s.type === 'ad')).toBe(false);
    const sections = buildNewsSections(many(80), { complete: true });
    expect(new Set(sections.map((s) => s.key)).size).toBe(sections.length);
  });

  it('is empty for nothing', () => {
    expect(buildNewsSections([], { complete: true })).toEqual([]);
    expect(buildNewsSections([], { complete: false })).toEqual([]);
  });
});
