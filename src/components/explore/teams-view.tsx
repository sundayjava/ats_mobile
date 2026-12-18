import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Pressable, RefreshControl, StyleSheet, View } from 'react-native';

import { Icon } from '@/components/icon';
import { Loading } from '@/components/loading';
import { Crest } from '@/components/matches/crest';
import { LeagueChips } from '@/components/tables/league-chips';
import { ThemedText } from '@/components/themed-text';
import { ACCENT, BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { ListAd } from '@/features/ads/ListAd';
import { type AdRow, insertAds, TEAM_GRID_ADS } from '@/features/ads/placement';
import { scrollReporting } from '@/features/ads/scrollActivity';
import { type Club, MAX_FOLLOWED, useClub } from '@/features/club/store';
import { syncDeviceInBackground } from '@/features/device/background';
import { DEFAULT_TABLE_LEAGUE, TABLE_LEAGUES } from '@/features/tables/leagues';
import { askForFreshStandings, useStandings } from '@/features/tables/useStandings';
import { type ClubTile, clubsOf, padToRows } from '@/features/teams/clubs';
import { useTheme } from '@/hooks/use-theme';

const KEY = 'ats.teams-league';
const COLUMNS = 3;

/** The clubs of the leagues played inside one country; the European cups only borrow them. */
const LEAGUES = TABLE_LEAGUES.filter((l) => l.country !== 'Europe');
const isTeamsLeague = (id: unknown): id is number => typeof id === 'number' && LEAGUES.some((l) => l.id === id);

/**
 * Every club of the big leagues, as badges to tap. A club opens its page; the star beside it follows it
 * (and the matches, alerts and "your club" views follow with it).
 */
export function TeamsView() {
  const { t } = useTranslation();
  const theme = useTheme();
  const followed = useClub((s) => s.clubs);
  const follow = useClub((s) => s.follow);
  const unfollow = useClub((s) => s.unfollow);
  const followedIds = useMemo(() => new Set(followed.map((c) => c.id)), [followed]);

  const [league, setLeague] = useState<number>(() => {
    const own = followed[0]?.league.id;
    return isTeamsLeague(own) ? own : DEFAULT_TABLE_LEAGUE;
  });
  useEffect(() => {
    AsyncStorage.getItem(KEY)
      .then((saved) => {
        const id = Number(saved);
        if (saved && isTeamsLeague(id)) setLeague(id);
      })
      .catch(() => undefined);
  }, []);
  const choose = (id: number) => {
    setLeague(id);
    AsyncStorage.setItem(KEY, String(id)).catch(() => undefined);
  };

  const [full, setFull] = useState(false);
  const [pulling, setPulling] = useState(false);

  const { data, isPending, isError, refetch } = useStandings(league);
  const all = useMemo(() => clubsOf(data), [data]);
  // The grid is drawn a row of three at a time, so an ad can sit between rows, early enough to be seen on arrival.
  type GridRow = { type: 'clubs'; key: string; clubs: (ClubTile | null)[] };
  const shown = useMemo((): (GridRow | AdRow)[] => {
    const padded = padToRows(all, COLUMNS);
    const rows: GridRow[] = [];
    for (let i = 0; i < padded.length; i += COLUMNS) rows.push({ type: 'clubs', key: `r${i}`, clubs: padded.slice(i, i + COLUMNS) });
    return insertAds(rows, () => true, TEAM_GRID_ADS);
  }, [all]);
  const meta = LEAGUES.find((l) => l.id === league) ?? LEAGUES[0]!;

  const open = (id: number, leagueId: number) => router.push({ pathname: '/team/[id]', params: { id: String(id), league: String(leagueId) } });

  const toggle = (club: ClubTile) => {
    if (followedIds.has(club.id)) {
      unfollow(club.id);
      setFull(false);
    } else {
      const entry: Club = { id: club.id, name: club.name, league: { id: meta.id, name: meta.name, country: meta.country } };
      if (!follow(entry)) {
        setFull(true);
        return;
      }
    }
    // The clubs may have just changed: tell the server, behind the screen.
    syncDeviceInBackground();
  };

  const header = (
    <View style={styles.listHead}>
      {full && (
        <ThemedText type="small" themeColor="textSecondary">
          {t('teams.full', { max: MAX_FOLLOWED })}
        </ThemedText>
      )}
      {all.length > 0 && (
        <ThemedText type="smallBold" themeColor="textSecondary">
          {`${meta.name} · ${t('teams.count', { count: all.length })}`}
        </ThemedText>
      )}
    </View>
  );

  return (
    <View style={styles.root}>
      <View style={styles.safe}>
        <View style={styles.pinned}>
          <LeagueChips selected={league} onSelect={choose} leagues={LEAGUES} />
        </View>
        <FlatList showsHorizontalScrollIndicator={false}
          data={shown}
          keyExtractor={(row) => row.key}
          ListHeaderComponent={header}
          renderItem={({ item }) =>
            item.type === 'ad' ? (
              <ListAd />
            ) : (
              <View style={styles.row}>
                {item.clubs.map((club, i) =>
                  club ? (
                    <View key={club.id} style={styles.cell}>
                      <Pressable accessibilityRole="button" accessibilityLabel={club.name} onPress={() => open(club.id, league)} style={[styles.tile, { backgroundColor: theme.backgroundElement }]}>
                        <Crest id={club.id} size={52} />
                        <ThemedText type="small" numberOfLines={2} style={styles.name}>
                          {club.name}
                        </ThemedText>
                      </Pressable>
                      <Pressable
                        accessibilityRole="button"
                        accessibilityState={{ selected: followedIds.has(club.id) }}
                        accessibilityLabel={followedIds.has(club.id) ? t('teams.unfollow', { name: club.name }) : t('teams.follow', { name: club.name })}
                        onPress={() => toggle(club)}
                        hitSlop={6}
                        style={styles.star}>
                        <Icon name="star" size={20} color={followedIds.has(club.id) ? ACCENT : theme.textSecondary} solid={followedIds.has(club.id)} />
                      </Pressable>
                    </View>
                  ) : (
                    <View key={`blank-${i}`} style={styles.cell} />
                  ),
                )}
              </View>
            )
          }
          ListEmptyComponent={
            isPending ? (
              <View style={styles.center}>
                <Loading />
              </View>
            ) : isError ? (
              <View style={styles.center}>
                <ThemedText themeColor="textSecondary">{t('teams.error')}</ThemedText>
                <Pressable accessibilityRole="button" onPress={() => void refetch()} style={styles.retry}>
                  <ThemedText type="linkPrimary">{t('matches.retry')}</ThemedText>
                </Pressable>
              </View>
            ) : (
              <ThemedText themeColor="textSecondary" style={styles.center}>
                {t('teams.none')}
              </ThemedText>
            )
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
          {...scrollReporting}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={styles.content}
          showsVerticalScrollIndicator={false}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  safe: { flex: 1, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  pinned: { gap: Spacing.two, paddingHorizontal: Spacing.three, paddingTop: Spacing.two, paddingBottom: Spacing.two },
  content: { paddingHorizontal: Spacing.three, paddingBottom: BottomTabInset + Spacing.three },
  listHead: { gap: Spacing.two, paddingBottom: Spacing.two },
  row: { flexDirection: 'row', gap: Spacing.two, marginBottom: Spacing.two },
  cell: { flex: 1 },
  tile: { minHeight: 118, borderRadius: 14, alignItems: 'center', justifyContent: 'center', gap: Spacing.two, paddingHorizontal: Spacing.two, paddingVertical: Spacing.three },
  name: { textAlign: 'center', minHeight: 34 },
  star: { position: 'absolute', top: 4, right: 4, width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  center: { alignItems: 'center', paddingVertical: Spacing.five, gap: Spacing.two },
  retry: { minHeight: 44, justifyContent: 'center' },
});
