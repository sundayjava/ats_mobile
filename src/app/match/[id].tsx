import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Crest } from '@/components/matches/crest';
import { SummaryFeed } from '@/components/match/summary-feed';
import { H2HTab, Retry } from '@/components/match/h2h-tab';
import { Loading } from '@/components/loading';
import { ListAd } from '@/features/ads/ListAd';
import { InfoTab } from '@/components/match/info-tab';
import { InjuriesTab } from '@/components/match/injuries-tab';
import { MatchTabBar } from '@/components/match/match-tab-bar';
import { PredictionsTab } from '@/components/match/predictions-tab';
import { TableTab } from '@/components/match/table-tab';
import { LineupsTab } from '@/components/match/lineups-tab';
import { HighlightPlayer } from '@/components/highlights/highlight-player';
import { HighlightShimmer } from '@/components/highlights/highlight-shimmer';
import { useMatchHighlight } from '@/features/highlights/useHighlights';
import { StatsTab } from '@/components/match/stats-tab';
import { ThemedText } from '@/components/themed-text';
import { ZigzagBand, ZigzagHeader } from '@/components/zigzag-header';
import { ThemedView } from '@/components/themed-view';
import { ACCENT, Heading, MaxContentWidth, Spacing } from '@/constants/theme';
import { buildFeed } from '@/features/match/feed';
import { nameEvents, scorerLines, statRows, timeline } from '@/features/match/detail';
import { TABLE_LEAGUES } from '@/features/tables/leagues';
import { useHeadToHead, useInjuries, usePrediction } from '@/features/match/extras';
import { availableTabs, MATCH_DETAIL_TABS, type MatchDetailTab } from '@/features/match/tabs';
import { useListedFixture, useMatch } from '@/features/match/useMatch';
import { isClockRunning, statusLabel } from '@/features/matches/status';
import { useLiveClock } from '@/features/matches/useLiveClock';
import { LiveClockBar } from '@/components/matches/live-clock-bar';
import { hasStarted, isFinishedStatus } from '@/features/matches/types';
import { enableNotifications } from '@/features/notifications/enable';
import { useNotifyPrefs } from '@/features/notifications/prefs';
import { openPhoneSettings } from '@/features/notifications/setup';
import { useTheme } from '@/hooks/use-theme';
import { Icon } from '@/components/icon';
import { LeagueLogo } from '@/components/matches/league-logo';

const time = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

/**
 * One match: the score and scorers, then what happened, the statistics and the
 * line-ups. The header is drawn at once from what the Matches list already knew;
 * the rest fills in when it arrives, and keeps itself current while live.
 */
export default function MatchScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const { id: idParam, tab: wantedTab } = useLocalSearchParams<{ id: string; tab?: string }>();
  const id = Number(idParam);

  const listed = useListedFixture(id);
  const { data, isError, isPending: loading, refetch } = useMatch(id);
  const [tab, setTab] = useState<MatchDetailTab>(() => (MATCH_DETAIL_TABS as readonly string[]).includes(wantedTab ?? '') ? (wantedTab as MatchDetailTab) : 'info');
  const [pulling, setPulling] = useState(false);

  const following = useNotifyPrefs((s) => s.matches.includes(id));
  const setMatch = useNotifyPrefs((s) => s.setMatch);
  const [limitHit, setLimitHit] = useState(false);

  const home = data?.fixture.teams.home ?? listed?.home;
  const away = data?.fixture.teams.away ?? listed?.away;
  const goals = data?.fixture.goals ?? listed?.goals;
  const status = data?.fixture.fixture.status ?? listed?.status;
  const league = data?.fixture.league ?? listed?.league;
  const date = data?.fixture.fixture.date ?? listed?.date;

  // Whether the competition is one we feature: asked of the server, and known here too so the tabs don't wait on it.
  const featured = data?.featured ?? TABLE_LEAGUES.some((l) => l.id === league?.id);

  const clock = useLiveClock({ id, status: status ?? { short: 'NS', elapsed: null, extra: null } });
  const label = useMemo(
    () => (status && date ? statusLabel({ id, date, status, league: { id: 0, name: '', country: '' }, home: home ?? { id: 0, name: '' }, away: away ?? { id: 0, name: '' }, goals: goals ?? { home: null, away: null } }, time, clock.elapsed) : null),
    [status, date, id, home, away, goals, clock.elapsed],
  );

  // Events the provider has not yet put a name to are named from the line-ups where they can be.
  const events = useMemo(() => (data ? nameEvents(data.events, data.lineups) : []), [data]);
  const lines = useMemo(() => (home ? scorerLines(home.id, events) : []), [home, events]);
  const feed = useMemo(() => (home && data ? buildFeed(home.id, events, data.lineups, data.fixture.score) : []), [home, data, events]);
  const items = useMemo(() => (home ? timeline(home.id, events) : []), [home, events]);
  const stats = useMemo(() => (home && data ? statRows(data.statistics, home.id) : []), [home, data]);

  const highlight = useMatchHighlight(id, isFinishedStatus(status?.short));
  const shown = useMemo(() => availableTabs(data, status?.short, stats.length > 0, featured), [data, status, stats, featured]);
  const tabs = useMemo(() => shown.map((key) => ({ key, label: t(`match.${key}`) })), [shown, t]);
  const activeTab = shown.includes(tab) ? tab : 'info';

  const homeId = home?.id ?? 0;
  const awayId = away?.id ?? 0;
  const h2h = useHeadToHead(id, activeTab === 'h2h');
  const prediction = usePrediction(id, activeTab === 'predictions');
  const injuries = useInjuries(id, activeTab === 'injuries');

  const toggleBell = async () => {
    setLimitHit(false);
    if (following) {
      setMatch(id, false);
      return;
    }
    // Turning alerts on for the first time asks the phone for permission, in our own words first.
    const result = await enableNotifications();
    if (result === 'blocked') {
      await openPhoneSettings();
      return;
    }
    if (!setMatch(id, true, date ? Date.parse(date) : undefined)) setLimitHit(true);
  };

  const shownScore = (n: number | null | undefined) => (status && hasStarted({ status } as never) ? String(n ?? 0) : '');

  return (
    <ThemedView style={styles.root}>
      <ZigzagBand />
      <SafeAreaView style={styles.safe} edges={['top']}>
        <View style={styles.bar}>
          <Pressable accessibilityRole="button" accessibilityLabel={t('match.back')} onPress={() => router.back()} style={styles.barButton}>
            <Icon name="left" size={26} color={theme.text} />
          </Pressable>
          <View style={styles.barTitle}>
            {league?.id ? <LeagueLogo id={league.id} size={22} /> : null}
            <ThemedText type="smallBold" numberOfLines={1} style={{ flexShrink: 1 }}>
              {league?.name ?? ''}
            </ThemedText>
          </View>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ selected: following }}
            accessibilityLabel={following ? t('match.unfollow') : t('match.follow')}
            onPress={() => void toggleBell()}
            style={styles.barButton}>
            {following ? <Icon name="bell" size={24} color={ACCENT} solid /> : <Icon name="bellOff" size={24} color={theme.textSecondary} />}
          </Pressable>
        </View>

        <ScrollView showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.content}
          stickyHeaderIndices={[1]}
          showsVerticalScrollIndicator={false}
          refreshControl={
            <RefreshControl
              refreshing={pulling}
              onRefresh={() => {
                setPulling(true);
                void refetch().finally(() => setPulling(false));
              }}
            />
          }>
          <ZigzagHeader style={styles.top}>
          {home && away && (
            <View style={styles.head}>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={home.name}
                onPress={() => router.push({ pathname: '/team/[id]', params: { id: String(home.id), ...(league?.id ? { league: String(league.id) } : {}) } })}
                style={styles.team}>
                <Crest id={home.id} size={56} />
                <ThemedText type="smallBold" numberOfLines={2} style={styles.teamName}>
                  {home.name}
                </ThemedText>
              </Pressable>
              <View style={styles.score}>
                <ThemedText style={styles.scoreText}>
                  {shownScore(goals?.home)}
                  {shownScore(goals?.home) !== '' ? ' - ' : ''}
                  {shownScore(goals?.away)}
                </ThemedText>
                {label && (
                  <View style={{ alignItems: 'center' }}>
                    <ThemedText type="smallBold" style={{ color: label.tone === 'live' ? '#e11d48' : theme.textSecondary }}>
                      {label.text}
                    </ThemedText>
                    {status && isClockRunning(status.short) && clock.believable && <LiveClockBar />}
                  </View>
                )}
              </View>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel={away.name}
                onPress={() => router.push({ pathname: '/team/[id]', params: { id: String(away.id), ...(league?.id ? { league: String(league.id) } : {}) } })}
                style={styles.team}>
                <Crest id={away.id} size={56} />
                <ThemedText type="smallBold" numberOfLines={2} style={styles.teamName}>
                  {away.name}
                </ThemedText>
              </Pressable>
            </View>
          )}

          {limitHit && <ThemedText style={{ color: ACCENT }}>{t('match.limit')}</ThemedText>}

          {lines.length > 0 && (
            <View style={styles.scorers}>
              <View style={styles.scorerCol}>
                {lines.filter((l) => l.side === 'home').map((l, i) => (
                  <ThemedText key={`h${i}`} type="small" themeColor="textSecondary">
                    {l.text}
                  </ThemedText>
                ))}
              </View>
              <View style={[styles.scorerCol, styles.scorerColAway]}>
                {lines.filter((l) => l.side === 'away').map((l, i) => (
                  <ThemedText key={`a${i}`} type="small" themeColor="textSecondary">
                    {l.text}
                  </ThemedText>
                ))}
              </View>
            </View>
          )}

          </ZigzagHeader>

          <MatchTabBar tabs={tabs} selected={activeTab} onSelect={setTab} />

          <View style={styles.panel}>
          {activeTab === 'info' && (highlight.data === 'blocked' || highlight.isError) && <HighlightShimmer />}
          {activeTab === 'info' && highlight.data && highlight.data !== 'blocked' && <HighlightPlayer videoId={highlight.data.videoId} />}
          {activeTab === 'info' && (
            <InfoTab
              competition={league ? (data?.fixture.league.round ? `${league.name} (${data.fixture.league.round})` : league.name) : ''}
              kickoff={date ? new Date(date).toLocaleString([], { weekday: 'short', day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' }) : ''}
              venue={data?.fixture.fixture.venue?.name ? [data.fixture.fixture.venue.name, data.fixture.fixture.venue.city].filter(Boolean).join(', ') : null}
              referee={data?.fixture.fixture.referee ?? null}
            />
          )}
          {activeTab === 'predictions' && (prediction.isPending ? <Loading /> : prediction.isError ? <Retry onPress={() => void prediction.refetch()} /> : <PredictionsTab prediction={prediction.data ?? null} home={home?.name ?? ''} away={away?.name ?? ''} />)}
          {activeTab === 'summary' &&
            (feed.length > 1 ? (
              <SummaryFeed items={feed} homeName={home?.name ?? ''} awayName={away?.name ?? ''} />
            ) : (
              <ThemedText themeColor="textSecondary">
                {isError && !data ? t('matches.error') : data ? t('match.noEvents') : ''}
              </ThemedText>
            ))}
          {activeTab === 'stats' && <StatsTab rows={stats} home={home ? { id: home.id, name: home.name } : null} away={away ? { id: away.id, name: away.name } : null} />}
          {activeTab === 'lineups' && <LineupsTab lineups={data?.lineups ?? []} homeId={homeId} events={events} ratings={data?.ratings ?? {}} subs={items.filter((x) => x.kind === 'sub')} finished={isFinishedStatus(status?.short)} />}
          {activeTab === 'injuries' && (injuries.isPending ? <Loading /> : injuries.isError ? <Retry onPress={() => void injuries.refetch()} /> : <InjuriesTab injuries={injuries.data ?? []} />)}
          {activeTab === 'table' && league?.id ? <TableTab leagueId={league.id} teamIds={[homeId, awayId]} enabled /> : null}
          {activeTab === 'h2h' && home && away && (h2h.isPending ? <Loading /> : <H2HTab meetings={h2h.data ?? []} home={home} away={away} current={id} failed={h2h.isError} retry={() => void h2h.refetch()} />)}

          {loading && !isError && <Loading />}

          {/* One ad at the foot of whichever tab is open, once there is something above it: never on a loading or empty screen. */}
          {data && <ListAd />}

          {isError && !data && (
            <Pressable accessibilityRole="button" onPress={() => void refetch()} style={styles.retry}>
              <ThemedText type="linkPrimary">{t('matches.retry')}</ThemedText>
            </Pressable>
          )}
          </View>
        </ScrollView>
      </SafeAreaView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  safe: { flex: 1, width: '100%', maxWidth: MaxContentWidth, alignSelf: 'center' },
  bar: { height: 52, flexDirection: 'row', alignItems: 'center', paddingHorizontal: Spacing.two },
  barButton: { width: 48, height: 48, alignItems: 'center', justifyContent: 'center' },
  barIcon: { fontSize: 26, lineHeight: 30 },
  barTitle: { flex: 1, flexDirection: 'row', alignItems: 'center', justifyContent: 'center', gap: 8 },
  content: { paddingBottom: Spacing.six },
  top: { padding: Spacing.three, gap: Spacing.three },
  panel: { padding: Spacing.three, gap: Spacing.three },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two },
  team: { flex: 1, alignItems: 'center', gap: Spacing.two },
  teamName: { textAlign: 'center' },
  score: { alignItems: 'center', gap: 2, minWidth: 96 },
  scoreText: { fontFamily: Heading.extra, fontSize: 38, lineHeight: 44, fontWeight: '400', fontVariant: ['tabular-nums'] },
  scorers: { flexDirection: 'row', gap: Spacing.three },
  scorerCol: { flex: 1, gap: 2 },
  scorerColAway: { alignItems: 'flex-end' },
  retry: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
});
