import { router } from 'expo-router';
import { useState } from 'react';
import { useTranslation } from 'react-i18next';

import { LeagueLogo } from '@/components/matches/league-logo';
import { AdSections } from '@/components/ad-sections';
import { Loading } from '@/components/loading';
import { Row } from '@/components/settings';
import { ThemedText } from '@/components/themed-text';
import { Pressable, ScrollView, StyleSheet } from 'react-native';
import { BottomTabInset, Spacing } from '@/constants/theme';
import { directorySubtitle, uniqueCompetitions, useCompetitionDirectory } from '@/features/league/useDirectory';
import { useTheme } from '@/hooks/use-theme';
import { ListAd } from '@/features/ads/ListAd';
import { TABLE_LEAGUES } from '@/features/tables/leagues';

/** Every competition the app has a table for. Choosing one opens its page. */
export function CompetitionsView() {
  const { t } = useTranslation();
  const theme = useTheme();
  const [requested, setRequested] = useState(false);
  const directory = useCompetitionDirectory(TABLE_LEAGUES.map((l) => l.id), requested);
  const more = uniqueCompetitions(directory.data ?? []);
  const total = directory.data?.at(-1)?.total ?? 0;
  const busy = requested && (directory.isPending || directory.isFetchingNextPage);
  const done = directory.isSuccess && !directory.hasNextPage;
  const tap = () => {
    if (!requested) setRequested(true);
    else if (directory.data) void directory.fetchNextPage();
    else void directory.refetch();
  };
  const open = (id: number) => router.push({ pathname: '/league/[id]', params: { id: String(id) } });

  const groups = [
    { title: t('explore.domestic'), leagues: TABLE_LEAGUES.filter((l) => l.country !== 'Europe') },
    { title: t('explore.europe'), leagues: TABLE_LEAGUES.filter((l) => l.country === 'Europe') },
  ];

  return (
    <ScrollView showsHorizontalScrollIndicator={false} contentContainerStyle={styles.content} showsVerticalScrollIndicator={false}>
      {groups.map((group) => (
        <AdSections
          key={group.title}
          title={group.title}
          items={group.leagues}
          keyOf={(l) => String(l.id)}
          render={(league, first) => <Row leading={<LeagueLogo id={league.id} size={30} />} label={league.name} note={league.country} divider={!first} onPress={() => open(league.id)} />}
        />
      ))}
      {more.length > 0 && (
        <AdSections
          title={t('explore.moreLeagues')}
          items={more}
          keyOf={(l) => String(l.id)}
          render={(league, first) => <Row leading={<LeagueLogo id={league.id} size={30} />} label={league.name} note={directorySubtitle(league)} divider={!first} onPress={() => open(league.id)} />}
        />
      )}
      {directory.isError && !busy && <ThemedText themeColor="textSecondary">{t('explore.moreError')}</ThemedText>}
      {busy ? (
        <Loading />
      ) : done ? null : (
        <Pressable accessibilityRole="button" onPress={tap} style={{ minHeight: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', backgroundColor: theme.backgroundElement }}>
          <ThemedText type="smallBold">{!requested ? t('explore.showMore') : directory.isError ? t('matches.retry') : t('explore.showMoreCount', { count: Math.max(total - more.length, 0) })}</ThemedText>
        </Pressable>
      )}
      <ListAd />
    </ScrollView>
  );
}

const styles = StyleSheet.create({
  content: { padding: Spacing.three, gap: Spacing.four, paddingBottom: BottomTabInset + Spacing.three },
});
