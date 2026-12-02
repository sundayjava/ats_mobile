import { fold, searchCountries } from '../useCountries';

const c = (name: string) => ({ name, code: null, flag: null });

describe('country search', () => {
  it('ignores case and accents', () => {
    expect(fold("Côte d'Ivoire")).toBe('cote d ivoire');
    expect(searchCountries([c("Côte d'Ivoire")], 'COTE').map((x) => x.name)).toEqual(["Côte d'Ivoire"]);
  });
  it('puts names that start with the words first', () => {
    expect(searchCountries([c('Guinea-Bissau'), c('Equatorial Guinea'), c('Guinea')], 'guinea').map((x) => x.name)).toEqual(['Guinea', 'Guinea-Bissau', 'Equatorial Guinea']);
  });
  it('finds nothing for an empty query', () => {
    expect(searchCountries([c('Spain')], '  ')).toEqual([]);
  });
});
