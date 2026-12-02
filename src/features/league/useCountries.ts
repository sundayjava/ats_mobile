import { useQuery } from '@tanstack/react-query';

import { api } from '@/lib/api';

export interface Country {
  name: string;
  code: string | null;
  flag: string | null;
}

export interface CountryCompetition {
  id: number;
  name: string;
  type: 'league' | 'cup';
  current: boolean;
}

const DAY = 24 * 60 * 60_000;

/** Every country, with its flag: a list that barely changes, so kept all day. */
export const useCountries = () =>
  useQuery<{ popular: Country[]; all: Country[] }>({ queryKey: ['countries'], queryFn: ({ signal }) => api(`/mobile/countries`, { signal }), staleTime: DAY });

export const useCountryCompetitions = (name: string) =>
  useQuery<CountryCompetition[]>({
    queryKey: ['countries', name, 'competitions'],
    queryFn: ({ signal }) => api<CountryCompetition[]>(`/mobile/countries/competitions?name=${encodeURIComponent(name)}`, { signal }),
    staleTime: DAY,
  });

/** Lower case without accents, so "cote" finds "Côte d'Ivoire". */
export const fold = (text: string) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, ' ').trim();

/** Countries whose name contains the words typed, those that start with them first. */
export function searchCountries(countries: readonly Country[], query: string): Country[] {
  const wanted = fold(query);
  if (!wanted) return [];
  return countries
    .map((c) => ({ c, name: fold(c.name) }))
    .filter((x) => x.name.includes(wanted))
    .sort((a, b) => Number(!a.name.startsWith(wanted)) - Number(!b.name.startsWith(wanted)) || a.name.localeCompare(b.name))
    .map((x) => x.c);
}
