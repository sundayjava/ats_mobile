import { router, useLocalSearchParams } from 'expo-router';
import { useMemo, useState } from 'react';
import { useTranslation } from 'react-i18next';
import { Pressable, RefreshControl, ScrollView, StyleSheet, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Crest } from '@/components/matches/crest';
import { EventsTab } from '@/components/match/events-tab';
import { LineupsTab } from '@/components/match/lineups-tab';
import { StatsTab } from '@/components/match/stats-tab';
import { ThemedText } from '@/components/themed-text';
import { ThemedView } from '@/components/themed-view';
import { ACCENT, MaxContentWidth, Spacing } from '@/constants/theme';
import { lineups, scorerLines, statRows, timeline } from '@/features/match/detail';
import { useListedFixture, useMatch } from '@/features/match/useMatch';
import { statusLabel } from '@/features/matches/status';
import { hasStarted } from '@/features/matches/types';
import { enableNotifications } from '@/features/notifications/enable';
import { useNotifyPrefs } from '@/features/notifications/prefs';
import { openPhoneSettings } from '@/features/notifications/setup';
import { useTheme } from '@/hooks/use-theme';
import { Icon } from '@/components/icon';
import { LeagueLogo } from '@/components/matches/league-logo';

type Tab = 'summary' | 'stats' | 'lineups';

const time = (iso: string) => new Date(iso).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });

/**
 * One match: the score and scorers, then what happened, the statistics and the
 * line-ups. The header is drawn at once from what the Matches list already knew;
 * the rest fills in when it arrives, and keeps itself current while live.
 */
export default function MatchScreen() {
  const { t } = useTranslation();
  const theme = useTheme();
  const { id: idParam } = useLocalSearchParams<{ id: string }>();
  const id = Number(idParam);

  const listed = useListedFixture(id);
  const { data, isError, refetch } = useMatch(id);
  const [tab, setTab] = useState<Tab>('summary');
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

  const label = useMemo(
    () => (status && date ? statusLabel({ id, date, status, league: { id: 0, name: '', country: '' }, home: home ?? { id: 0, name: '' }, away: away ?? { id: 0, name: '' }, goals: goals ?? { home: null, away: null } }, time) : null),
    [status, date, id, home, away, goals],
  );

  const events = useMemo(() => data?.events ?? [], [data]);
  const lines = useMemo(() => (home ? scorerLines(home.id, events) : []), [home, events]);
  const items = useMemo(() => (home ? timeline(home.id, events) : []), [home, events]);
  const stats = useMemo(() => (home && data ? statRows(data.statistics, home.id) : []), [home, data]);
  const squads = useMemo(() => (home && data ? lineups(data.lineups, home.id) : []), [home, data]);

  const tabs: { key: Tab; label: string; show: boolean }[] = [
    { key: 'summary', label: t('match.summary'), show: true },
    { key: 'stats', label: t('match.stats'), show: stats.length > 0 },
    { key: 'lineups', label: t('match.lineups'), show: squads.length > 0 },
  ];
  const activeTab = tabs.find((x) => x.key === tab && x.show)?.key ?? 'summary';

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
    if (!setMatch(id, true)) setLimitHit(true);
  };

  const shownScore = (n: number | null | undefined) => (status && hasStarted({ status } as never) ? String(n ?? 0) : '');

  return (
    <ThemedView style={styles.root}>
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

        <ScrollView
          contentContainerStyle={styles.content}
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
          {home && away && (
            <View style={styles.head}>
              <View style={styles.team}>
                <Crest id={home.id} size={56} />
                <ThemedText type="smallBold" numberOfLines={2} style={styles.teamName}>
                  {home.name}
                </ThemedText>
              </View>
              <View style={styles.score}>
                <ThemedText style={styles.scoreText}>
                  {shownScore(goals?.home)}
                  {shownScore(goals?.home) !== '' ? ' - ' : ''}
                  {shownScore(goals?.away)}
                </ThemedText>
                {label && (
                  <ThemedText type="smallBold" style={{ color: label.tone === 'live' ? '#e11d48' : theme.textSecondary }}>
                    {label.text}
                  </ThemedText>
                )}
              </View>
              <View style={styles.team}>
                <Crest id={away.id} size={56} />
                <ThemedText type="smallBold" numberOfLines={2} style={styles.teamName}>
                  {away.name}
                </ThemedText>
              </View>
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

          <View style={styles.tabs}>
            {tabs.filter((x) => x.show).map((x) => (
              <Pressable
                key={x.key}
                accessibilityRole="tab"
                accessibilityState={{ selected: activeTab === x.key }}
                onPress={() => setTab(x.key)}
                style={[styles.tab, { backgroundColor: activeTab === x.key ? ACCENT : theme.backgroundElement }]}>
                <ThemedText type="smallBold" style={{ color: activeTab === x.key ? '#fff' : theme.text }}>
                  {x.label}
                </ThemedText>
              </Pressable>
            ))}
          </View>

          {activeTab === 'summary' &&
            (items.length > 0 ? (
              <EventsTab items={items} />
            ) : (
              <ThemedText themeColor="textSecondary">
                {isError && !data ? t('matches.error') : data ? t('match.noEvents') : ''}
              </ThemedText>
            ))}
          {activeTab === 'stats' && <StatsTab rows={stats} />}
          {activeTab === 'lineups' && <LineupsTab views={squads} />}

          {isError && !data && (
            <Pressable accessibilityRole="button" onPress={() => void refetch()} style={styles.retry}>
              <ThemedText type="linkPrimary">{t('matches.retry')}</ThemedText>
            </Pressable>
          )}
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
  content: { padding: Spacing.three, gap: Spacing.three, paddingBottom: Spacing.six },
  head: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', gap: Spacing.two },
  team: { flex: 1, alignItems: 'center', gap: Spacing.two },
  teamName: { textAlign: 'center' },
  score: { alignItems: 'center', gap: 2, minWidth: 96 },
  scoreText: { fontSize: 38, lineHeight: 44, fontWeight: '700' },
  scorers: { flexDirection: 'row', gap: Spacing.three },
  scorerCol: { flex: 1, gap: 2 },
  scorerColAway: { alignItems: 'flex-end' },
  tabs: { flexDirection: 'row', gap: Spacing.two },
  tab: { flex: 1, minHeight: 40, borderRadius: 20, alignItems: 'center', justifyContent: 'center' },
  retry: { minHeight: 44, alignItems: 'center', justifyContent: 'center' },
});
