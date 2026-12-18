import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';
import { StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CompetitionsView } from '@/components/explore/competitions-view';
import { HighlightsView } from '@/components/explore/highlights-view';
import { LineupsView } from '@/components/explore/lineups-view';
import { TeamsView } from '@/components/explore/teams-view';
import { MatchTabBar } from '@/components/match/match-tab-bar';
import { ScreenTitle } from '@/components/screen-title';
import { ThemedView } from '@/components/themed-view';
import { MaxContentWidth } from '@/constants/theme';

const SECTIONS = ['teams', 'highlights', 'lineups', 'competitions'] as const;
type Section = (typeof SECTIONS)[number];

/** One tab for the places to look around in: every club, match highlights, line-ups, and every competition. */
export default function ExploreScreen() {
  const { t } = useTranslation();
  const { section: wanted } = useLocalSearchParams<{ section?: string }>();
  const [section, setSection] = useState<Section>(SECTIONS.includes(wanted as Section) ? (wanted as Section) : 'teams');

  const tabs = [
    { key: 'teams' as const, label: t('tabs.teams') },
    { key: 'highlights' as const, label: t('highlights.title') },
    { key: 'lineups' as const, label: t('lineups.title') },
    { key: 'competitions' as const, label: t('explore.competitions') },
  ];

  return (
    <ThemedView style={styles.root}>
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.title}>
          <ScreenTitle>{t('explore.title')}</ScreenTitle>
        </View>
        {/* A sideways scroller grows to share the height with what is under it unless it is told not to. */}
        <View style={styles.sections}>
          <MatchTabBar tabs={tabs} selected={section} onSelect={setSection} />
        </View>
        {section === 'teams' && <TeamsView />}
        {section === 'highlights' && <HighlightsView />}
        {section === 'lineups' && <LineupsView />}
        {section === 'competitions' && <CompetitionsView />}
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  safe: { flex: 1, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  sections: { flexGrow: 0, flexShrink: 0 },
  title: { paddingHorizontal: 16, paddingTop: 8 },
});
