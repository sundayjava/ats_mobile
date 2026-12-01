import AsyncStorage from '@react-native-async-storage/async-storage';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { LeagueChips } from '@/components/tables/league-chips';
import { COLUMNS, StandingRow } from '@/components/tables/standing-row';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { useClub } from '@/features/club/store';
import { DEFAULT_TABLE_LEAGUE, isTableLeague } from '@/features/tables/leagues';
import type { StandingRow as Row } from '@/features/tables/types';
import { useStandings } from '@/features/tables/useStandings';
import { legend, ZONE_COLOUR } from '@/features/tables/zones';

const KEY = 'ats.table-league';

type Item = { type: 'group'; key: string; name: string } | { type: 'row'; key: string; row: Row };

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

  const { data, isPending, isError, refetch } = useStandings(league);
  const [pulling, setPulling] = useState(false);

  const items = useMemo<Item[]>(
    () =>
      (data ?? []).flatMap((group, g) => [
        ...((data?.length ?? 0) > 1 ? [{ type: 'group' as const, key: `g${g}`, name: group.name }] : []),
        ...group.rows.map((row) => ({ type: 'row' as const, key: `r${g}-${row.team.id}`, row })),
      ]),
    [data],
  );
  const key = useMemo(() => legend((data ?? []).flatMap((g) => g.rows)), [data]);

  const header = (
    <View style={styles.header}>
      <ThemedText type="title" accessibilityRole="header">
        {t('tabs.tables')}
      </ThemedText>
      <LeagueChips selected={league} onSelect={choose} />
      {items.length > 0 && (
        <View style={styles.columns} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          <ThemedText type="small" themeColor="textSecondary" style={COLUMNS.rank}>
            #
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" style={styles.team}>
            {t('tables.team')}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" style={COLUMNS.num}>
            {t('tables.played')}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" style={COLUMNS.gd}>
            {t('tables.gd')}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" style={COLUMNS.pts}>
            {t('tables.pts')}
          </ThemedText>
        </View>
      )}
    </View>
  );

  return (
    <ThemedView style={styles.root}>
      <SafeAreaView style={styles.safe} edges={['top']}>
        <FlatList
          data={items}
          keyExtractor={(item) => item.key}
          ListHeaderComponent={header}
          renderItem={({ item }) =>
            item.type === 'group' ? (
              <ThemedText type="smallBold" style={styles.groupName}>
                {item.name}
              </ThemedText>
            ) : (
              <StandingRow row={item.row} followed={followedIds.has(item.row.team.id)} />
            )
          }
          ListEmptyComponent={
            isPending ? (
              <View style={styles.skeleton}>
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
            key.length > 0 ? (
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
            ) : undefined
          }
          refreshControl={
            <RefreshControl
              refreshing={pulling}
              onRefresh={() => {
                setPulling(true);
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
  header: { gap: Spacing.two, paddingTop: Spacing.three, paddingBottom: Spacing.two },
  columns: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two, paddingLeft: 4 + Spacing.two },
  team: { flex: 1, paddingLeft: 24 + Spacing.two },
  groupName: { paddingTop: Spacing.three, paddingBottom: Spacing.one },
  center: { alignItems: 'center', paddingVertical: Spacing.five, gap: Spacing.two },
  retry: { minHeight: 44, justifyContent: 'center' },
  skeleton: { gap: Spacing.one },
  skeletonRow: { height: 44, borderRadius: 8, backgroundColor: 'rgba(128,128,128,0.12)' },
  legend: { gap: Spacing.two, paddingTop: Spacing.three },
  legendRow: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  legendDot: { width: 10, height: 10, borderRadius: 5 },
});
