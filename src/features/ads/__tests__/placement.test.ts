import { ARTICLE_ADS, type AdRule, insertAds, MATCH_LIST_ADS, NEWS_FEED_ADS, SUMMARY_FEED_ADS, thinned, withLongListAd } from '../placement';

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

  it('the matches list: first after 8, then 10, 9, 12, and the pattern repeats to the end', () => {
    expect(MATCH_LIST_ADS.first).toBe(8);
    expect(MATCH_LIST_ADS.gaps).toEqual([10, 9, 12]);
    const out = insertAds(items(100), isContent, MATCH_LIST_ADS);
    expect(gapsOf(out).slice(0, 8)).toEqual([8, 10, 9, 12, 10, 9, 12, 10]);
  });

  it('never stops: there is no ceiling however long the list is', () => {
    const out = insertAds(items(1000), isContent, MATCH_LIST_ADS);
    // 10 + 9 + 12 = 31 rows per three-ad cycle after the first: over forty ads in a thousand rows.
    expect(out.filter((r) => r.type === 'ad').length).toBeGreaterThan(40);
  });

  it('is never first and never last', () => {
    for (const n of [7, 8, 20, 27, 28, 29, 64]) {
      const out = insertAds(items(n), isContent, MATCH_LIST_ADS);
      expect(out[0]!.type).toBe('item');
      expect(out[out.length - 1]!.type).toBe('item');
    }
  });

  it('leaves a list shorter than the first gap without any ad', () => {
    expect(insertAds(items(6), isContent, MATCH_LIST_ADS).some((r) => r.type === 'ad')).toBe(false);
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

  it('puts a summary ad after eight cards, then every twelve, and none right at the end', () => {
    const out = insertAds(items(60), isContent, SUMMARY_FEED_ADS);
    expect(gapsOf(out).slice(0, 4)).toEqual([8, 12, 12, 12]);
    expect(insertAds(items(9), isContent, SUMMARY_FEED_ADS).some((r) => r.type === 'ad')).toBe(false);
    expect(out[out.length - 1]!.type).toBe('item');
  });

  it('adds an ad inside a list only when it has more than ten rows', () => {
    expect(withLongListAd(items(10), isContent).some((r) => r.type === 'ad')).toBe(false);
    expect(gapsOf(withLongListAd(items(11), isContent))).toEqual([8]);
    expect(gapsOf(withLongListAd(items(40), isContent)).slice(0, 3)).toEqual([8, 12, 12]);
  });

  it('puts news ads between blocks, after the third and then every three or four', () => {
    expect(NEWS_FEED_ADS.first).toBe(3);
    expect(NEWS_FEED_ADS.gaps).toEqual([3, 4]);
    const out = insertAds(items(20), isContent, NEWS_FEED_ADS);
    expect(gapsOf(out).slice(0, 5)).toEqual([3, 3, 4, 3, 4]);
  });
});

describe('article ads', () => {
  const body = (n: number) => Array.from({ length: n }, (_, i) => ({ type: i % 4 === 3 ? 'h' : 'p', id: i }));
  const layout = (rows: { type: string }[]) =>
    insertAds(rows, (r) => r.type === 'p', ARTICLE_ADS).map((r) => (r.type === 'ad' ? 'ad' : r.type));

  it('puts an ad after the third paragraph, then every fourth or third', () => {
    const out = layout(Array.from({ length: 12 }, () => ({ type: 'p' })));
    expect(out).toEqual(['p', 'p', 'p', 'ad', 'p', 'p', 'p', 'p', 'ad', 'p', 'p', 'p', 'ad', 'p', 'p']);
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
    expect(thinned(MATCH_LIST_ADS).gaps).toEqual([20, 18, 24]);
    expect(thinned(MATCH_LIST_ADS).first).toBe(MATCH_LIST_ADS.first);
  });
  it('are told by memory', () => {
    const { isLowEnd } = require('@/lib/low-end');
    expect(isLowEnd(1.5 * 1024 ** 3)).toBe(true);
    expect(isLowEnd(4 * 1024 ** 3)).toBe(false);
    expect(isLowEnd(null)).toBe(false);
  });
});
