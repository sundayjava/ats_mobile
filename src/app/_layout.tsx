import { QueryClientProvider } from '@tanstack/react-query';
import { DarkTheme, DefaultTheme, Stack, ThemeProvider } from 'expo-router';
import * as SplashScreen from 'expo-splash-screen';
import { useEffect } from 'react';
import { useColorScheme } from 'react-native';

import { useClub } from '@/features/club/store';
import { useLanguage } from '@/features/language/i18n';
import { configureForeground, ensureChannels } from '@/features/notifications/setup';
import { queryClient } from '@/lib/query';

void SplashScreen.preventAutoHideAsync();
configureForeground();

export default function RootLayout() {
  const scheme = useColorScheme();
  const load = useLanguage((s) => s.load);
  const loadClub = useClub((s) => s.load);

  useEffect(() => {
    // The saved language is applied before the first screen is shown.
    void Promise.all([load(), loadClub()]).finally(() => {
      void SplashScreen.hideAsync();
    });
    // Channels exist from the first launch, so the system prompt can appear later.
    void ensureChannels().catch(() => undefined);
  }, [load, loadClub]);

  return (
    <QueryClientProvider client={queryClient}>
      <ThemeProvider value={scheme === 'dark' ? DarkTheme : DefaultTheme}>
        <Stack screenOptions={{ headerShown: false }}>
          <Stack.Screen name="(tabs)" />
          <Stack.Screen name="onboarding" options={{ presentation: 'modal' }} />
        </Stack>
      </ThemeProvider>
    </QueryClientProvider>
  );
}
