import { type AdRule, insertAds, MATCH_LIST_ADS, NEWS_LIST_ADS } from '../placement';

type Row = { type: 'header' | 'item' | 'ad'; id: number };
const items = (n: number): Row[] => Array.from({ length: n }, (_, i) => ({ type: 'item', id: i }));
const isContent = (r: Row) => r.type === 'item';
const shape = (rows: (Row | { type: 'ad'; key: string })[]) => rows.map((r) => (r.type === 'ad' ? 'A' : r.type === 'header' ? 'H' : 'x')).join('');

describe('where ads go in a list', () => {
  const rule: AdRule = { first: 3, every: 4, max: 10, minAfter: 1 };

  it('puts the first ad after `first` items and then one every `every`', () => {
    expect(shape(insertAds(items(12), isContent, rule))).toBe('xxxAxxxxAxxxxAx');
  });

  it('is never first and never last', () => {
    const out = insertAds(items(20), isContent, MATCH_LIST_ADS);
    expect(out[0]!.type).toBe('item');
    expect(out[out.length - 1]!.type).toBe('item');
  });

  it('leaves a short list without any ad', () => {
    expect(insertAds(items(5), isContent, MATCH_LIST_ADS).some((r) => r.type === 'ad')).toBe(false);
    expect(insertAds([], isContent, MATCH_LIST_ADS)).toEqual([]);
  });

  it('does not strand an ad at the very end', () => {
    // Items 1-3, ad after 3 would leave nothing after it: not placed.
    expect(shape(insertAds(items(3), isContent, rule))).toBe('xxx');
    expect(shape(insertAds(items(4), isContent, rule))).toBe('xxxAx');
  });

  it('caps the ads on one screen', () => {
    const out = insertAds(items(500), isContent, MATCH_LIST_ADS);
    expect(out.filter((r) => r.type === 'ad')).toHaveLength(MATCH_LIST_ADS.max);
  });

  it('counts only content, so headings neither bring an ad nearer nor take one', () => {
    const rows: Row[] = [
      { type: 'header', id: -1 },
      ...items(3),
      { type: 'header', id: -2 },
      ...items(3),
    ];
    expect(shape(insertAds(rows, isContent, rule))).toBe('HxxxAHxxx');
  });

  it('gives every ad its own key', () => {
    const keys = insertAds(items(40), isContent, MATCH_LIST_ADS)
      .filter((r) => r.type === 'ad')
      .map((r) => (r as { key: string }).key);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('puts ads closer together in news, where each item is a tall card', () => {
    expect(NEWS_LIST_ADS.every).toBeLessThan(MATCH_LIST_ADS.every);
    expect(NEWS_LIST_ADS.first).toBeLessThan(MATCH_LIST_ADS.first);
  });
});
