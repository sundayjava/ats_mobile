import { Redirect } from 'expo-router';
import { NativeTabs } from 'expo-router/native-tabs';
import { useTranslation } from 'react-i18next';
import { useColorScheme } from '@/hooks/use-color-scheme';

import { ACCENT, Colors } from '@/constants/theme';
import { useClub } from '@/features/club/store';

/** Outlined when not selected, filled when selected: one pair of pictures per tab, drawn from the app's icon set. */
const pair = (outline: number, filled: number) => ({ default: outline, selected: filled });
const TAB_ICONS = {
  matches: pair(require('../../../assets/tab-icons/matches.png'), require('../../../assets/tab-icons/matches-filled.png')),
  news: pair(require('../../../assets/tab-icons/news.png'), require('../../../assets/tab-icons/news-filled.png')),
  tables: pair(require('../../../assets/tab-icons/tables.png'), require('../../../assets/tab-icons/tables-filled.png')),
  xi: pair(require('../../../assets/tab-icons/xi.png'), require('../../../assets/tab-icons/xi-filled.png')),
  me: pair(require('../../../assets/tab-icons/me.png'), require('../../../assets/tab-icons/me-filled.png')),
};

/**
 * The five places, in the order of how often they are opened: today's matches,
 * news, tables, the XI builder, and the person's own settings. Search sits in
 * every screen's header rather than taking a tab.
 */
export default function TabsLayout() {
  const { t } = useTranslation();
  const scheme = useColorScheme();
  const colors = Colors[scheme === 'dark' ? 'dark' : 'light'];
  const { clubs, skipped, ready } = useClub();

  // First launch: choose a club (or skip) before anything else.
  if (ready && clubs.length === 0 && !skipped) return <Redirect href="/onboarding" />;

  return (
    <NativeTabs
      backgroundColor={colors.background}
      indicatorColor={colors.backgroundElement}
      iconColor={{ default: colors.textSecondary, selected: ACCENT }}
      labelStyle={{ default: { color: colors.textSecondary }, selected: { color: ACCENT } }}>
      <NativeTabs.Trigger name="matches">
        <NativeTabs.Trigger.Label>{t('tabs.matches')}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon src={TAB_ICONS.matches} />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="news">
        <NativeTabs.Trigger.Label>{t('tabs.news')}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon src={TAB_ICONS.news} />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="tables">
        <NativeTabs.Trigger.Label>{t('tabs.tables')}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon src={TAB_ICONS.tables} />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="xi">
        <NativeTabs.Trigger.Label>{t('tabs.xi')}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon src={TAB_ICONS.xi} />
      </NativeTabs.Trigger>
      <NativeTabs.Trigger name="me">
        <NativeTabs.Trigger.Label>{t('tabs.me')}</NativeTabs.Trigger.Label>
        <NativeTabs.Trigger.Icon src={TAB_ICONS.me} />
      </NativeTabs.Trigger>
    </NativeTabs>
  );
}
