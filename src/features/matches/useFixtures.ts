import { queryOptions, useQuery } from '@tanstack/react-query';
import { getCalendars } from 'expo-localization';

import { api } from '@/lib/api';

import { addDays, dayKey, parseDay } from './days';
import { type Fixture, isLive } from './types';

/** The phone's own time zone, so "today" and kick-off times are the person's. */
export const deviceTimeZone = () => getCalendars()[0]?.timeZone ?? 'UTC';

const LIVE_REFRESH_MS = 20_000;
const TODAY_REFRESH_MS = 60_000;

/**
 * One day's matches, as a query definition. Shared by the screen and by the
 * prefetching that fills the cache before the screen is opened, so both ask
 * the identical question and the second never costs a request.
 */
export const fixturesQuery = (day: string) => {
  const timezone = deviceTimeZone();
  return queryOptions({
    queryKey: ['fixtures', day, timezone] as const,
    queryFn: ({ signal }) =>
      api<Fixture[]>(`/mobile/fixtures?date=${day}&timezone=${encodeURIComponent(timezone)}`, { signal }),
  });
};

/**
 * A day's matches. While anything is live it re-reads every 20 seconds (a
 * score nobody sees change is a broken score), and today's list every minute
 * so a match that has just kicked off appears. A past or future day is read
 * once. Whatever was last fetched, even from the previous visit (it is kept
 * on the phone), is shown at once while a fresh copy loads quietly.
 */
export function useFixtures(day: string, enabled = true) {
  const isToday = day === dayKey(new Date());

  return useQuery({
    ...fixturesQuery(day),
    enabled,
    refetchInterval: (query) =>
      query.state.data?.some(isLive) ? LIVE_REFRESH_MS : isToday ? TODAY_REFRESH_MS : false,
    // Keep the screen filled while the same day refreshes; another day shows its loading state, never the last day's matches.
    placeholderData: (previous, previousQuery) => (previousQuery?.queryKey[1] === day ? previous : undefined),
  });
}

/** The days next to `day`, in the order a person is likely to go to them: tomorrow, then yesterday. */
export const neighbouringDays = (day: string) => [dayKey(addDays(parseDay(day), 1)), dayKey(addDays(parseDay(day), -1))];
