import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Icon } from '@/components/icon';
import { Loading } from '@/components/loading';
import { ListAd } from '@/features/ads/ListAd';
import { Retry } from '@/components/match/h2h-tab';
import { InjuriesTab } from '@/components/match/injuries-tab';
import { MatchTabBar } from '@/components/match/match-tab-bar';
import { TableTab } from '@/components/match/table-tab';
import { Crest } from '@/components/matches/crest';
import { LeagueLogo } from '@/components/matches/league-logo';
import { SeasonMatches } from '@/components/team/season-matches';
import { SquadTab } from '@/components/team/squad-tab';
import { StatsTab } from '@/components/team/stats-tab';
import { ThemedText } from '@/components/themed-text';
import { ZigzagBand, ZigzagHeader } from '@/components/zigzag-header';
import { ThemedView } from '@/components/themed-view';
import { ACCENT, MaxContentWidth, Spacing } from '@/constants/theme';
import { MAX_FOLLOWED, useClub } from '@/features/club/store';
import { useTeamInjuries, useTeamPage } from '@/features/team/useTeam';
import { useTheme } from '@/hooks/use-theme';

const TABS = ['fixtures', 'results', 'table', 'stats', 'injuries', 'squad'] as const;
type Tab = (typeof TABS)[number];

/** A club: its crest, competition and ground, then Fixtures, Results, Table, Stats, Injuries and Squad. */
export default function TeamScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const { id: raw, league: from } = useLocalSearchParams<{ id: string; league?: string }>();
  const id = Number(raw);
  const openedFrom = Number(from) > 0 ? Number(from) : null;

  const { data, isPending, isError, error, refetch } = useTeamPage(id, openedFrom);
  const [tab, setTab] = useState<Tab>('fixtures');

  const clubs = useClub((s) => s.clubs);
  const setClubs = useClub((s) => s.setClubs);
  const unfollow = useClub((s) => s.unfollow);
  const followed = clubs.some((c) => c.id === id);
  const full = !followed && clubs.length >= MAX_FOLLOWED;

  const injuries = useTeamInjuries(id, tab === 'injuries' && !!data?.featured);
  // As on the website: Stats and Injuries only for the featured clubs; the table only where the competition is known.
  const tabs = useMemo(
    () =>
      TABS.filter((key) => (data?.featured ? true : key !== 'stats' && key !== 'injuries') && (key !== 'table' || !!data?.league)).map((key) => ({ key, label: t(`team.${key}`) })),
    [t, data],
  );

  const shownTab = tabs.some((x) => x.key === tab) ? tab : 'fixtures';

  const toggleFollow = () => {
    if (!data?.league) return;
    if (followed) return unfollow(id);
    if (full) return;
    setClubs([...clubs, { id, name: data.team.name, league: data.league }]);
  };

  const { team, league } = data ?? {};
  const facts = team
    ? [
        team.venue.name ? [team.venue.name, team.venue.city].filter(Boolean).join(', ') : null,
        team.venue.capacity ? t('team.capacity', { count: team.venue.capacity.toLocaleString() }) : null,
        team.founded ? t('team.founded', { year: team.founded }) : null,
      ].filter(Boolean)
    : [];

  // A club we don't cover (the backend answers 404): said plainly rather than as an endless "try again".
  const unavailable = isError && (error as { status?: number }).status === 404;

  return (
    <ThemedView style={styles.root}>
      <ZigzagBand />
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.bar}>
          <Pressable accessibilityRole="button" accessibilityLabel={t('match.back')} onPress={() => router.back()} style={styles.barButton}>
            <Icon name="left" size={26} color={theme.text} />
          </Pressable>
          <View style={{ flex: 1 }} />
          {data?.league && (
            <Pressable
              accessibilityRole="button"
              accessibilityState={{ selected: followed, disabled: full }}
              accessibilityLabel={followed ? t('team.following') : full ? t('team.limit') : t('team.follow')}
              disabled={full}
              onPress={toggleFollow}
              style={styles.barButton}>
              <Icon name="star" size={24} color={followed ? ACCENT : full ? theme.backgroundSelected : theme.textSecondary} solid={followed} />
            </Pressable>
          )}
        </View>

        {isPending ? (
          <Loading />
        ) : unavailable ? (
          <ThemedText themeColor="textSecondary" style={styles.message}>
            {t('team.unavailable')}
          </ThemedText>
        ) : isError || !data || !team ? (
          <Retry onPress={() => void refetch()} />
        ) : (
          <ScrollView showsHorizontalScrollIndicator={false} stickyHeaderIndices={[1]} showsVerticalScrollIndicator={false} contentContainerStyle={styles.content}>
            <ZigzagHeader style={styles.header}>
              <Crest id={team.id} size={72} />
              <View style={{ flex: 1, gap: 4 }}>
                <ThemedText type="subtitle" accessibilityRole="header" numberOfLines={2}>
                  {team.name}
                </ThemedText>
                {league ? (
                  <View style={styles.leagueLine}>
                    <LeagueLogo id={league.id} size={18} />
                    <ThemedText type="small" themeColor="textSecondary" numberOfLines={1} style={{ flexShrink: 1 }}>
                      {league.name}
                      {league.country && league.country !== 'World' ? ` · ${league.country}` : ''}
                    </ThemedText>
                  </View>
                ) : team.country ? (
                  <ThemedText type="small" themeColor="textSecondary">
                    {team.country}
                  </ThemedText>
                ) : null}
                {facts.length > 0 && (
                  <ThemedText type="small" themeColor="textSecondary">
                    {facts.join(' · ')}
                  </ThemedText>
                )}
              </View>
            </ZigzagHeader>

            <MatchTabBar tabs={tabs} selected={shownTab} onSelect={setTab} />

            <View style={styles.panel}>
              {(shownTab === 'fixtures' || shownTab === 'results') && <SeasonMatches teamId={id} league={openedFrom} kind={shownTab} />}
              {shownTab === 'table' && league ? <TableTab leagueId={league.id} teamIds={[id]} enabled /> : null}
              {shownTab === 'stats' && <StatsTab teamId={id} />}
              {shownTab === 'injuries' &&
                (injuries.isPending ? <Loading /> : injuries.isError ? <Retry onPress={() => void injuries.refetch()} /> : <InjuriesTab injuries={injuries.data ?? []} />)}
              {shownTab === 'squad' && <SquadTab teamId={id} />}

              {/* One ad at the foot of the open tab, once the club has loaded. */}
              <ListAd />
            </View>
          </ScrollView>
        )}
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  safe: { flex: 1, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  bar: { height: 52, flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.two },
  barButton: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  content: { paddingBottom: Spacing.six },
  header: { flexDirection: 'row', alignItems: 'center', gap: Spacing.three, padding: Spacing.three },
  leagueLine: { flexDirection: 'row', alignItems: 'center', gap: Spacing.two },
  panel: { padding: Spacing.three, gap: Spacing.three },
  message: { padding: Spacing.four, textAlign: 'center' },
});
