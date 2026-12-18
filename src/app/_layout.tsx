import { PersistQueryClientProvider } from '@tanstack/react-query-persist-client';
import * as Notifications from 'expo-notifications';
import { PressStart2P_400Regular } from '@expo-google-fonts/press-start-2p';
import { loadAsync } from 'expo-font';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider, useRouter } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { AppState } from 'react-native';
import { useEffect, useRef } from 'react';
import { useColorScheme } from '@/hooks/use-color-scheme';
import { GestureHandlerRootView } from 'react-native-gesture-handler';

import { AnimatedSplash, markAppReady } from '@/components/animated-splash';
import { AppDrawer } from '@/components/drawer/app-drawer';
import { useClub } from '@/features/club/store';
import { useThemeChoice } from '@/features/theme/store';
import { useNotifyPrefs } from '@/features/notifications/prefs';
import { useLanguage } from '@/features/language/i18n';
import { configureForeground, ensureChannels } from '@/features/notifications/setup';
import { routeForLink } from '@/features/notifications/open';
import { syncDeviceInBackground } from '@/features/device/background';
import { WORDMARK_FONT } from '@/components/wordmark';
import { APP_FONT_FILES, applyAppFont } from '@/lib/app-font';
import { dayKey } from '@/features/matches/days';
import { fixturesQuery } from '@/features/matches/useFixtures';
import { persistOptions, queryClient } from '@/lib/query';

// A screen that fails to draw shows expo-router's "something went wrong" card with a retry button, not a closed app.
export { ErrorBoundary } from 'expo-router';

/** The tabs are always underneath: a screen shown over them (the club picker) is a true modal, and closing it lands on the tabs. */
export const unstable_settings = { anchor: '(tabs)' };

/** The most the splash waits for the first screen's matches before it plays anyway. */
const FIRST_SCREEN_WAIT_MS = 550;

void SplashScreen.preventAutoHideAsync();
configureForeground();

export default function RootLayout() {
  const scheme = useColorScheme();
  const load = useLanguage((s) => s.load);
  const loadClub = useClub((s) => s.load);
  const loadPrefs = useNotifyPrefs((s) => s.load);
  const loadTheme = useThemeChoice((s) => s.load);
  const router = useRouter();

  // A tap on a notification opens what it is about, also when the app was closed.
  const tapped = Notifications.useLastNotificationResponse();
  const handled = useRef<string | null>(null);
  useEffect(() => {
    const id = tapped?.notification.request.identifier ?? null;
    if (!tapped || id === handled.current) return;
    handled.current = id;
    const route = routeForLink(tapped.notification.request.content.data?.link);
    if (route) router.push(route as never);
  }, [tapped, router]);

  useEffect(() => {
    // The saved language is applied before the first screen is shown.
    // The wordmark's and headlines' fonts are loaded with the rest, but never holds the app back if it cannot be.
    // Archivo is the face of the whole app: once its files are in, every Text picks its weight's file. If they cannot load, the system font stays.
    const fonts = loadAsync({ [WORDMARK_FONT]: PressStart2P_400Regular, ...APP_FONT_FILES })
      .then(applyAppFont)
      .catch(() => undefined);
    // Today's matches are asked for now, before the screen that shows them is even opened, so by the time it is there
    // the answer usually is too. The splash also waits for them (but never longer than a moment), so the app is
    // not lifted onto an empty screen.
    const firstScreen = queryClient.prefetchQuery(fixturesQuery(dayKey(new Date()))).catch(() => undefined);
    const upTo = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));
    void Promise.all([load(), loadClub(), loadPrefs(), loadTheme(), fonts])
      .catch(() => undefined)
      .finally(() => {
      void SplashScreen.hideAsync();
      // The splash plays its animation once the first screen's data is in, or after a moment at most (outside React
      // state, so the app is not re-drawn as it starts).
      void Promise.race([firstScreen, upTo(FIRST_SCREEN_WAIT_MS)]).then(markAppReady);
    });
    // Channels exist from the first launch, so the system prompt can appear later.
    void ensureChannels().catch(() => undefined);
    // Keep the server's picture of this phone true, behind everything else.
    syncDeviceInBackground();
  }, [load, loadClub, loadPrefs, loadTheme]);

  // Followed matches that have finished drop off by themselves: when the app opens (see the prefs' load) and each time it comes back to the front.
  useEffect(() => {
    const sub = AppState.addEventListener('change', (state) => {
      if (state === 'active') useNotifyPrefs.getState().expireMatches();
    });
    return () => sub.remove();
  }, []);

  // A change to what the person wants to be told about (or to who they follow) is
  // sent to the server a moment later, once they stop flipping switches.
  useEffect(() => {
    let timer: ReturnType<typeof setTimeout> | undefined;
    const later = () => {
      clearTimeout(timer);
      timer = setTimeout(syncDeviceInBackground, 800);
    };
    const stopPrefs = useNotifyPrefs.subscribe((state, previous) => {
      if (state.kinds !== previous.kinds || state.mutedClubs !== previous.mutedClubs || state.matches !== previous.matches || state.breakingNews !== previous.breakingNews) later();
    });
    const stopClubs = useClub.subscribe((state, previous) => {
      if (state.ready && previous.ready && state.clubs !== previous.clubs) later();
    });
    return () => {
      clearTimeout(timer);
      stopPrefs();
      stopClubs();
    };
  }, []);

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
    <PersistQueryClientProvider client={queryClient} persistOptions={persistOptions}>
      <ThemeProvider value={scheme === 'dark' ? DarkTheme : DefaultTheme}>
        {/* A screen under another stops re-drawing until it is shown again: the Matches list does not keep updating behind an article. */}
        <Stack screenOptions={{ headerShown: false, freezeOnBlur: true }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="match/[id]" />
          <Stack.Screen name="team/[id]" />
          <Stack.Screen name="news/[category]/[slug]" />
          <Stack.Screen name="competitions" />
          <Stack.Screen name="countries" />
          <Stack.Screen name="highlights" />
          <Stack.Screen name="highlight/[id]" />
          <Stack.Screen name="xi" />
          <Stack.Screen name="search" />
          <Stack.Screen name="info/[slug]" />
          <Stack.Screen name="onboarding" options={{ presentation: 'modal' }} />
        </Stack>
        <AppDrawer />
        <AnimatedSplash />
      </ThemeProvider>
    </PersistQueryClientProvider>
    </GestureHandlerRootView>
  );
}
