import AsyncStorage from '@react-native-async-storage/async-storage';
import { createAsyncStoragePersister } from '@tanstack/query-async-storage-persister';
import { focusManager, QueryClient } from '@tanstack/react-query';
import { AppState, Platform } from 'react-native';

const DAY_MS = 24 * 60 * 60_000;

/**
 * One client for the app. Scores change in seconds but most data doesn't, so
 * the defaults lean on keeping what was fetched (and showing it at once while a
 * fresh copy loads) rather than refetching on every screen.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      // At least as long as what is kept on the phone, or restored data would be thrown away at once.
      gcTime: DAY_MS,
      retry: 2,
      refetchOnReconnect: true,
      refetchOnWindowFocus: true,
    },
  },
});

/**
 * What the last visit saw is kept on the phone and shown the moment the app
 * opens, so the Matches screen has something to draw before the network has
 * answered (and works with no connection at all). Only match lists and the news feed are kept:
 * they are the screens opened first, and they are small.
 */
export const persister = createAsyncStoragePersister({
  storage: AsyncStorage,
  key: 'ats.query-cache.v1',
  // Rewriting the kept lists means turning them all into text on the same thread that scrolls, and live
  // scores change them every 20 seconds: a copy a few seconds older on the next launch costs nothing.
  throttleTime: 15_000,
});

/**
 * What is worth keeping on the phone: the lists opened first (matches, news), the tables and the country
 * list, and the header of a club or competition (its heavy parts, the season's matches and leaderboards, are not).
 */
export const isKept = (key: readonly unknown[]): boolean => {
  const [kind, id, third] = key;
  if (kind === 'fixtures' || kind === 'news' || kind === 'standings' || kind === 'countries') return true;
  // A competition's header is ['league', id]; a club's is ['team', id, competition-or-null]. Their other parts have a word third.
  if (kind === 'league') return key.length === 2 && typeof id === 'number';
  if (kind === 'team') return key.length === 3 && typeof id === 'number' && typeof third !== 'string';
  return false;
};

export const persistOptions = {
  persister,
  maxAge: DAY_MS,
  // A new app version may change what a list looks like: start clean.
  buster: '1',
  dehydrateOptions: {
    shouldDehydrateQuery: (query: { queryKey: readonly unknown[]; state: { status: string } }) => query.state.status === 'success' && isKept(query.queryKey),
  },
};

// Coming back to the app counts as "looking again": refetch what is on screen.
// (A browser's focus event doesn't exist here, so the app's own state stands in.)
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => focusManager.setFocused(state === 'active'));
}
