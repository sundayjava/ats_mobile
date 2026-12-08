import { Redirect, Tabs } from 'expo-router';
import { useTranslation } from 'react-i18next';
import { TabBar } from '@/components/tab-bar';
import { useClub } from '@/features/club/store';

/**
 * The five places, in the order of how often they are opened: today's matches,
 * news, explore (highlights, teams, competitions), tables, and the person's own settings. The XI builder is in the drawer. Search sits in
 * every screen's header rather than taking a tab.
 */
export default function TabsLayout() {
  const { t } = useTranslation();
  const { clubs, skipped, ready } = useClub();

  // First launch: choose a club (or skip) before anything else.
  if (ready && clubs.length === 0 && !skipped) return <Redirect href="/onboarding" />;

  return (
    <Tabs tabBar={(props) => <TabBar {...props} />} screenOptions={{ headerShown: false, freezeOnBlur: true }}>
      {/* The two long lists are not frozen when their tab is left: a list frozen at a far scroll position shook
          when it came back (its rows are drawn again at once, and the offset is corrected over and over). */}
      <Tabs.Screen name="matches" options={{ title: t('tabs.matches'), freezeOnBlur: false }} />
      <Tabs.Screen name="news" options={{ title: t('tabs.news'), freezeOnBlur: false }} />
      {/* Not frozen when left: a frozen screen cannot run the update that stops its playing videos. */}
      <Tabs.Screen name="explore" options={{ title: t('explore.title'), freezeOnBlur: false }} />
      <Tabs.Screen name="tables" options={{ title: t('tabs.tables') }} />
      <Tabs.Screen name="me" options={{ title: t('tabs.me') }} />
    </Tabs>
  );
}
