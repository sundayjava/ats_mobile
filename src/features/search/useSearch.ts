import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQuery } from '@tanstack/react-query';

import { deviceRegion } from '@/features/highlights/region';
import type { Highlight } from '@/features/highlights/types';
import type { Country } from '@/features/league/useCountries';
import type { ArticleSummary } from '@/features/news/types';
import { api } from '@/lib/api';

export interface SearchResults {
  query: string;
  teams: { id: number; name: string; league: { id: number; name: string; country: string } }[];
  leagues: { id: number; name: string; type: 'league' | 'cup'; country: string }[];
  countries: Country[];
  news: ArticleSummary[];
  /** Missing from a server that has not been updated yet. */
  highlights?: Highlight[];
}

export const MIN_QUERY = 2;

/** Search results for what is typed (already debounced by the caller); nothing is asked for under two letters. */
export const useSearch = (query: string) =>
  useQuery<SearchResults>({
    queryKey: ['search', query.toLowerCase()],
    queryFn: ({ signal }) => api<SearchResults>(`/mobile/search?q=${encodeURIComponent(query)}${deviceRegion() ? `&country=${deviceRegion()}` : ''}`, { signal }),
    enabled: query.trim().length >= MIN_QUERY,
    staleTime: 5 * 60_000,
    // What was shown stays on screen while the next words load, so typing does not flash.
    placeholderData: (previous) => previous,
  });

const KEY = 'ats.recent-searches';
const KEEP = 5;

/** What was searched last, newest first. */
export async function readRecent(): Promise<string[]> {
  try {
    const parsed: unknown = JSON.parse((await AsyncStorage.getItem(KEY)) ?? '[]');
    return Array.isArray(parsed) ? parsed.filter((x): x is string => typeof x === 'string').slice(0, KEEP) : [];
  } catch {
    return [];
  }
}

/** `query` as the latest search, once; the oldest fall off. */
export const withRecent = (recent: readonly string[], query: string): string[] => {
  const text = query.trim();
  if (text.length < MIN_QUERY) return [...recent];
  return [text, ...recent.filter((x) => x.toLowerCase() !== text.toLowerCase())].slice(0, KEEP);
};

export async function saveRecent(next: string[]): Promise<void> {
  await AsyncStorage.setItem(KEY, JSON.stringify(next)).catch(() => undefined);
}
