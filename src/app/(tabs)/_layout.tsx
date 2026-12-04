import { Redirect, Tabs } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { TabBar } from '@/components/tab-bar';
import { useClub } from '@/features/club/store';

/**
 * The five places, in the order of how often they are opened: today's matches,
 * news, tables, the XI builder, and the person's own settings. Search sits in
 * every screen's header rather than taking a tab.
 */
export default function TabsLayout() {
  const { t } = useTranslation();
  const { clubs, skipped, ready } = useClub();

  // First launch: choose a club (or skip) before anything else.
  if (ready && clubs.length === 0 && !skipped) return <Redirect href="/onboarding" />;

  return (
    <Tabs tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false, freezeOnBlur: true }}>
      <Tabs.Screen name="matches" options={{ title: t('tabs.matches') }} />
      <Tabs.Screen name="news" options={{ title: t('tabs.news') }} />
      <Tabs.Screen name="tables" options={{ title: t('tabs.tables') }} />
      <Tabs.Screen name="xi" options={{ title: t('tabs.xi') }} />
      <Tabs.Screen name="me" options={{ title: t('tabs.me') }} />
    </Tabs>
  );
}
