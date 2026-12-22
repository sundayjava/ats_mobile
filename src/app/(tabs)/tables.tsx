import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LeagueChips } from '@/components/tables/league-chips';
import { StandingTable } from '@/components/tables/standing-table';
import { Loading } from '@/components/loading';
import { ListAd } from '@/features/ads/ListAd';
import { ScreenTitle } from '@/components/screen-title';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { useQueryClient } from '@tanstack/react-query';

import { useClub } from '@/features/club/store';
import { DEFAULT_TABLE_LEAGUE, isTableLeague, TABLE_LEAGUES } from '@/features/tables/leagues';
import type { StandingsGroup } from '@/features/tables/types';
import { askForFreshStandings, standingsQuery, useStandings } from '@/features/tables/useStandings';
import { useTableRequest } from '@/features/tables/selection';
import { legend, ZONE_COLOUR } from '@/features/tables/zones';

const KEY = 'ats.table-league';

type Item = { key: string; group: StandingsGroup; named: boolean };

export default function TablesScreen() {
  const { t } = useTranslation();
  const clubs = useClub((s) => s.clubs);
  const followedIds = useMemo(() => new Set(clubs.map((c) => c.id)), [clubs]);

  // The competition last looked at is where the tab opens next time; the first time it is
  // the followed club's own league if it has a table, else the Premier League.
  const [league, setLeague] = useState<number>(() => {
    const own = clubs[0]?.league.id;
    return isTableLeague(own) ? own : DEFAULT_TABLE_LEAGUE;
  });
  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((saved) => {
        const id = Number(saved);
        if (saved && isTableLeague(id)) setLeague(id);
      })
      .catch(() => undefined);
  }, []);
  const choose = (id: number) => {
    setLeague(id);
    AsyncStorage.setItem(KEY, String(id)).catch(() => undefined);
  };

  // A competition chosen in the drawer's lists opens here: taken when it is asked for, not on a render.
  useEffect(() => {
    const take = (id: number | null) => {
      if (id === null) return;
      if (isTableLeague(id)) choose(id);
      useTableRequest.getState().clear();
    };
    take(useTableRequest.getState().requested);
    return useTableRequest.subscribe((state) => take(state.requested));
  }, []);

  const { data, isPending, isError, refetch } = useStandings(league);
  const [pulling, setPulling] = useState(false);
  const queryClient = useQueryClient();

  // Once this table is on screen, the competitions beside it in the chips are read quietly, so the next tap is instant.
  useEffect(() => {
    if (data === undefined) return;
    const at = TABLE_LEAGUES.findIndex((l) => l.id === league);
    for (const near of [TABLE_LEAGUES[at + 1], TABLE_LEAGUES[at - 1]]) if (near) void queryClient.prefetchQuery(standingsQuery(near.id));
  }, [data, league, queryClient]);

  const openTeam = useCallback((id: number) => router.push({ pathname: '/team/[id]', params: { id: String(id), league: String(league) } }), [league]);
  const renderItem = useCallback(
    ({ item }: { item: Item }) => (
      <View>
        {item.named && (
          <ThemedText type="smallBold" style={styles.groupName}>
            {item.group.name}
          </ThemedText>
        )}
        <StandingTable group={item.group} followedIds={followedIds} onTeamPress={openTeam} />
      </View>
    ),
    [followedIds, openTeam],
  );

  const items = useMemo<Item[]>(
    () => (data ?? []).filter((g) => g.rows.length > 0).map((group, g, all) => ({ key: `g${g}`, group, named: all.length > 1 })),
    [data],
  );
  const key = useMemo(() => legend((data ?? []).flatMap((g) => g.rows)), [data]);

  // The ad is the first thing under the note, in the first screen a visitor sees (not after twenty rows), and only once there is a table to go with it.
  const header = items.length > 0 ? (
    <View>
      <View style={styles.note}>
        <ThemedText type="small" themeColor="textSecondary">
          {t('tables.swipe')}
        </ThemedText>
      </View>
      <ListAd />
    </View>
  ) : undefined;

  return (
    <ThemedView style={styles.root}>
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.pinned}>
          <ScreenTitle>{t('tabs.tables')}</ScreenTitle>
          <LeagueChips selected={league} onSelect={choose} />
        </View>
        <FlatList showsHorizontalScrollIndicator={false}
          data={items}
          keyExtractor={(item) => item.key}
          ListHeaderComponent={header}
          renderItem={renderItem}
          ListEmptyComponent={
            isPending ? (
              <View style={styles.skeleton}>
                <Loading />
                {Array.from({ length: 10 }, (_, i) => (
                  <View key={i} style={styles.skeletonRow} />
                ))}
              </View>
            ) : isError ? (
              <View style={styles.center}>
                <ThemedText themeColor="textSecondary">{t('tables.error')}</ThemedText>
                <Pressable accessibilityRole="button" onPress={() => void refetch()} style={styles.retry}>
                  <ThemedText type="linkPrimary">{t('matches.retry')}</ThemedText>
                </Pressable>
              </View>
            ) : (
              <ThemedText themeColor="textSecondary">{t('tables.none')}</ThemedText>
            )
          }
          ListFooterComponent={
            items.length > 0 ? (
              <View>
                {key.length > 0 && (
              <View style={styles.legend}>
                {key.map((entry) => (
                  <View key={entry.kind} style={styles.legendRow}>
                    <View style={[styles.legendDot, { backgroundColor: ZONE_COLOUR[entry.kind] }]} />
                    <ThemedText type="small" themeColor="textSecondary" style={{ flex: 1 }}>
                      {entry.label}
                    </ThemedText>
                  </View>
                ))}
              </View>
                )}
                <ListAd />
              </View>
            ) : undefined
          }
          refreshControl={
            <RefreshControl
              refreshing={pulling}
              onRefresh={() => {
                setPulling(true);
                askForFreshStandings(league);
                void refetch().finally(() => setPulling(false));
              }}
            />
          }
          contentContainerStyle={styles.content}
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
  pinned: { gap: Spacing.two, paddingHorizontal: Spacing.three, paddingTop: Spacing.two, paddingBottom: Spacing.two },
  note: { paddingBottom: Spacing.two },
  groupName: { paddingTop: Spacing.three, paddingBottom: Spacing.one },
  center: { alignItems: 'center', paddingVertical: Spacing.five, gap: Spacing.two },
  retry: { minHeight: 44, justifyContent: 'center' },
  skeleton: { gap: Spacing.one },
  skeletonRow: { height: 44, borderRadius: 8, backgroundColor: 'rgba(128,128,128,0.12)' },
  legend: { gap: Spacing.two, paddingTop: Spacing.three },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
});
