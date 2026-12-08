import AsyncStorage from '@react-native-async-storage/async-storage';
import { router } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { FlatList, Pressable, RefreshControl, ScrollView, StyleSheet, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { Loading } from '@/components/loading';
import { Crest } from '@/components/matches/crest';
import { ScreenTitle } from '@/components/screen-title';
import { LeagueChips } from '@/components/tables/league-chips';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { ACCENT, BottomTabInset, MaxContentWidth, Spacing } from '@/constants/theme';
import { ListAd } from '@/features/ads/ListAd';
import { scrollReporting } from '@/features/ads/scrollActivity';
import { type Club, MAX_FOLLOWED, useClub } from '@/features/club/store';
import { syncDeviceInBackground } from '@/features/device/background';
import { DEFAULT_TABLE_LEAGUE, TABLE_LEAGUES } from '@/features/tables/leagues';
import { askForFreshStandings, useStandings } from '@/features/tables/useStandings';
import { type ClubTile, clubsOf, matching, padToRows } from '@/features/teams/clubs';
import { useTheme } from '@/hooks/use-theme';

const KEY = 'ats.teams-league';
const COLUMNS = 3;

/** The clubs of the leagues played inside one country; the European cups only borrow them. */
const LEAGUES = TABLE_LEAGUES.filter((l) => l.country !== 'Europe');
const isTeamsLeague = (id: unknown): id is number => typeof id === 'number' && LEAGUES.some((l) => l.id === id);

/**
 * Every club of the big leagues, as badges to tap. A club opens its page; the star beside it follows it
 * (and the matches, alerts and "your club" views follow with it). Clubs already followed sit at the top.
 */
export default function TeamsScreen() {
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
    setText('');
    AsyncStorage.setItem(KEY, String(id)).catch(() => undefined);
  };

  const [text, setText] = useState('');
  const [full, setFull] = useState(false);
  const [pulling, setPulling] = useState(false);

  const { data, isPending, isError, refetch } = useStandings(league);
  const all = useMemo(() => clubsOf(data), [data]);
  const shown = useMemo(() => padToRows(matching(all, text), COLUMNS), [all, text]);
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
      {followed.length > 0 && (
        <View style={styles.yours}>
          <ThemedText type="smallBold" themeColor="textSecondary">
            {t('teams.yours').toUpperCase()}
          </ThemedText>
          <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.yoursStrip}>
            {followed.map((club) => (
              <Pressable key={club.id} accessibilityRole="button" accessibilityLabel={club.name} onPress={() => open(club.id, club.league.id)} style={styles.yourTile}>
                <Crest id={club.id} size={44} />
                <ThemedText type="small" numberOfLines={1} style={styles.yourName}>
                  {club.name}
                </ThemedText>
              </Pressable>
            ))}
          </ScrollView>
        </View>
      )}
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
    <ThemedView style={styles.root}>
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.pinned}>
          <ScreenTitle>{t('tabs.teams')}</ScreenTitle>
          <LeagueChips selected={league} onSelect={choose} leagues={LEAGUES} />
          <TextInput
            value={text}
            onChangeText={setText}
            placeholder={t('teams.filter')}
            placeholderTextColor={theme.textSecondary}
            accessibilityLabel={t('teams.filter')}
            autoCorrect={false}
            autoCapitalize="none"
            returnKeyType="search"
            style={[styles.input, { color: theme.text, backgroundColor: theme.backgroundElement }]}
          />
        </View>
        <FlatList
          data={shown}
          numColumns={COLUMNS}
          keyExtractor={(club, index) => (club ? String(club.id) : `blank-${index}`)}
          ListHeaderComponent={header}
          columnWrapperStyle={styles.row}
          renderItem={({ item: club }) =>
            club ? (
              <View style={styles.cell}>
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
              <View style={styles.cell} />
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
                {all.length > 0 ? t('teams.noMatch') : t('teams.none')}
              </ThemedText>
            )
          }
          ListFooterComponent={all.length > 0 ? <ListAd /> : undefined}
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
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  safe: { flex: 1, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  pinned: { gap: Spacing.two, paddingHorizontal: Spacing.three, paddingTop: Spacing.two, paddingBottom: Spacing.two },
  input: { minHeight: 44, borderRadius: 12, paddingHorizontal: Spacing.three, fontSize: 16 },
  content: { paddingHorizontal: Spacing.three, paddingBottom: BottomTabInset + Spacing.three },
  listHead: { gap: Spacing.two, paddingBottom: Spacing.two },
  yours: { gap: Spacing.one },
  yoursStrip: { gap: Spacing.three, paddingVertical: Spacing.one },
  yourTile: { width: 64, alignItems: 'center', gap: 4 },
  yourName: { textAlign: 'center' },
  row: { gap: Spacing.two, marginBottom: Spacing.two },
  cell: { flex: 1 },
  tile: { minHeight: 118, borderRadius: 14, alignItems: 'center', justifyContent: 'center', gap: Spacing.two, paddingHorizontal: Spacing.two, paddingVertical: Spacing.three },
  name: { textAlign: 'center', minHeight: 34 },
  star: { position: 'absolute', top: 4, right: 4, width: 32, height: 32, alignItems: 'center', justifyContent: 'center' },
  center: { alignItems: 'center', paddingVertical: Spacing.five, gap: Spacing.two },
  retry: { minHeight: 44, justifyContent: 'center' },
});
