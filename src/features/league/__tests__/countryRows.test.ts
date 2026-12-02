import { countryItems } from '../countryRows';

const many = (n: number) => Array.from({ length: n }, (_, i) => ({ name: `C${i}`, code: null, flag: null }));

describe('country rows', () => {
  it('puts a heading before each section', () => {
    const items = countryItems([{ title: 'Popular', countries: many(2) }, { title: 'All', countries: many(3) }]);
    expect(items.map((i) => i.type)).toEqual(['head', 'country', 'country', 'head', 'country', 'country', 'country']);
  });
  it('spaces ads: after fifteen, then every forty, never last', () => {
    const types = countryItems([{ title: null, countries: many(60) }]).map((i) => i.type);
    expect(types.indexOf('ad')).toBe(15);
    expect(types.filter((t) => t === 'ad')).toHaveLength(2);
    expect(types[types.length - 1]).toBe('country');
  });
  it('gives every row its own key, even a country listed in two sections', () => {
    const shared = many(3);
    const items = countryItems([{ title: 'Popular', countries: shared }, { title: 'All', countries: shared }]);
    const keys = items.map((i) => i.key);
    expect(new Set(keys).size).toBe(keys.length);
  });
});
