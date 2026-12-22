import AsyncStorage from '@react-native-async-storage/async-storage';
import { useQueryClient } from '@tanstack/react-query';
import { Link, router } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { DayStrip } from '@/components/matches/day-strip';
import { LeagueLogo } from '@/components/matches/league-logo';
import { MatchRow } from '@/components/matches/match-row';
import { MatchTabs } from '@/components/matches/match-tabs';
import { Loading } from '@/components/loading';
import { MatchSkeleton } from '@/components/matches/match-skeleton';
import { ScreenTitle } from '@/components/screen-title';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { ACCENT_SOFT, BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { ListAd } from '@/features/ads/ListAd';
import { scrollReporting } from '@/features/ads/scrollActivity';
import { useClub } from '@/features/club/store';
import { useTheme } from '@/hooks/use-theme';
import { dayKey, dayStrip } from '@/features/matches/days';
import { buildClubRows, buildDayRows, buildFollowingRows, buildLiveRows, type MatchListRow, type RowLabels } from '@/features/matches/rows';
import { DEFAULT_TAB, type MatchTab, OLD_TAB_STORAGE_KEY, savedTab, TAB_STORAGE_KEY, usesDayMatches, usesDayStrip } from '@/features/matches/tabs';
import { useNextMatches, useTeamFixtures } from '@/features/matches/teamFixtures';
import { fixturesQuery, neighbouringDays, useFixtures } from '@/features/matches/useFixtures';

export default function MatchesScreen() {
  const { t } = useTranslation();
  const queryClient = useQueryClient();
  const theme = useTheme();
  const clubs = useClub((s) => s.clubs);
  const days = useMemo(() => dayStrip(new Date()), []);
  const [day, setDay] = useState(dayKey(new Date()));

  // The view last used is the one the screen opens on next time.
  const [tab, setTab] = useState<MatchTab>(DEFAULT_TAB);
  useEffect(() => {
    Promise.all([AsyncStorage.getItem(TAB_STORAGE_KEY), AsyncStorage.getItem(OLD_TAB_STORAGE_KEY)])
      .then(([saved, old]) => setTab(savedTab(saved, old)))
      .catch(() => undefined);
  }, []);
  const chooseTab = (next: MatchTab) => {
    setTab(next);
    AsyncStorage.setItem(TAB_STORAGE_KEY, next).catch(() => undefined);
  };

  const primary = clubs[0] ?? null;
  const followed = useMemo(() => new Set(clubs.map((c) => c.id)), [clubs]);

  // Each view asks only for what it shows: the day's matches for All, Live and Following, the club's own
  // matches for Your club, and each followed club's next match only on a day when none of them plays.
  // Live and Following are about today; only All lets the day be changed.
  const shownDay = usesDayStrip(tab) ? day : dayKey(new Date());
  const dayQuery = useFixtures(shownDay, usesDayMatches(tab));
  const clubQuery = useTeamFixtures(tab === 'club' ? (primary?.id ?? null) : null);
  const dayHasFollowed = (dayQuery.data ?? []).some((f) => followed.has(f.home.id) || followed.has(f.away.id));
  const ahead = useNextMatches(
    clubs.map((c) => c.id),
    tab === 'following' && dayQuery.data !== undefined && !dayHasFollowed,
  );

  const active = tab === 'club' ? clubQuery : dayQuery;
  const { isError, refetch } = active;
  const isPending = tab === 'club' ? clubQuery.isPending && primary !== null : dayQuery.isPending || (tab === 'following' && !dayHasFollowed && ahead.isPending);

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
    if (dayQuery.data === undefined || !usesDayStrip(tab)) return;
    for (const next of neighbouringDays(shownDay)) void queryClient.prefetchQuery(fixturesQuery(next));
  }, [dayQuery.data, shownDay, tab, queryClient]);

  const labels = useMemo<RowLabels>(
    () => ({
      formatDay: (iso) => new Date(iso).toLocaleDateString([], { weekday: 'long', day: 'numeric', month: 'short' }),
    }),
    [],
  );

  const { rows, note } = useMemo((): { rows: MatchListRow[]; note: string | null } => {
    if (tab === 'club') return { rows: clubQuery.data ? buildClubRows(clubQuery.data, labels) : [], note: null };
    if (tab === 'all') return { rows: buildDayRows(dayQuery.data ?? [], followed, labels), note: null };
    if (tab === 'live') return { rows: buildLiveRows(dayQuery.data ?? [], followed), note: null };
    if (clubs.length === 0 || dayQuery.data === undefined) return { rows: [], note: null };
    const built = buildFollowingRows(dayQuery.data, followed, ahead.matches, labels);
    return {
      rows: built.rows,
      note: built.kind === 'ahead' ? t('matches.noFollowedDay') : built.kind === 'fallback' ? t('matches.noFollowedFallback') : null,
    };
  }, [tab, clubQuery.data, dayQuery.data, followed, ahead.matches, clubs.length, labels, t]);

  const renderItem = useCallback(({ item }: { item: MatchListRow }) => {
    switch (item.type) {
      case 'header': {
        const title = (
          <>
            {item.leagueId ? <LeagueLogo id={item.leagueId} size={22} /> : null}
            <ThemedText type="smallBold" accessibilityRole="header">
              {item.title}
            </ThemedText>
            {item.subtitle ? (
              <ThemedText type="small" themeColor="textSecondary">
                {item.subtitle}
              </ThemedText>
            ) : null}
          </>
        );
        // A competition's heading opens its page; a day heading (club views) is only a label.
        const leagueId = item.leagueId;
        return leagueId ? (
          <Pressable
            accessibilityRole="link"
            accessibilityLabel={item.title}
            onPress={() => router.push({ pathname: '/league/[id]', params: { id: String(leagueId) } })}
            style={styles.sectionHead}>
            {title}
            <View style={styles.sectionChevron}>
              <Icon name="right" size={16} color={theme.textSecondary} />
            </View>
          </Pressable>
        ) : (
          <View style={styles.sectionHead}>{title}</View>
        );
      }
      case 'match':
        return <MatchRow fixture={item.fixture} />;
      case 'ad':
        return <ListAd />;
    }
  }, [theme.textSecondary]);

  // The title and the tabs are pinned: they stay put while the list scrolls under them.
  const pinned = (
    <View style={styles.pinned}>
      <ScreenTitle>{t('tabs.matches')}</ScreenTitle>
      <MatchTabs selected={tab} onSelect={chooseTab} labels={{ all: t('matches.tabAll'), live: t('matches.tabLive'), club: t('matches.yourClub'), following: t('matches.following') }} />
    </View>
  );

  // What scrolls with the list: the days (All only) and a note on what is being shown.
  const header =
    usesDayStrip(tab) || note ? (
      <View style={styles.header}>
        {usesDayStrip(tab) && <DayStrip days={days} selected={day} onSelect={setDay} todayLabel={t('matches.today')} />}
        {note ? (
          <ThemedText type="small" themeColor="textSecondary">
            {note}
          </ThemedText>
        ) : null}
      </View>
    ) : undefined;

  // No club, no list for the tabs that are about clubs: say how to get one.
  const needsClub = (tab === 'club' && !primary) || (tab === 'following' && clubs.length === 0);

  return (
    <ThemedView style={styles.root}>
      <SafeAreaView style={styles.safe} edges={['top']}>
        {pinned}
        <FlatList showsHorizontalScrollIndicator={false}
          data={rows}
          keyExtractor={(row) => row.key}
          renderItem={renderItem}
          ListHeaderComponent={header}
          ListFooterComponent={rows.some((r) => r.type === 'match') && !rows.some((r) => r.type === 'ad') ? <ListAd /> : undefined}
          ListEmptyComponent={
            needsClub ? (
              <Link href="/onboarding" asChild>
                <Pressable accessibilityRole="button" style={styles.cta}>
                  <ThemedText>{t('matches.followClubs')}</ThemedText>
                  <ThemedText type="linkPrimary">{t('matches.followClubsButton')}</ThemedText>
                </Pressable>
              </Link>
            ) : isPending ? (
              <>
                <Loading />
                <MatchSkeleton />
              </>
            ) : isError ? (
              <View style={styles.center}>
                <ThemedText themeColor="textSecondary">{t('matches.error')}</ThemedText>
                <Pressable accessibilityRole="button" onPress={() => void refetch()} style={styles.retry}>
                  <ThemedText type="linkPrimary">{t('matches.retry')}</ThemedText>
                </Pressable>
              </View>
            ) : (
              <ThemedText themeColor="textSecondary">{t(tab === 'club' ? 'matches.noClubMatches' : tab === 'live' ? 'matches.noLive' : 'matches.nothing')}</ThemedText>
            )
          }
          refreshControl={<RefreshControl refreshing={pulling} onRefresh={() => void pull()} />}
          contentContainerStyle={styles.content}
          // Only what is near the screen is drawn; an ad row loads its ad when it is, and only once the list is still.
          // removeClippedSubviews is OFF, explicitly: FlatList turns it on by default on Android, and detaching and
          // re-attaching rows of different heights (an ad row is 250 tall) made the list shake after its tab was left
          // and returned to.
          removeClippedSubviews={false}
          // On a busy day the list can change above the screen while it is read (an ad row appears or gives up,
          // a new match is added). This keeps what is on screen where it is.
          maintainVisibleContentPosition={{ minIndexForVisible: 0 }}
          initialNumToRender={12}
          windowSize={6}
          maxToRenderPerBatch={8}
          {...scrollReporting}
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
  // Snug: the title, the tabs and the days sit close together. The top stays level with the other tabs' titles.
  pinned: { gap: Spacing.half, paddingHorizontal: Spacing.three, paddingTop: Spacing.two, paddingBottom: Spacing.one },
  header: { gap: Spacing.two, paddingTop: Spacing.two, paddingBottom: Spacing.one },
  cta: { padding: Spacing.three, borderRadius: 12, gap: Spacing.one, backgroundColor: ACCENT_SOFT },
  center: { alignItems: 'center', paddingVertical: Spacing.five, gap: Spacing.two },
  retry: { minHeight: 44, justifyContent: 'center' },
  sectionHead: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingTop: Spacing.three, minHeight: 44 },
  // Pushed to the end of the row: a quiet sign that the heading opens something.
  sectionChevron: { marginLeft: 'auto' },
});
