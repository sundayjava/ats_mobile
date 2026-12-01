import { buildNewsRows } from '../rows';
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

describe('the news list', () => {
  const many = (n: number) => Array.from({ length: n }, (_, i) => article(String(i + 1)));

  it('puts the first ad after three articles, then 4, 3, 5 and on, and never first or last', () => {
    const rows = buildNewsRows(many(30));
    const gaps: number[] = [];
    let run = 0;
    for (const r of rows) {
      if (r.type === 'ad') {
        gaps.push(run);
        run = 0;
      } else run += 1;
    }
    expect(gaps.slice(0, 5)).toEqual([3, 4, 3, 5, 4]);
    expect(rows[0]!.type).toBe('article');
    expect(rows[rows.length - 1]!.type).toBe('article');
  });

  it('shows an article once even when two pages both carry it', () => {
    const rows = buildNewsRows([article('1'), article('2'), article('1'), article('3')], false);
    expect(rows.map((r) => (r.type === 'article' ? r.article.id : 'ad'))).toEqual(['1', '2', '3']);
  });

  it('has no ad in a short list, and every key is unique', () => {
    expect(buildNewsRows(many(3)).some((r) => r.type === 'ad')).toBe(false);
    const rows = buildNewsRows(many(40));
    expect(new Set(rows.map((r) => r.key)).size).toBe(rows.length);
  });
});
