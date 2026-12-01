import { buildNewsSections, type NewsSection } from '../rows';
import { readTime, timeAgo } from '../time';
import type { ArticleSummary } from '../types';

const article = (id: string): ArticleSummary => ({
  id,
  title: `Title ${id}`,
  slug: `slug-${id}`,
  excerpt: '',
  publishedAt: null,
  readingTime: 2,
  isBreaking: false,
  category: { name: 'Analysis', slug: 'analysis' },
  contentType: 'football',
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

  it('deals articles out as a lead story, one row of two (left and right), and three headlines, then again', () => {
    expect(shape(buildNewsSections(many(12), { complete: true, withAds: false }))).toEqual([
      'hero', 'pair:2', 'headlines:3', 'hero', 'pair:2', 'headlines:3',
    ]);
  });

  it('uses every article once, in order, whichever block holds it', () => {
    const sections = buildNewsSections(many(23), { complete: true, withAds: false });
    expect(idsOf(sections)).toEqual(many(23).map((a) => a.id));
  });

  it('holds back a block the loaded articles cannot fill while more pages are coming, so it never changes shape', () => {
    // 8 loaded: hero, pair, headlines (6) fit; then a hero (1) fits; the pair (needs 2) has only 1.
    const partial = shape(buildNewsSections(many(8), { complete: false, withAds: false }));
    expect(partial).toEqual(['hero', 'pair:2', 'headlines:3', 'hero']);
    // And what it showed is unchanged once more arrive.
    const more = shape(buildNewsSections(many(14), { complete: false, withAds: false }));
    expect(more.slice(0, partial.length)).toEqual(partial);
    // A block that cannot be filled is not shown early.
    expect(shape(buildNewsSections(many(2), { complete: false, withAds: false }))).toEqual(['hero']);
    expect(shape(buildNewsSections(many(5), { complete: false, withAds: false }))).toEqual(['hero', 'pair:2']);
  });

  it('shows what is left at the end of the list, even a short block', () => {
    expect(shape(buildNewsSections(many(2), { complete: true, withAds: false }))).toEqual(['hero', 'pair:1']);
    expect(shape(buildNewsSections(many(5), { complete: true, withAds: false }))).toEqual(['hero', 'pair:2', 'headlines:2']);
    expect(shape(buildNewsSections(many(1), { complete: true, withAds: false }))).toEqual(['hero']);
  });

  it('shows an article once even when two pages both carry it', () => {
    const dup = [article('1'), article('2'), article('1'), article('3')];
    expect(idsOf(buildNewsSections(dup, { complete: true, withAds: false }))).toEqual(['1', '2', '3']);
  });

  it('puts ads between blocks, after the second and then every two or three, never first, last or inside one', () => {
    const sections = buildNewsSections(many(60), { complete: true });
    const types = sections.map((s) => s.type);
    expect(types.slice(0, 7)).toEqual(['hero', 'pair', 'ad', 'headlines', 'hero', 'ad', 'pair']);
    expect(types[0]).not.toBe('ad');
    expect(types[types.length - 1]).not.toBe('ad');
    // No two ads together.
    types.forEach((t, i) => t === 'ad' && expect(types[i - 1]).not.toBe('ad'));
  });

  it('has no ad in a very short feed, and every key is unique', () => {
    expect(buildNewsSections(many(3), { complete: true }).some((s) => s.type === 'ad')).toBe(false);
    const sections = buildNewsSections(many(60), { complete: true });
    expect(new Set(sections.map((s) => s.key)).size).toBe(sections.length);
  });

  it('is empty for nothing', () => {
    expect(buildNewsSections([], { complete: true })).toEqual([]);
    expect(buildNewsSections([], { complete: false })).toEqual([]);
  });
});
