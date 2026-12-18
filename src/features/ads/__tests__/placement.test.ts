import { ARTICLE_ADS, type AdRule, HIGHLIGHT_LIST_ADS, insertAds, MATCH_LIST_ADS, NEWS_FEED_ADS, SUMMARY_FEED_ADS, thinned, withLongListAd } from '../placement';

type Row = { type: 'header' | 'item'; id: number };
const items = (n: number): Row[] => Array.from({ length: n }, (_, i) => ({ type: 'item', id: i }));
const isContent = (r: Row) => r.type === 'item';
const shape = (rows: (Row | { type: 'ad'; key: string })[]) =>
  rows.map((r) => (r.type === 'ad' ? 'A' : r.type === 'header' ? 'H' : 'x')).join('');

/** How many content rows sit between consecutive ads (and before the first). */
const gapsOf = (rows: (Row | { type: 'ad'; key: string })[]) => {
  const gaps: number[] = [];
  let run = 0;
  for (const r of rows) {
    if (r.type === 'ad') {
      gaps.push(run);
      run = 0;
    } else if (r.type === 'item') run += 1;
  }
  return gaps;
};

describe('where ads go in a list', () => {
  const rule: AdRule = { first: 3, gaps: [4], minAfter: 1 };

  it('puts the first ad after `first` items and then one every gap', () => {
    expect(shape(insertAds(items(12), isContent, rule))).toBe('xxxAxxxxAxxxxAx');
  });

  it('the matches list: first after 5, then 14, 13, 16, and the pattern repeats to the end', () => {
    expect(MATCH_LIST_ADS.first).toBe(5);
    expect(MATCH_LIST_ADS.gaps).toEqual([14, 13, 16]);
    const out = insertAds(items(100), isContent, MATCH_LIST_ADS);
    expect(gapsOf(out).slice(0, 7)).toEqual([5, 14, 13, 16, 14, 13, 16]);
  });

  it('never stops: there is no ceiling however long the list is', () => {
    const out = insertAds(items(1000), isContent, MATCH_LIST_ADS);
    // 14 + 13 + 16 = 43 rows per three-ad cycle after the first: over sixty ads in a thousand rows.
    expect(out.filter((r) => r.type === 'ad').length).toBeGreaterThan(60);
  });

  it('is never first and never last', () => {
    for (const n of [7, 8, 20, 27, 28, 29, 64]) {
      const out = insertAds(items(n), isContent, MATCH_LIST_ADS);
      expect(out[0]!.type).toBe('item');
      expect(out[out.length - 1]!.type).toBe('item');
    }
  });

  it('leaves a list shorter than the first gap without any ad', () => {
    expect(insertAds(items(5), isContent, MATCH_LIST_ADS).some((r) => r.type === 'ad')).toBe(false);
    expect(insertAds([], isContent, MATCH_LIST_ADS)).toEqual([]);
  });

  it('does not strand an ad at the very end', () => {
    expect(shape(insertAds(items(3), isContent, rule))).toBe('xxx');
    expect(shape(insertAds(items(4), isContent, rule))).toBe('xxxAx');
  });

  it('counts only content, so headings neither bring an ad nearer nor take one', () => {
    const rows: Row[] = [{ type: 'header', id: -1 }, ...items(3), { type: 'header', id: -2 }, ...items(3)];
    expect(shape(insertAds(rows, isContent, rule))).toBe('HxxxAHxxx');
  });

  it('gives every ad its own key', () => {
    const keys = insertAds(items(200), isContent, MATCH_LIST_ADS)
      .filter((r) => r.type === 'ad')
      .map((r) => (r as { key: string }).key);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('puts a summary ad after five cards, then every sixteen, and none right at the end', () => {
    const out = insertAds(items(60), isContent, SUMMARY_FEED_ADS);
    expect(gapsOf(out).slice(0, 4)).toEqual([5, 16, 16, 16]);
    expect(insertAds(items(6), isContent, SUMMARY_FEED_ADS).some((r) => r.type === 'ad')).toBe(false);
    expect(out[out.length - 1]!.type).toBe('item');
  });

  it('adds an ad inside a list only when it has more than ten rows', () => {
    expect(withLongListAd(items(10), isContent).some((r) => r.type === 'ad')).toBe(false);
    expect(gapsOf(withLongListAd(items(11), isContent))).toEqual([5]);
    expect(gapsOf(withLongListAd(items(40), isContent)).slice(0, 3)).toEqual([5, 16, 16]);
  });

  it('puts news ads between blocks, after the second and then every third block', () => {
    expect(NEWS_FEED_ADS.first).toBe(2);
    expect(NEWS_FEED_ADS.gaps).toEqual([3]);
    const out = insertAds(items(20), isContent, NEWS_FEED_ADS);
    expect(gapsOf(out).slice(0, 5)).toEqual([2, 3, 3, 3, 3]);
  });
});

describe('article ads', () => {
  const body = (n: number) => Array.from({ length: n }, (_, i) => ({ type: i % 4 === 3 ? 'h' : 'p', id: i }));
  const layout = (rows: { type: string }[]) =>
    insertAds(rows, (r) => r.type === 'p', ARTICLE_ADS).map((r) => (r.type === 'ad' ? 'ad' : r.type));

  it('puts an ad after the third paragraph, then every fifth or fourth', () => {
    const out = layout(Array.from({ length: 12 }, () => ({ type: 'p' })));
    expect(out).toEqual(['p', 'p', 'p', 'ad', 'p', 'p', 'p', 'p', 'p', 'ad', 'p', 'p', 'p', 'p']);
  });
  it('gives a short article one ad and never ends on one', () => {
    expect(layout(Array.from({ length: 4 }, () => ({ type: 'p' })))).toEqual(['p', 'p', 'p', 'ad', 'p']);
    expect(layout(Array.from({ length: 3 }, () => ({ type: 'p' })))).toEqual(['p', 'p', 'p']);
  });
  it('counts only paragraphs, not headings', () => {
    // p p p h p p: five paragraphs, so one ad, after the third.
    expect(layout(body(6)).filter((x) => x === 'ad')).toHaveLength(1);
  });
});

describe('low-memory phones', () => {
  it('put the ads twice as far apart', () => {
    expect(thinned(MATCH_LIST_ADS).gaps).toEqual([28, 26, 32]);
    expect(thinned(MATCH_LIST_ADS).first).toBe(MATCH_LIST_ADS.first);
  });
  it('are told by memory', () => {
    const { isLowEnd } = require('@/lib/low-end');
    expect(isLowEnd(1.5 * 1024 ** 3)).toBe(true);
    expect(isLowEnd(4 * 1024 ** 3)).toBe(false);
    expect(isLowEnd(null)).toBe(false);
  });
});

describe('highlight list ads', () => {
  it('puts the first ad after three cards, never first or last, and spaces the rest', () => {
    const rows = insertAds(Array.from({ length: 20 }, (_, i) => i), () => true, HIGHLIGHT_LIST_ADS);
    const at = rows.map((r, i) => (typeof r === 'object' ? i : -1)).filter((i) => i >= 0);
    expect(at[0]).toBe(3);
    expect(at[1]! - at[0]!).toBe(7);
    expect(typeof rows[0]).toBe('number');
    expect(typeof rows[rows.length - 1]).toBe('number');
  });
});
