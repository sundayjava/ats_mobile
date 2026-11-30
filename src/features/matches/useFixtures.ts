import { useQuery } from '@tanstack/react-query';
import { getCalendars } from 'expo-localization';

import { api } from '@/lib/api';

import { dayKey } from './days';
import { type Fixture, isLive } from './types';

/** The phone's own time zone, so "today" and kick-off times are the person's. */
export const deviceTimeZone = () => getCalendars()[0]?.timeZone ?? 'UTC';

const LIVE_REFRESH_MS = 20_000;
const TODAY_REFRESH_MS = 60_000;

/**
 * A day's matches. While anything is live it re-reads every 20 seconds (a
 * score nobody sees change is a broken score), and today's list every minute
 * so a match that has just kicked off appears. A past or future day is read
 * once. Whatever was last fetched is shown at once while a fresh copy loads.
 */
export function useFixtures(day: string) {
  const timezone = deviceTimeZone();
  const isToday = day === dayKey(new Date());

  return useQuery<Fixture[]>({
    queryKey: ['fixtures', day, timezone],
    queryFn: ({ signal }) =>
      api<Fixture[]>(`/mobile/fixtures?date=${day}&timezone=${encodeURIComponent(timezone)}`, { signal }),
    refetchInterval: (query) =>
      query.state.data?.some(isLive) ? LIVE_REFRESH_MS : isToday ? TODAY_REFRESH_MS : false,
    placeholderData: (previous) => previous,
  });
}
