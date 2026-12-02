import { type AdRow, insertAds } from '@/features/ads/placement';

import type { Country } from './useCountries';

export type CountryItem = { type: 'head'; key: string; title: string } | { type: 'country'; key: string; country: Country };

// A couple of hundred countries: a first ad early, after five, then one every forty.
export const LONG_COUNTRY_ADS = { first: 5, gaps: [40], minAfter: 5 };

/** The screen's list, flat so it can be virtualized: headings, countries, and ads among the countries. */
export function countryItems(sections: { title: string | null; countries: readonly Country[] }[]): (CountryItem | AdRow)[] {
  const flat: CountryItem[] = sections.flatMap((s, i): CountryItem[] => [
    ...(s.title ? [{ type: 'head' as const, key: `h${i}`, title: s.title }] : []),
    // The section is part of the key: a popular country is listed again under all of them.
    ...s.countries.map((country): CountryItem => ({ type: 'country', key: `c${i}-${country.name}`, country })),
  ]);
  return insertAds(flat, (r) => r.type === 'country', LONG_COUNTRY_ADS);
}
