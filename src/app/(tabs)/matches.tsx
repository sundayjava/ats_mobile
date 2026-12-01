import { useQueryClient } from '@tanstack/react-query';
import { Link } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { DayStrip } from '@/components/matches/day-strip';
import { MatchRow } from '@/components/matches/match-row';
import { MatchSkeleton } from '@/components/matches/match-skeleton';
import { ScreenTitle } from '@/components/screen-title';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { ACCENT_SOFT, BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { ListAd } from '@/features/ads/ListAd';
import { selectPrimary, useClub } from '@/features/club/store';
import { dayKey, dayStrip } from '@/features/matches/days';
import { buildMatchRows, type MatchListRow } from '@/features/matches/rows';
import { fixturesQuery, neighbouringDays, useFixtures } from '@/features/matches/useFixtures';

export default function MatchesScreen() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const clubs = useClub((s) => s.clubs);
  const club = useClub(selectPrimary);
  const days = useMemo(() => dayStrip(new Date()), []);
  const [day, setDay] = useState(dayKey(new Date()));
  const { data, isPending, isError, refetch } = useFixtures(day);

  // The pull-to-refresh spinner shows only for a pull. The quiet refreshes that
  // keep live scores moving never show one: nothing on screen should say "loading".
  const [pulling, setPulling] = useState(false);
  const pull = useCallback(async () => {
    setPulling(true);
    try {
      await refetch();
    } finally {
      setPulling(false);
    }
  }, [refetch]);

  // Once a day is on screen, its neighbours are fetched quietly behind it, so
  // moving to tomorrow or yesterday is instant rather than a wait.
  useEffect(() => {
    if (data === undefined) return;
    for (const next of neighbouringDays(day)) void queryClient.prefetchQuery(fixturesQuery(next));
  }, [data, day, queryClient]);

  const rows = useMemo(
    () =>
      buildMatchRows(
        data ?? [],
        { primary: clubs[0]?.id ?? null, others: clubs.slice(1).map((c) => c.id) },
        { yourClub: t('matches.yourClub'), following: t('matches.following'), liveNow: t('matches.liveNow') },
      ),
    [data, clubs, t],
  );

  const renderItem = useCallback(({ item }: { item: MatchListRow }) => {
    switch (item.type) {
      case 'header':
        return (
          <View style={styles.sectionHead}>
            <ThemedText type="smallBold" accessibilityRole="header">
              {item.title}
            </ThemedText>
            {item.subtitle ? (
              <ThemedText type="small" themeColor="textSecondary">
                {item.subtitle}
              </ThemedText>
            ) : null}
          </View>
        );
      case 'match':
        return <MatchRow fixture={item.fixture} highlight={item.highlight} divider={item.divider} />;
      case 'ad':
        return <ListAd />;
    }
  }, []);

  const header = (
    <View style={styles.header}>
      <ScreenTitle>{t('tabs.matches')}</ScreenTitle>
      <DayStrip days={days} selected={day} onSelect={setDay} todayLabel={t('matches.today')} />
      {!club && (
        <Link href="/onboarding" asChild>
          <Pressable accessibilityRole="button" style={styles.cta}>
            <ThemedText>{t('matches.pickClub')}</ThemedText>
            <ThemedText type="linkPrimary">{t('matches.pickClubButton')}</ThemedText>
          </Pressable>
        </Link>
      )}
    </View>
  );

  return (
    <ThemedView style={styles.root}>
      <SafeAreaView style={styles.safe} edges={['top']}>
        <FlatList
          data={rows}
          keyExtractor={(row) => row.key}
          renderItem={renderItem}
          ListHeaderComponent={header}
          ListEmptyComponent={
            isPending ? (
              <MatchSkeleton />
            ) : isError ? (
              <View style={styles.center}>
                <ThemedText themeColor="textSecondary">{t('matches.error')}</ThemedText>
                <Pressable accessibilityRole="button" onPress={() => void refetch()} style={styles.retry}>
                  <ThemedText type="linkPrimary">{t('matches.retry')}</ThemedText>
                </Pressable>
              </View>
            ) : (
              <ThemedText themeColor="textSecondary">{t('matches.nothing')}</ThemedText>
            )
          }
          refreshControl={<RefreshControl refreshing={pulling} onRefresh={() => void pull()} />}
          contentContainerStyle={styles.content}
          // Only what is near the screen is drawn; an ad row loads its ad when it is.
          initialNumToRender={12}
          windowSize={7}
          maxToRenderPerBatch={10}
          removeClippedSubviews
          showsVerticalScrollIndicator={false}
        />
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  safe: { flex: 1, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  content: { paddingHorizontal: Spacing.three, paddingBottom: BottomTabInset + Spacing.three },
  header: { gap: Spacing.three, paddingTop: Spacing.three, paddingBottom: Spacing.two },
  cta: { padding: Spacing.three, borderRadius: 12, gap: Spacing.one, backgroundColor: ACCENT_SOFT },
  center: { alignItems: 'center', paddingVertical: Spacing.five, gap: Spacing.two },
  retry: { minHeight: 44, justifyContent: 'center' },
  sectionHead: { flexDirection: 'row', alignItems: 'baseline', gap: Spacing.two, paddingTop: Spacing.three },
});
