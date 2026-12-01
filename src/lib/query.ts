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
  throttleTime: 2_000,
});

export const persistOptions = {
  persister,
  maxAge: DAY_MS,
  // A new app version may change what a list looks like: start clean.
  buster: '1',
  dehydrateOptions: {
    shouldDehydrateQuery: (query: { queryKey: readonly unknown[]; state: { status: string } }) =>
      (query.queryKey[0] === 'fixtures' || query.queryKey[0] === 'news') && query.state.status === 'success',
  },
};

// Coming back to the app counts as "looking again": refetch what is on screen.
// (A browser's focus event doesn't exist here, so the app's own state stands in.)
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => focusManager.setFocused(state === 'active'));
}
