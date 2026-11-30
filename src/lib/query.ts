import { focusManager, QueryClient } from '@tanstack/react-query';
import { AppState, Platform } from 'react-native';

/**
 * One client for the app. Scores change in seconds but most data doesn't, so
 * the defaults lean on keeping what was fetched (and showing it at once while a
 * fresh copy loads) rather than refetching on every screen.
 */
export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 60_000,
      gcTime: 24 * 60 * 60_000,
      retry: 2,
      refetchOnReconnect: true,
      refetchOnWindowFocus: true,
    },
  },
});

// Coming back to the app counts as "looking again": refetch what is on screen.
// (A browser's focus event doesn't exist here, so the app's own state stands in.)
if (Platform.OS !== 'web') {
  AppState.addEventListener('change', (state) => focusManager.setFocused(state === 'active'));
}
